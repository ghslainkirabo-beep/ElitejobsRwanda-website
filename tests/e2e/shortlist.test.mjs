import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, newPage } from './harness.mjs';
let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer({ port: 8793 }); }); after(async () => { await srv.stop(); });

test('employer shortlist: private link, no contacts, Interview / Not this one goes back to the Hub', async () => {
  assert.equal((await api('/api/hub/shortlist', { method: 'POST', body: { people: [{ name: 'x' }] } })).status, 401, 'only the Hub makes links');
  const r = await api('/api/hub/shortlist', { method: 'POST', headers: HUB, body: { title: 'Driver', employer: 'Serena', days: 7, people: [{ ref: 'p788000001', name: 'Aline U.', mark: 17.5, points: ['Category C licence', '3 years driving'], phone: '0788000001' }, { ref: 'p788000002', name: 'Eric M.', mark: 15 }] } });
  assert.equal(r.status, 200, r.text); const id = r.json.id; assert.match(r.json.url, /\/s\/#/);
  const pub = await api('/api/shortlist/' + id); assert.equal(pub.json.people.length, 2); assert.ok(!JSON.stringify(pub.json).includes('0788'), 'no contacts'); assert.ok(!('ref' in pub.json.people[0]));
  assert.equal((await api('/api/shortlist/AAAAAAAAAAAAAAAAAAAAAAAAAAAA')).status, 404);
  const { page, errors, close } = await newPage({ width: 390, height: 844 });
  await page.goto('/s/#' + id); await page.waitForSelector('.sl-p', { timeout: 10000 });
  assert.equal(await page.locator('.sl-p').count(), 2);
  await page.locator('[data-sl-pick="0|interview"]').click(); await page.waitForSelector('.sl-p.is-interview', { timeout: 8000 });
  const back = await api('/api/hub/shortlist/' + id, { headers: HUB }); assert.equal(back.json.people[0].pick.v, 'interview'); assert.equal(back.json.people[0].ref, 'p788000001');
  await page.goto('/employers/toolkit/'); await page.waitForSelector('.tk-card'); assert.ok(await page.locator('.tk-card').count() >= 7);
  assert.deepEqual(errors, []); await close();
});
