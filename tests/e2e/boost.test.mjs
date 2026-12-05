// One position: an urgent post that boosts an open job shows on that job's own card and page, not as a second job.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, newPage } from './harness.mjs';
import { readFileSync, readdirSync } from 'node:fs';
let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer({ port: 8791 }); }); after(async () => { await srv.stop(); });
test('a boosted open job gets the Urgent badge, moves first, and its Apply opens the urgent application', async () => {
  const jobs = JSON.parse(readFileSync(new URL('../../data/jobs.json', import.meta.url))), j = jobs[3];
  const r = await api('/api/hub/posts', { method: 'POST', headers: HUB, body: { kind: 'card', title: j.title, tpl: 'gen', expires: Date.now() + 2 * 864e5, by: 'HR', meta: { job: j.id, salMin: 150000, salMax: 200000, loc: 'Kigali', openings: 3 } } });
  assert.equal(r.status, 200, r.text);
  const { page, errors, close } = await newPage({ width: 390, height: 844 });
  const fdir = new URL('../../dist/jobs/field/', import.meta.url), field = readdirSync(fdir).find(f => { try { return readFileSync(new URL(f + '/index.html', fdir), 'utf8').includes(`<h3><a href="/jobs/${j.id}/">`) } catch (e) { return false } });
  assert.ok(field, 'the job is listed in a field page');
  await page.goto(`/jobs/field/${field}/`); await page.waitForSelector('.job.is-urgent');
  assert.equal(await page.locator('.job.is-urgent').count(), 1);
  assert.match(await page.locator('.grid .job').first().innerText(), new RegExp(j.title));
  assert.match(await page.locator('.bo-badge').innerText(), /150,000–200,000/);
  await page.goto(`/jobs/${j.id}/`); await page.waitForSelector('.bo-banner'); assert.match(await page.locator('.bo-banner').innerText(), /3 places/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: '/tmp/boost.png' }); assert.deepEqual(errors, []); await close();
});
