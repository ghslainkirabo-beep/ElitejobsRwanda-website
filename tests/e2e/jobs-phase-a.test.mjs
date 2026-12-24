// Jobs board, phase A. Every test here is REAL INTEGRATION: the built site, the real Functions code and a real local D1 database
// (isolated, in a temporary folder) — nothing is mocked. Test vacancies live only in that temporary database.
// Simplified implementation: search + location toggle only (no legacy filters)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
import { startServer, newPage, api, apiAccount } from './harness.mjs';

const HUB = { Authorization: 'Bearer test-hub-token' }, DAY = 864e5; let srv, d1;
const openDb = dir => { for (const f of fs.readdirSync(dir, { recursive: true }).map(String).filter(x => x.endsWith('.sqlite'))) { const d = new DatabaseSync(path.join(dir, f)); d.exec('PRAGMA busy_timeout=5000'); if (d.prepare("SELECT 1 FROM sqlite_master WHERE name='posts'").get()) return d; d.close(); } throw new Error('no D1 file with posts'); };
const mk = (title, meta = {}, days = 5) => api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', tpl: meta.cat || 'gen', meta: { loc: 'Kigali', ...meta }, expires: Date.now() + days * DAY } });
const setExp = (title, ms) => d1.prepare('UPDATE posts SET expires=? WHERE title=?').run(ms, title);
const rows = title => d1.prepare('SELECT COUNT(*) n FROM posts WHERE title=?').get(title).n;
const titles = async q => (await api('/api/urgent' + q)).json.posts.map(p => p.title).sort();

const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 150)); } throw new Error('timed out'); };

before(async () => {
  srv = await startServer({ port: 8803 });
  await mk('Hotel Waiter', { cat: 'hosp', type: 'Full-time', exp: '2 years', salMin: 100000, salMax: 150000, per: 'month', req: ['English', 'Customer service'] });
  await mk('Night Guard', { cat: 'secur', type: 'Part-time', exp: 'No experience', salMin: 80000, per: 'month', req: ['Fitness'], loc: 'Musanze' });
  await mk('Truck Driver', { cat: 'drive', type: 'Full-time', exp: '5 years', salMin: 200000, salMax: 300000, per: 'month', req: ['Licence B', 'English'] });
  await mk('Day Cleaner', { cat: 'clean', type: 'Contract', salMin: 5000, salMax: 5000, per: 'day' });
  await mk('Line Cook', { cat: 'hosp', type: 'Full-time', exp: '1 year' });
  d1 = openDb(srv.dir);
});
after(() => srv.stop());

test('search works correctly and matches the API data', async () => {
  const { page, close } = await newPage({ width: 1280 });
  await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  // Search for "truck" should show only Truck Driver
  await page.fill('[data-jb-q]', 'truck');
  await page.waitForFunction(title => document.querySelectorAll('.jb-card').length === 1 && document.querySelector('.jb-card h3')?.innerText === title, 'Truck Driver');
  assert.deepEqual(await page.locator('.jb-card h3').allInnerTexts(), ['Truck Driver'], 'truck search');

  // Search for "waiter" should show Hotel Waiter
  await page.fill('[data-jb-q]', 'waiter');
  await page.waitForFunction(title => document.querySelectorAll('.jb-card').length === 1 && document.querySelector('.jb-card h3')?.innerText === title, 'Hotel Waiter');
  assert.deepEqual(await page.locator('.jb-card h3').allInnerTexts(), ['Hotel Waiter'], 'waiter search');

  await close();
});

test('location toggle shows correct jobs for Rwanda vs Abroad', async () => {
  const { page, errors, close } = await newPage({ width: 1280 });
  await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');

  // All jobs are in Rwanda, so Abroad should show 0
  await page.click('[data-jb-where="ab"]');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.jb-card[data-jb-id]').count(), 0);
  assert.match(page.url(), /where=ab/);

  // Rwanda should show all 5
  await page.click('[data-jb-where="rw"]');
  await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length === 5);
  assert.ok(!/where=/.test(page.url()), 'Rwanda is default, no where param needed');

  // aria-pressed should be correct
  assert.equal(await page.locator('[data-jb-where="rw"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-jb-where="ab"]').getAttribute('aria-pressed'), 'false');

  assert.deepEqual(errors, []); await close();
});

test('combination of search and location toggle', async () => {
  const { page, close } = await newPage({ width: 1280 });
  await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  // Search for "guard" and switch to abroad - should show 0
  await page.fill('[data-jb-q]', 'guard');
  await page.click('[data-jb-where="ab"]');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.jb-card[data-jb-id]').count(), 0);

  // Search for "guard" in Rwanda - should show Night Guard
  await page.click('[data-jb-where="rw"]');
  await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length === 1);
  assert.deepEqual(await page.locator('.jb-card h3').allInnerTexts(), ['Night Guard']);

  await close();
});

test('closed vacancies move to a 90-day archive, then are purged (date-manipulated)', async () => {
  for (const t of ['Archive A', 'Archive B', 'Archive C']) assert.equal((await mk(t)).status, 200);
  setExp('Archive A', Date.now() - 10 * DAY); setExp('Archive B', Date.now() - 91 * DAY);
  const open = await titles(''); assert.ok(open.includes('Archive C') && !open.includes('Archive A') && !open.includes('Archive B'));
  assert.deepEqual(await titles('?closed=1'), ['Archive A']);
  assert.equal(rows('Archive B'), 0); assert.equal(rows('Archive A'), 1);   // B purged, A kept

  // Test closed vacancy display
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); await page.click('[data-jb-history]'); await page.waitForSelector('.jb-card.jb-closed');
  const c = page.locator('.jb-card.jb-closed');
  assert.equal(await c.count(), 1);
  assert.match(await c.allTextContents().then(a => a.join(' ')), /Archive A/);
  assert.equal(await c.locator('[data-jb-apply]').count(), 0);
  await close();
});

test('the count is accurate', async () => {
  const count = (await api('/api/urgent')).json.posts.filter(p => !p.full && p.country === 'RW').length;
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  assert.equal(await page.locator('[data-jb-n]').innerText(), count + ' open jobs');
  await close();
});

test('saved-jobs API: sign-in required, validated, private to each account', async () => {
  assert.equal((await api('/api/account/saved')).status, 401);
  const a = await apiAccount(), b = await apiAccount(); assert.ok(a.cookie && b.cookie);
  const post = (c, body) => api('/api/account/saved', { method: 'POST', cookie: c, body });
  assert.equal((await post(a.cookie, { add: ['v:abc123', 'receptionist'] })).json.saved.length, 2);
  assert.equal((await post(a.cookie, { add: ['v:abc123'] })).json.saved.length, 2);                   // no duplicates
  assert.equal((await api('/api/account/saved', { cookie: b.cookie })).json.saved.length, 0);               // another account sees nothing
  assert.equal((await post(a.cookie, { add: ['../etc'] })).status, 400); assert.equal((await post(a.cookie, { add: Array(101).fill('x1') })).status, 400);
  assert.equal((await post(a.cookie, { remove: ['v:abc123'] })).json.saved.length, 1);
});

test('[REAL] saved jobs follow the account across devices; guest saves are merged; guests make no account calls', async () => {
  const P = (await api('/api/urgent')).json.posts.filter(p => /Waiter|Guard/.test(p.title)), [a, b] = P.map(p => p.id), [ta, tb] = P.map(p => p.title), acct = await apiAccount(); assert.ok(/[A-Z]/.test(a), 'real ids are upper-case');
  const jar = acct.cookie.split('; ').map(c => { const [n, ...v] = c.split('='); return { name: n, value: v.join('='), url: srv.url }; });
  const me = (await api('/api/account/me', { cookie: acct.cookie })).json, server = async () => (await api('/api/account/saved', { cookie: acct.cookie })).json.saved.map(x => x.ref).sort();
  const device = async (seed = []) => { const x = await newPage({ width: 1280 }); await x.page.context().addCookies(jar); await x.page.addInitScript(([m, s]) => { localStorage.setItem('ej-acct', JSON.stringify(m)); if (s.length && !localStorage.getItem('ej-saved')) localStorage.setItem('ej-saved', JSON.stringify(s)); }, [me, seed]); return x; };
  const mine = async x => { await x.page.goto('/me/?tab=for-me&saved=1'); await x.page.waitForTimeout(1200); return x.page.locator('.me-jobs').innerText().catch(() => ''); };
  const d1_ = await device(['v:' + a]); await d1_.page.goto('/jobs/'); await until(async () => (await server()).includes('v:' + a));                       // 1. a save made as a guest is merged in after sign-in
  const d2 = await device(); await until(async () => (await mine(d2)).includes(ta));                                     // 2. a second device lists it in its signed-in Saved view
  // Signed-in people live in /me/ (no public pages, no heart on its cards), so the "other device" below acts through the API: [SIMULATED peer, REAL pull]
  await api('/api/account/saved', { method: 'POST', cookie: acct.cookie, body: { add: ['v:' + b] } }); await until(async () => { const t = await mine(d1_); return t.includes(ta) && t.includes(tb); });          // 3. a save made elsewhere arrives on this device
  await api('/api/account/saved', { method: 'POST', cookie: acct.cookie, body: { remove: ['v:' + a] } }); await until(async () => { const t = await mine(d2); return t.includes(tb) && !t.includes(ta); });     // 4. a removal made elsewhere is removed here too
  assert.deepEqual(await server(), ['v:' + b]); assert.deepEqual(JSON.parse(await d2.page.evaluate(() => localStorage.getItem('ej-saved'))), ['v:' + b]); await d1_.close(); await d2.close();
  const g = await newPage({ width: 1280 }), calls = []; g.page.on('request', r => /account\/saved/.test(r.url()) && calls.push(r.url())); await g.page.addInitScript(i => localStorage.setItem('ej-saved', JSON.stringify(['v:' + i])), a);
  await g.page.goto('/saved/'); await g.page.waitForSelector(`.jb-card[data-jb-id="${a}"]`); await g.page.waitForTimeout(800);                                // 5. a guest gets the Saved list too, with no account calls
  assert.equal(calls.length, 0, 'a guest makes no account calls'); assert.deepEqual(g.errors.filter(e => !/net::ERR/.test(String(e))), []); await g.close();
  const s = await newPage({ width: 1280 }); await s.page.addInitScript(() => { localStorage.setItem('ej-acct', '{"user":{}}'); localStorage.setItem('ej-saved', '["v:keepme1"]'); }); await s.page.goto('/jobs/'); await s.page.waitForTimeout(1200);   // 6. a stale sign-in hint is cleared, saves are kept
  assert.equal(await s.page.evaluate(() => localStorage.getItem('ej-acct')), null); assert.equal(await s.page.evaluate(() => localStorage.getItem('ej-saved')), '["v:keepme1"]'); await s.close();
});

test('the live feed contract: fields, types and no private data', async () => {
  const p = (await api('/api/urgent')).json.posts.find(x => x.title === 'Hotel Waiter');
  for (const [k, t] of Object.entries({ id: 'string', title: 'string', created: 'number', expires: 'number', kind: 'string', tpl: 'string', country: 'string', full: 'boolean', meta: 'object', positions: 'object' })) assert.equal(typeof p[k], t, k);
  for (const k of ['by', 'removed', 'cap', 'napps', 'pass', 'phone']) assert.ok(!(k in p), 'private field ' + k);
  assert.ok(p.expires > Date.now()); assert.ok(Object.keys(p.meta).every(k => ['cat', 'type', 'salMin', 'salMax', 'per', 'neg', 'loc', 'openings', 'exp', 'edu', 'req', 'duties', 'ben', 'desc', 'photos', 'job', 'credit', 'country', 'cur'].includes(k)), 'unexpected meta key');
});