// Jobs board, phase A. Every test here is REAL INTEGRATION: the built site, the real Functions code and a real local D1 database
// (isolated, in a temporary folder) — nothing is mocked. Test vacancies live only in that temporary database.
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

before(async () => {
  srv = await startServer({ port: 8802 });
  await mk('Hotel Waiter', { cat: 'hosp', type: 'Full-time', exp: '2 years', salMin: 100000, salMax: 150000, per: 'month', req: ['English', 'Customer service'] });
  await mk('Night Guard', { cat: 'secur', type: 'Part-time', exp: 'No experience', salMin: 80000, per: 'month', req: ['Fitness'], loc: 'Musanze' });
  await mk('Truck Driver', { cat: 'drive', type: 'Full-time', exp: '5 years', salMin: 200000, salMax: 300000, per: 'month', req: ['Licence B', 'English'] });
  await mk('Day Cleaner', { cat: 'clean', type: 'Contract', salMin: 5000, salMax: 5000, per: 'day' });
  await mk('Line Cook', { cat: 'hosp', type: 'Full-time', exp: '1 year' });
  d1 = openDb(srv.dir);
});
after(() => srv.stop());

test('filters combine, match the API data and live in the address', async () => {
  const w = (await api('/api/urgent')).json.posts.find(p => p.title === 'Hotel Waiter');   // the metadata really round-trips through the feed
  assert.deepEqual([w.meta.type, w.meta.exp, w.meta.req], ['Full-time', '2 years', ['English', 'Customer service']]);
  const cases = { 'cat=hosp': ['Hotel Waiter', 'Line Cook'], 'cat=hosp&type=Full-time&exp=2': ['Hotel Waiter', 'Line Cook'], 'skill=english': ['Hotel Waiter', 'Truck Driver'], 'min=90000&max=160000': ['Hotel Waiter'], 'skill=english&min=150000&type=Full-time&exp=2': ['Hotel Waiter'], 'type=contract': ['Day Cleaner'], 'exp=0': ['Night Guard'], 'cat=zzz&exp=abc&min=-5': ['Day Cleaner', 'Hotel Waiter', 'Line Cook', 'Night Guard', 'Truck Driver'] };
  const { page, errors, close } = await newPage({ width: 1280 });
  for (const [qs, want] of Object.entries(cases)) {
    await page.goto('/jobs/?' + qs); await page.waitForSelector('[data-jb-n]'); await page.waitForTimeout(150);
    assert.deepEqual((await page.locator('.jb-card h3').allInnerTexts()).sort(), want, qs);
  }
  await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]'); await page.click('.jb-adv summary');
  await page.selectOption('[data-jb-f="cat"]', 'hosp'); await page.fill('[data-jb-f="skill"]', 'english');
  await page.waitForFunction(() => /cat=hosp/.test(location.search) && /skill=english/.test(location.search));
  assert.deepEqual(await page.locator('.jb-card h3').allInnerTexts(), ['Hotel Waiter']); assert.match(await page.locator('.jb-card').first().innerText(), /Full-time · 2 years/);
  assert.deepEqual(errors, []); await close();
});

test('closed vacancies move to a 90-day archive, then are purged (date-manipulated)', async () => {
  for (const t of ['Archive A', 'Archive B', 'Archive C']) await mk(t);
  setExp('Archive A', Date.now() - 10 * DAY); setExp('Archive B', Date.now() - 91 * DAY);
  const open = await titles(''); assert.ok(open.includes('Archive C') && !open.includes('Archive A') && !open.includes('Archive B'));
  assert.deepEqual(await titles('?closed=1'), ['Archive A']); assert.equal(rows('Archive B'), 0); assert.equal(rows('Archive A'), 1);   // B purged, A kept
  const staff = await api('/api/hub/posts?archive=1', { headers: HUB }); assert.ok(staff.json.posts.some(p => p.title === 'Archive A'));
  assert.ok([401, 403].includes((await api('/api/hub/posts?archive=1')).status));                                                   // staff only
  setExp('Archive A', Date.now() - 91 * DAY); assert.deepEqual(await titles('?closed=1'), []); assert.equal(rows('Archive A'), 0);
  await mk('Archive D'); setExp('Archive D', Date.now() - 2 * DAY);
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/?closed=1'); await page.waitForSelector('.jb-card.jb-closed');
  const c = page.locator('.jb-card.jb-closed'); assert.equal(await c.count(), 1); assert.match(await c.innerText(), /Archive D[\s\S]*ended/); assert.equal(await c.locator('[data-jb-apply]').count(), 0); await close();
});

test('saved-jobs API: sign-in required, validated, private to each account', async () => {
  assert.equal((await api('/api/account/saved')).status, 401);
  const a = await apiAccount(), b = await apiAccount(); assert.ok(a.cookie && b.cookie);
  const post = (c, body) => api('/api/account/saved', { method: 'POST', cookie: c, body });
  assert.equal((await post(a.cookie, { add: ['v:abc123', 'receptionist'] })).json.saved.length, 2);
  assert.equal((await post(a.cookie, { add: ['v:abc123'] })).json.saved.length, 2);                       // no duplicates
  assert.equal((await api('/api/account/saved', { cookie: b.cookie })).json.saved.length, 0);               // another account sees nothing
  assert.equal((await post(a.cookie, { add: ['../etc'] })).status, 400); assert.equal((await post(a.cookie, { add: Array(101).fill('x1') })).status, 400);
  assert.equal((await post(a.cookie, { remove: ['v:abc123'] })).json.saved.length, 1);
});

test('the live feed contract: fields, types and no private data', async () => {
  const p = (await api('/api/urgent')).json.posts.find(x => x.title === 'Hotel Waiter');
  for (const [k, t] of Object.entries({ id: 'string', title: 'string', created: 'number', expires: 'number', kind: 'string', tpl: 'string', country: 'string', full: 'boolean', meta: 'object', positions: 'object' })) assert.equal(typeof p[k], t, k);
  for (const k of ['by', 'removed', 'cap', 'napps', 'pass', 'phone']) assert.ok(!(k in p), 'private field ' + k);
  assert.ok(p.expires > Date.now()); assert.ok(Object.keys(p.meta).every(k => ['cat', 'type', 'salMin', 'salMax', 'per', 'neg', 'loc', 'openings', 'exp', 'edu', 'req', 'duties', 'ben', 'desc', 'photos', 'job', 'credit', 'country', 'cur'].includes(k)), 'unexpected meta key');
});
