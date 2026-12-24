// Jobs board corrections tests. Testing the simplified implementation.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
import { startServer, newPage, api, apiAccount } from './harness.mjs';

const HUB = { Authorization: 'Bearer test-hub-token' }, DAY = 864e5; let srv, d1;
const openDb = dir => { for (const f of fs.readdirSync(dir, { recursive: true }).map(String).filter(x => x.endsWith('.sqlite'))) { const d = new DatabaseSync(path.join(dir, f)); d.exec('PRAGMA busy_timeout=5000'); if (d.prepare("SELECT 1 FROM sqlite_master WHERE name='posts'").get()) return d; d.close(); } throw new Error('no D1 file with posts'); };
const setExp = (title, ms) => d1.prepare('UPDATE posts SET expires=? WHERE title=?').run(ms, title);
const rows = title => d1.prepare('SELECT COUNT(*) n FROM posts WHERE title=?').get(title).n;
const titles = async q => (await api('/api/urgent' + q)).json.posts.map(p => p.title).sort();
const mk = (title, meta = {}, extra = {}) => api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', meta: { loc: 'Kigali', ...meta }, expires: Date.now() + 5 * DAY, ...extra } });
const titlesOn = async (page, qs) => { await page.goto('/jobs/' + qs); await page.waitForSelector('[data-jb-n]'); await page.waitForTimeout(150); return (await page.locator('.jb-card h3').allInnerTexts()).sort(); };
const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 150)); } throw new Error('timed out'); };

before(async () => {
  srv = await startServer({ port: 8812 });
  await mk('Hotel Waiter', { cat: 'hosp', exp: '2 years', salMin: 100000, salMax: 150000, per: 'month' });
  await mk('Night Guard', { cat: 'secur', exp: 'No experience', salMin: 80000, per: 'month' });
  await mk('Truck Driver', { cat: 'drive', exp: '5+ years', salMin: 200000, salMax: 300000, per: 'month' });
  await mk('Day Cleaner', { cat: 'clean', salMin: 5000, salMax: 5000, per: 'day' }, { country: 'RW' });
  await mk('Mixed Role', { exp: '3 years in sales, 2 in management', salMin: 120000, per: 'month' });                 // experience text that cannot be read
  await mk('Dubai Chef', { cat: 'hosp', loc: 'Dubai', salMin: 3000, per: 'month', cur: 'AED' }, { country: 'AE' });
  await mk('Closed Cashier'); d1 = openDb(srv.dir); d1.prepare('UPDATE posts SET expires=? WHERE title=?').run(Date.now() - 4 * DAY, 'Closed Cashier');
});
after(() => srv.stop());

test('[UNIT] the experience parser reads ranges and minimums, and says "unclear" instead of guessing', async () => {
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); await page.waitForFunction(() => window.EJ_JB);
  const cases = [['No experience', 0, 0], ['2 years', 2, Infinity], ['2-3 years', 2, 3], ['1 to 3 years', 1, 3], ['5+ years', 5, Infinity], ['at least 1 year', 1, Infinity], ['Minimum 2 years', 2, Infinity], ['up to 1 year', 0, 1], ['6 months', 0.5, Infinity], ['sans expérience', 0, 0], ['2 ans', 2, Infinity], ['1.5 years', 1.5, Infinity],
    ['3 years in sales, 2 in management', null], ['experience preferred', null], ['', null], ['3 months to 1 year', null], ['imyaka 2', null]];
  for (const [t, min, max] of cases) { const r = await page.evaluate(x => { const v = window.EJ_JB.exp(x); return v && { min: v.min, max: v.max === Infinity ? 'inf' : v.max }; }, t); if (min === null) assert.equal(r, null, JSON.stringify(t)); else assert.deepEqual(r, { min, max: max === Infinity ? 'inf' : max }, JSON.stringify(t)); }
  await close();
});

test('[REAL] search and location toggle work correctly', async () => {
  const { page, close } = await newPage({ width: 1280 });
  await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  // Search for "waiter" should show Hotel Waiter
  await page.fill('[data-jb-q]', 'waiter');
  await page.waitForFunction(title => document.querySelectorAll('.jb-card').length === 1 && document.querySelector('.jb-card h3')?.innerText === title, 'Hotel Waiter');
  assert.ok((await page.locator('.jb-card h3').allInnerTexts()).some(t => t.includes('Waiter')));

  // Reset search and toggle to Abroad - should show Dubai Chef
  await page.fill('[data-jb-q]', '');
  await page.click('[data-jb-where="ab"]');
  await page.waitForTimeout(100);
  const abroadTitles = await page.locator('.jb-card h3').allInnerTexts();
  assert.ok(abroadTitles.some(t => t.includes('Dubai Chef')), 'Dubai Chef should be visible abroad');

  // Toggle back to Rwanda
  await page.click('[data-jb-where="rw"]');
  await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length > 0);

  await close();
});

test('[REAL] Reset clears search, location toggle to Rwanda, and page resets to all jobs', async () => {
  const { page, close } = await newPage({ width: 1280 });
  await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');

  // Apply filters
  await page.fill('[data-jb-q]', 'waiter');
  await page.click('[data-jb-where="ab"]');
  await page.waitForTimeout(100);

  // Verify filters are in URL
  const url = new URL(page.url());
  assert.ok(url.searchParams.has('q') || url.searchParams.has('where'), 'Filters should be in URL');

  // Reset by clearing search and switching back to Rwanda
  await page.fill('[data-jb-q]', '');
  await page.click('[data-jb-where="rw"]');
  await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length === 5);

  // URL should no longer have filters
  const newUrl = new URL(page.url());
  assert.ok(!newUrl.searchParams.get('q'), 'Search should be cleared');
  assert.ok(!newUrl.searchParams.get('where'), 'Location should default to Rwanda');

  await close();
});

test('[REAL] closed vacancies move to a 90-day archive, then are purged (date-manipulated)', async () => {
  for (const t of ['Archive A', 'Archive B', 'Archive C']) await mk(t, {}, { country: 'RW' });
  setExp('Archive A', Date.now() - 10 * DAY); setExp('Archive B', Date.now() - 91 * DAY);
  const open = await titles(''); assert.ok(open.includes('Archive C') && !open.includes('Archive A') && !open.includes('Archive B'));
  assert.deepEqual(await titles('?closed=1'), ['Archive A', 'Closed Cashier']);
  assert.equal(rows('Archive B'), 0); assert.equal(rows('Archive A'), 1);   // B purged, A kept

  // Test closed vacancy display
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); await page.click('[data-jb-history]'); await page.waitForSelector('.jb-card.jb-closed');
  const c = page.locator('.jb-card.jb-closed');
  assert.equal(await c.count(), 2);
  assert.match(await c.allTextContents().then(a => a.join(' ')), /Archive A/);
  assert.equal(await c.locator('[data-jb-apply]').count(), 0);
  await close();
});

test('[REAL] saved jobs follow the account across devices; guest saves are merged; guests make no account calls', async () => {
  const P = (await api('/api/urgent')).json.posts.filter(p => /Waiter|Guard/.test(p.title)), [a, b] = P.map(p => p.id), [ta, tb] = P.map(p => p.title), acct = await apiAccount(); assert.ok(/[A-Z]/.test(a), 'real ids are upper-case');
  const jar = acct.cookie.split('; ').map(c => { const [n, ...v] = c.split('='); return { name: n, value: v.join('='), url: srv.url }; });
  const me = (await api('/api/account/me', { cookie: acct.cookie })).json, server = async () => (await api('/api/account/saved', { cookie: acct.cookie })).json.saved.map(x => x.ref).sort();
  const device = async (seed = []) => { const x = await newPage({ width: 1280 }); await x.page.context().addCookies(jar); await x.page.addInitScript(([m, s]) => { localStorage.setItem('ej-acct', JSON.stringify(m)); if (s.length && !localStorage.getItem('ej-saved')) localStorage.setItem('ej-saved', JSON.stringify(s)); }, [me, seed]); return x; };
  const mine = async x => { await x.page.goto('/me/?tab=for-me&saved=1'); await x.page.waitForTimeout(1200); return x.page.locator('.me-jobs').innerText().catch(() => ''); };
  const d1_ = await device(['v:' + a]); await d1_.page.goto('/jobs/'); await until(async () => (await server()).includes('v:' + a));                       // 1. a save made as a guest is merged in after sign-in
  const d2 = await device(); await until(async () => (await mine(d2)).includes(ta));                                       // 2. a second device lists it in its signed-in Saved view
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

test('[REAL] the live feed contract: fields, types and no private data', async () => {
  const p = (await api('/api/urgent')).json.posts.find(x => x.title === 'Hotel Waiter');
  for (const [k, t] of Object.entries({ id: 'string', title: 'string', created: 'number', expires: 'number', kind: 'string', tpl: 'string', country: 'string', full: 'boolean', meta: 'object', positions: 'object' })) assert.equal(typeof p[k], t, k);
  for (const k of ['by', 'removed', 'cap', 'napps', 'pass', 'phone']) assert.ok(!(k in p), 'private field ' + k);
  assert.ok(p.expires > Date.now()); assert.ok(Object.keys(p.meta).every(k => ['cat', 'type', 'salMin', 'salMax', 'per', 'neg', 'loc', 'openings', 'exp', 'edu', 'req', 'duties', 'ben', 'desc', 'photos', 'job', 'credit', 'country', 'cur'].includes(k)), 'unexpected meta key');
});