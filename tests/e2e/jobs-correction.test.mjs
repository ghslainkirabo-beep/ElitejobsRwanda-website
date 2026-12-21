// Phase A corrections. Labels: [REAL] = built site + real Functions code + real local D1 in a temporary folder; [SIMULATED] = the feed is mocked; [UNIT] = a pure function, no server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
import { startServer, newPage, api, apiAccount } from './harness.mjs';

const HUB = { Authorization: 'Bearer test-hub-token' }, DAY = 864e5; let srv, d1;
const openDb = dir => { for (const f of fs.readdirSync(dir, { recursive: true }).map(String).filter(x => x.endsWith('.sqlite'))) { const d = new DatabaseSync(path.join(dir, f)); d.exec('PRAGMA busy_timeout=5000'); if (d.prepare("SELECT 1 FROM sqlite_master WHERE name='posts'").get()) return d; d.close(); } throw new Error('no D1'); };
const mk = (title, meta = {}, extra = {}) => api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', meta: { loc: 'Kigali', ...meta }, expires: Date.now() + 5 * DAY, ...extra } });
const titlesOn = async (page, qs) => { await page.goto('/jobs/' + qs); await page.waitForSelector('[data-jb-n]'); await page.waitForTimeout(150); return (await page.locator('.jb-card h3').allInnerTexts()).sort(); };
const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 150)); } throw new Error('timed out'); };

before(async () => {
  srv = await startServer({ port: 8811 });
  await mk('Hotel Waiter', { cat: 'hosp', exp: '2 years', salMin: 100000, salMax: 150000, per: 'month' });
  await mk('Night Guard', { cat: 'secur', exp: 'No experience', salMin: 80000, per: 'month' });
  await mk('Truck Driver', { cat: 'drive', exp: '5+ years', salMin: 200000, salMax: 300000, per: 'month' });
  await mk('Day Cleaner', { cat: 'clean', salMin: 5000, salMax: 5000, per: 'day' });                                  // no experience text, pay by the day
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

test('[REAL] experience and pay filters keep unclear jobs visible on request, never silently', async () => {
  const { page, close } = await newPage({ width: 1280 });
  assert.deepEqual(await titlesOn(page, '?exp=2'), ['Hotel Waiter', 'Night Guard']);                                  // minimum asked <= 2 years
  assert.match(await page.locator('[data-jb-note]').innerText(), /2 more jobs could not be checked/);              // Day Cleaner (no text) and Mixed Role (unreadable), plus Dubai is abroad
  await page.click('[data-jb-inc]'); assert.match(page.url(), /inc=1/); assert.ok((await page.locator('.jb-card h3').allInnerTexts()).includes('Mixed Role'));
  assert.deepEqual(await titlesOn(page, '?min=90000'), ['Hotel Waiter', 'Mixed Role', 'Truck Driver']);               // Night Guard 80,000 is below; Day Cleaner is paid by the day
  assert.match(await page.locator('[data-jb-note]').innerText(), /1 more job could not be checked/); await close();
});

test('[REAL] Reset clears everything: country, archive mode, every filter', async () => {
  const { page, close } = await newPage({ width: 1280 }); assert.deepEqual(await titlesOn(page, '?where=ab&closed=1&cat=hosp&exp=2&inc=1&q=zz&pay=1&sort=soon'), []);
  await page.click('[data-jb-reset]'); await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length > 0);
  assert.equal(new URL(page.url()).search, ''); assert.equal(await page.locator('[data-jb-where="rw"]').getAttribute('aria-pressed'), 'true'); assert.equal(await page.locator('[data-jb-cl]').isChecked(), false);
  assert.equal(await page.locator('.jb-card h3', { hasText: 'Closed Cashier' }).count(), 0); assert.equal(await page.locator('[data-jb-n]').innerText(), '5 open jobs'); await close();
});

test('[REAL] the count is accurate for archived vacancies; country classification and the page limit hold', async () => {
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/?closed=1'); await page.waitForSelector('.jb-card.jb-closed');
  assert.equal(await page.locator('[data-jb-n]').innerText(), '1 closed vacancy (last 90 days)');
  assert.deepEqual(await titlesOn(page, '?where=ab'), ['Dubai Chef']); assert.ok(!(await titlesOn(page, '')).includes('Dubai Chef'));   // country AE is Abroad, not Rwanda
  await page.goto('/jobs/?show=999'); await page.waitForSelector('.jb-card'); assert.equal(await page.locator('.jb-card[data-jb-id]').count(), 5);   // clamped, no crash
  const f = (await api('/api/urgent')).json; assert.equal(f.total, f.posts.length); await close();
});

test('[SIMULATED] when the feed is cut at its limit the page says so', async () => {
  const { page, close } = await newPage({ width: 1280 }); const posts = Array.from({ length: 200 }, (_, i) => ({ id: 'p' + i, title: 'Job ' + i, place: 'Kigali', created: Date.now() - i, expires: Date.now() + DAY * 5, kind: 'card', meta: {}, positions: [], country: 'RW' }));
  await page.route('**/api/urgent', r => r.fulfill({ json: { total: 340, posts } })); await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  assert.equal(await page.locator('[data-jb-n]').innerText(), '200 open jobs — showing the newest 200 of 340'); await close();
});

test('[REAL] vacancy metadata is validated: nothing is silently misread', async () => {
  const bad = async (meta, extra = {}) => (await mk('Bad ' + Math.random(), meta, extra)).status;
  assert.equal(await bad({ per: 'yearly' }), 400); assert.equal(await bad({ salMin: 200000, salMax: 100000, per: 'month' }), 400); assert.equal(await bad({ exp: 'x'.repeat(41) }), 400);
  assert.equal(await bad({}, { country: 'ZZZ' }), 400); assert.equal(await bad({ cur: 'RWFX' }), 400); assert.equal(await bad({ salMin: 100000, salMax: 150000, per: 'month', exp: '2 years' }), 200);
});

test('[REAL] saved jobs follow the account across devices; guest saves are merged; guests make no account calls', async () => {
  const P = (await api('/api/urgent')).json.posts.filter(p => /Waiter|Guard/.test(p.title)), [a, b] = P.map(p => p.id), [ta, tb] = P.map(p => p.title), acct = await apiAccount(); assert.ok(/[A-Z]/.test(a), 'real ids are upper-case');
  const jar = acct.cookie.split('; ').map(c => { const [n, ...v] = c.split('='); return { name: n, value: v.join('='), url: srv.url }; });
  const me = (await api('/api/account/me', { cookie: acct.cookie })).json, server = async () => (await api('/api/account/saved', { cookie: acct.cookie })).json.saved.map(x => x.ref).sort();
  const device = async (seed = []) => { const x = await newPage({ width: 1280 }); await x.page.context().addCookies(jar); await x.page.addInitScript(([m, s]) => { localStorage.setItem('ej-acct', JSON.stringify(m)); if (s.length && !localStorage.getItem('ej-saved')) localStorage.setItem('ej-saved', JSON.stringify(s)); }, [me, seed]); return x; };
  const mine = async x => { await x.page.goto('/me/?tab=for-me&saved=1'); await x.page.waitForTimeout(1200); return x.page.locator('.me-jobs').innerText().catch(() => ''); };
  const d1_ = await device(['v:' + a]); await d1_.page.goto('/jobs/'); await until(async () => (await server()).includes('v:' + a));                       // 1. a save made as a guest is merged in after sign-in
  const d2 = await device(); await until(async () => (await mine(d2)).includes(ta));                                                                         // 2. a second device lists it in its signed-in Saved view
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
