// Findings from the final review, each pinned by a test.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { startServer, newPage, signUp, signIn, api, apiAccount } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const acctKey = phone => createHash('sha256').update('ejs:' + phone.slice(-9) + '|acct').digest('hex').slice(0, 32);
const ejsOnly = c => c.split('; ').filter(x => x.startsWith('ejs=')).join('; ');

test('C1: a session from before this update (no ejin) is recognised and lands in My Elite', async () => {
  const a = await apiAccount();
  const r = await api('/api/account/me', { cookie: ejsOnly(a.cookie) });
  assert.ok(r.setCookie.some(c => c.startsWith('ejin=1')), '/me sets the hint again');
  const { page, context, close } = await newPage();
  const [name, value] = ejsOnly(a.cookie).split('=');
  await context.addCookies([{ name, value, url: srv.url }]);
  await page.goto('/account/'); await page.waitForURL(/\/me\//, { timeout: 15000 });
  await close();
});

test('C2: a shared job link opens that job inside My Elite', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.waitForSelector('[data-me-tabs]');
  await page.goto('/jobs/waiter/'); await page.waitForURL(/\/me\//);
  await page.waitForSelector('#jv.on, #oa.on', { timeout: 15000 });
  const p = await api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title: 'Night guard', kind: 'card', meta: { loc: 'Kigali', desc: 'x' }, expires: Date.now() + 864e5 } });
  await page.goto('/urgent/' + p.json.id + '/'); await page.waitForURL(/\/me\//);
  await page.waitForSelector('#jv.on, #ua.on', { timeout: 15000 });
  await close();
});

test('C3: the next person on the same phone never gets the last person\'s drafts', async () => {
  const { page, close } = await newPage();
  await signUp(page, { name: 'Aline Uwase' }); await page.waitForSelector('[data-me-tabs]');
  await page.evaluate(() => EJ.openApp('Waiter', 'job')); await page.waitForSelector('#oa.on');
  await page.fill('#oa input[name="first"]', 'Alinette'); await page.waitForTimeout(800);
  await page.goto('/me/'); await page.waitForSelector('[data-me-tabs]');
  await page.click('[data-me-avatar]'); await page.click('[data-me-signout]'); await page.waitForURL(u => new URL(u).pathname === '/');
  await signUp(page, { name: 'Bosco Habimana' }); await page.waitForSelector('[data-me-hello]');
  await page.evaluate(() => EJ.openApp('Waiter', 'job')); await page.waitForSelector('#oa.on');
  assert.notEqual(await page.inputValue('#oa input[name="first"]'), 'Alinette');
  assert.equal(await page.inputValue('#oa input[name="first"]'), 'Bosco');
  const left = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ej-d:') || ['ej-me2', 'ej-applied', 'ej-resume'].includes(k)));
  assert.ok(!left.some(k => (localStorage.getItem(k) || '').includes('Alinette')), left.join(','));
  await close();
});

test('I1: moving from a public page to Home while signed in opens a working My Elite', async () => {
  const { page, errors, close } = await newPage();
  await signUp(page); await page.goto('/guides/'); await page.waitForTimeout(500);
  await page.evaluate(() => { const a = document.createElement('a'); a.href = '/'; a.textContent = 'home'; document.body.append(a); a.click() });
  await page.waitForSelector('[data-me-tabs]', { timeout: 15000 });
  assert.deepEqual(errors, []); await close();
});

test('I2: the service worker stores public pages without the visitor\'s session', () => {
  const sw = readFileSync(new URL('../../dist/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /credentials:\s*'omit'/);
});

test('I3: if signing out fails, the person is told and stays signed in', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/'); await page.waitForSelector('[data-me-tabs]');
  await page.route('**/api/account/logout', r => r.abort());
  await page.click('[data-me-avatar]'); await page.click('[data-me-signout]');
  await page.waitForSelector('[data-me-err-out]');
  assert.equal(new URL(page.url()).pathname, '/me/');
  assert.ok((await page.evaluate(() => localStorage.getItem('ej-me'))) !== null);
  await close();
});

test('I4: the phone on the application is the account\'s and cannot be changed there', async () => {
  const { page, close } = await newPage();
  const me = await signUp(page); await page.waitForSelector('[data-me-hello]');   // the account has loaded
  await page.evaluate(() => EJ.openApp('Waiter', 'job')); await page.waitForSelector('#oa.on');
  const ph = page.locator('#oa input[name="phone"]');
  if (await ph.count()) { assert.ok(await ph.evaluate(i => i.readOnly)); assert.equal((await ph.inputValue()).replace(/\D/g, '').slice(-9), me.phone.slice(-9)) }
  await close();
});

test('I5: an office update to one application does not re-date the others', async () => {
  const a = await apiAccount();
  for (const w of ['Driver', 'Cook']) await api('/api/abroad/ask', { method: 'POST', cookie: a.cookie, body: { country: 'AE', work: w } });
  const t = Date.now(), k = acctKey(a.phone);
  await api('/api/hub/status', { method: 'POST', headers: HUB, body: { set: { [k]: [{ p: 'Driver', t, s: 2 }, { p: 'Cook', t, s: 1 }] } } });
  const j1 = (await api('/api/account/journey', { cookie: a.cookie })).json.items;
  const cook1 = j1.find(x => /Cook/.test(x.title)).upd;
  await new Promise(r => setTimeout(r, 1200));
  await api('/api/hub/status', { method: 'POST', headers: HUB, body: { set: { [k]: [{ p: 'Driver', t, s: 3 }, { p: 'Cook', t, s: 1 }] } } });
  const j2 = (await api('/api/account/journey', { cookie: a.cookie })).json.items;
  assert.equal(j2.find(x => /Cook/.test(x.title)).upd, cook1, 'Cook keeps its date');
  assert.ok(j2.find(x => /Driver/.test(x.title)).upd > cook1, 'Driver gets a new date');
});

test('I7: on a hanging network My Elite shows the last loaded state', async () => {
  const { page, close } = await newPage();
  await signUp(page, { name: 'Aline Uwase' }); await page.goto('/me/'); await page.waitForSelector('[data-me-hello]');
  await page.route('**/api/account/me', () => {});   // never answers
  await page.reload(); await page.waitForSelector('[data-me-hello]', { timeout: 4000 });
  assert.match(await page.textContent('[data-me-hello]'), /Aline/);
  await close();
});
