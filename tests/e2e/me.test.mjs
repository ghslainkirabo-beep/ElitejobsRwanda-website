import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, signUp, api, apiAccount, jar } from './harness.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const ask = (cookie) => api('/api/abroad/ask', { method: 'POST', cookie, body: { country: 'AE', work: 'Driver' } });

test('download my data returns the account, profile and applications, nothing else', async () => {
  const a = await apiAccount({ name: 'Jean Mugabo' }); await ask(a.cookie);
  const r = await api('/api/account/export', { cookie: a.cookie });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(Object.keys(r.json).sort(), ['applications', 'profile', 'user']);
  assert.equal(r.json.user.name, 'Jean Mugabo'); assert.equal(r.json.applications.length, 1);
  assert.ok(!JSON.stringify(r.json).includes('salt') && !JSON.stringify(r.json).includes('pass'), 'no secrets');
});

test('sign out everywhere ends the other sessions', async () => {
  const a = await apiAccount();
  const l = await api('/api/account/login', { method: 'POST', body: { phone: a.phone, password: 'secret123' } });
  const other = jar(l.setCookie);
  assert.equal((await api('/api/account/me', { cookie: other })).status, 200);
  assert.equal((await api('/api/account/logout-all', { method: 'POST', cookie: a.cookie, body: {} })).status, 200);
  assert.equal((await api('/api/account/me', { cookie: other })).status, 401);
  assert.equal((await api('/api/account/me', { cookie: a.cookie })).status, 401);
});

test('A signs out, B signs in on the same phone: B sees only B', async () => {
  const { page, close } = await newPage();
  await signUp(page, { name: 'Aline Uwase' }); await page.waitForSelector('[data-me-tabs]');
  await page.evaluate(() => fetch('/api/abroad/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country: 'AE', work: 'Driver' }) }));
  await page.goto('/'); await page.waitForURL(/\/me\//); await page.click('[data-me-tabs] [data-tab="journey"]'); await page.waitForSelector('[data-me-app]');
  await page.click('[data-me-avatar]'); await page.click('[data-me-signout]'); await page.waitForURL(u => new URL(u).pathname === '/');
  assert.equal(await page.evaluate(() => localStorage.getItem('ej-me-j')), null, 'A\'s journey forgotten on this phone');
  await signUp(page, { name: 'Bosco Habimana' }); await page.goto('/me/#journey');
  await page.waitForSelector('[data-me-empty="journey"]');
  assert.equal(await page.locator('[data-me-app]').count(), 0);
  assert.ok((await page.textContent('[data-me-avatar]')).includes('BH'));
  await close();
});

test('About Elite Jobs opens a public page in a sheet without leaving My Elite', async () => {
  const { page, errors, close } = await newPage();
  await signUp(page); await page.goto('/me/#me');
  await page.click('[data-me-sheet="/guides/"]');
  await page.waitForSelector('[data-me-sheetbox] main, [data-me-sheetbox] .me-sheet-body');
  assert.equal(new URL(page.url()).pathname, '/me/');
  await page.click('.me-sheet-bar [data-me-sheetclose]'); await page.waitForSelector('[data-me-sheetbox]', { state: 'detached' });
  assert.deepEqual(errors, []); await close();
});

test('choosing my work from Today saves it and fills For me', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/#today');
  await page.click('[data-me-empty="work"] [data-me-setup]');
  await page.waitForSelector('[data-me-edit]');
  await page.click('[data-me-pick="fields"][data-v="hospitality"]');
  await page.click('[data-me-pick="roles"][data-v="Waiter"]');
  await page.click('[data-me-save]');
  await page.click('[data-me-tabs] [data-tab="for-me"]');
  await page.waitForSelector('[data-me-job]');
  await close();
});
