import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, apiAccount, newPage } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer({ port: 8791 }); });
after(async () => { await srv.stop(); });

const png = () => new Blob([new Uint8Array(20000).fill(7)], { type: 'image/png' });
const form = post => { const f = new FormData();
  for (const [k, v] of Object.entries({ post, name: 'Aline Uwase', lives: 'Kicukiro', experience: '2 years', start: 'Now', gender: 'f', consent: 'yes' })) f.append(k, v);
  for (const n of [0, 1, 2]) f.append('p' + n, png(), `p${n}.png`); return f; };
const publish = async (title, cap) => { const r = await api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', cap, meta: { loc: 'Kigali', desc: 'Front desk' }, expires: Date.now() + 864e5 } }); assert.equal(r.status, 200, r.text); return r.json.id; };

test('the applicant limit: the job takes exactly that many, then says it is full until it ends', async () => {
  const id = await publish('Receptionist', 2);
  for (let i = 0; i < 2; i++) { const a = await apiAccount(); const r = await api('/api/urgent/apply', { method: 'POST', cookie: a.cookie, form: form(id) }); assert.equal(r.status, 200, r.text); }
  const late = await apiAccount(), r = await api('/api/urgent/apply', { method: 'POST', cookie: late.cookie, form: form(id) });
  assert.equal(r.status, 410, r.text); assert.equal(r.json.full, true);
  const pub = (await api('/api/urgent')).json.posts.find(p => p.id === id);
  assert.ok(pub, 'still listed until its end time'); assert.equal(pub.full, true);
  const hub = (await api('/api/hub/posts', { headers: HUB })).json.posts.find(p => p.id === id);
  assert.equal(hub.cap, 2); assert.equal(hub.napps, 2);
});

test('two people racing for the last place: only one gets it', async () => {
  const id = await publish('Cashier', 1), A = await apiAccount(), B = await apiAccount();
  const rs = await Promise.all([A, B].map(x => api('/api/urgent/apply', { method: 'POST', cookie: x.cookie, form: form(id) })));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 410]);
});

test('a job with no limit stays open; a full job shows Full on the page and Apply only explains', async () => {
  const open = await publish('Waiter', 0), a = await apiAccount();
  assert.equal((await api('/api/urgent/apply', { method: 'POST', cookie: a.cookie, form: form(open) })).status, 200);
  assert.equal((await api('/api/urgent')).json.posts.find(p => p.id === open).full, false);
  const { page, errors, close } = await newPage();
  await page.goto('/'); await page.waitForSelector('[data-u-all]', { state: 'attached', timeout: 15000 });
  const full = await page.evaluate(async () => (await (await fetch('/api/urgent')).json()).posts.filter(p => p.full).length);
  assert.ok(full >= 1);
  await page.locator('[data-u-all]').first().evaluate(b => b.click());
  await page.waitForSelector('[data-us-list] .u-full .u-fullchip', { timeout: 10000 });
  await page.locator('[data-us-list] .u-full button').first().click();   // picking it pins it: blurred, marked Full, Apply off
  await page.waitForSelector('[data-urgent].u-isfull', { state: 'attached', timeout: 10000 });
  assert.deepEqual(errors, []); await close();
});
