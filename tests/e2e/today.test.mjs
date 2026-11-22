import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, signUp, api } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const post = (title, country = 'RW') => api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', country, meta: { loc: country === 'RW' ? 'Kicukiro' : 'Dubai', desc: 'Work', country }, expires: Date.now() + 864e5 } });
const profile = (page, body) => page.evaluate(b => fetch('/api/account/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.status), body);

test('a new account with no profile is invited to choose its work', async () => {
  const { page, errors, close } = await newPage();
  await signUp(page); await page.goto('/me/#today');
  await page.waitForSelector('[data-me-empty="work"]');
  await page.click('[data-me-tabs] [data-tab="for-me"]');
  await page.waitForSelector('[data-me-panel="for-me"] [data-me-empty="work"]');
  assert.deepEqual(errors, []); await close();
});

test('the greeting uses the name and the time of day', async () => {
  const { page, close } = await newPage();
  await signUp(page, { name: 'Aline Uwase' }); await page.goto('/me/#today');
  const h = await page.textContent('[data-me-hello]');
  assert.match(h, /^Good (morning|afternoon|evening), Aline$/);
  await close();
});

test('For me shows only jobs that fit the chosen work, each saying why', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/');
  assert.equal(await profile(page, { fields: 'hospitality', roles: 'Waiter', district: 'kicukiro' }), 200);
  await page.goto('/me/#for-me'); await page.waitForSelector('[data-me-job]');
  const titles = await page.$$eval('[data-me-job] h3', a => a.map(x => x.textContent.toLowerCase()));
  assert.ok(titles.some(t => t.includes('waiter')), 'waiter listed');
  assert.ok(!titles.some(t => t.includes('driver')), 'no driver');
  assert.equal(await page.locator('[data-me-job]').count(), await page.locator('[data-me-job] .me-why').count());
  await close();
});

test('new jobs since the last visit are counted, then reset', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/'); await page.waitForSelector('[data-me-empty="work"]');   // this visit has saved its own time first
  await page.waitForTimeout(300);
  await profile(page, { fields: 'cleaning', roles: 'Cleaner', seen: String(Date.now() - 1000) });
  assert.equal((await post('Cleaner')).status, 200);
  await page.goto('/'); await page.waitForURL(/\/me\//); await page.waitForSelector('[data-me-new]');   // a fresh visit (a hash-only goto would keep the old page)
  assert.equal(await page.getAttribute('[data-me-new]', 'data-n'), '1');
  await page.reload(); await page.waitForSelector('[data-me-new]');
  assert.equal(await page.getAttribute('[data-me-new]', 'data-n'), '0');
  await close();
});

test('the Abroad filter shows only jobs abroad', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/');
  await profile(page, { fields: 'hospitality', roles: 'Waiter' });
  await post('Waiter', 'AE'); await post('Waiter');
  await page.goto('/abroad/'); await page.waitForURL(/\/me\//);
  await page.waitForSelector('[data-me-job]');
  const kinds = await page.$$eval('[data-me-job]', a => a.map(x => x.dataset.kind));
  assert.ok(kinds.length > 0); assert.ok(kinds.every(k => k === 'abroad'), kinds.join(','));
  await close();
});

test('offline after loading keeps the tab and says so calmly', async () => {
  const { page, context, close } = await newPage();
  await signUp(page); await page.goto('/me/');
  await profile(page, { fields: 'hospitality', roles: 'Waiter' });
  await page.goto('/me/#for-me'); await page.waitForSelector('[data-me-job]');
  await context.setOffline(true); await page.evaluate(() => dispatchEvent(new Event('offline')));
  await page.click('[data-me-tabs] [data-tab="today"]'); await page.click('[data-me-tabs] [data-tab="for-me"]');
  await page.waitForSelector('.me-off'); assert.ok(await page.locator('[data-me-job]').count() > 0);
  await context.setOffline(false); await close();
});
