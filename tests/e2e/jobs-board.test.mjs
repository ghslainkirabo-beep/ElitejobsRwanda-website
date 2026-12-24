// The jobs board (/jobs/): simplified with search and location toggle only
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, api } from './harness.mjs';

const HUB = { Authorization: 'Bearer test-hub-token' };
let srv;
before(async () => {
  srv = await startServer({ port: 8798 });
  const mk = (title, loc, hrs, sal) => api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', meta: { loc, desc: title + ' — test vacancy', ...(sal ? { salMin: sal, salMax: sal + 50000, per: 'month' } : {} ) }, expires: Date.now() + hrs * 36e5 } });
  await mk('Test Receptionist', 'Kigali', 72, 150000); await mk('Test Driver', 'Musanze', 20); await mk('Test Waiter', 'Kigali', 24 * 9, 90000);
});
after(() => srv.stop());
const card = (page, t) => page.locator('.jb-card', { has: page.locator('h3', { hasText: t }) });

test('cards show the real status, pay and attribution', async () => {
  const { page, errors, close } = await newPage({ width: 1280 }); await page.goto('/jobs/');
  await page.waitForSelector('.jb-card[data-jb-id]'); assert.equal(await page.locator('.jb-card[data-jb-id]').count(), 3);
  assert.match(await card(page, 'Driver').innerText(), /Hiring today[\s\S]*Pay not listed[\s\S]*Posted by Elite Jobs Rwanda/);
  assert.match(await card(page, 'Receptionist').innerText(), /Closing soon[\s\S]*150,000/);
  assert.match(await card(page, 'Waiter').innerText(), /9 days left/);
  assert.equal(await page.locator('[data-jb-n]').innerText(), '3 open jobs'); assert.deepEqual(errors, []); await close();
});

test('search and location toggle work, live in the address', async () => {
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  // Search for "musanze" - should only show Test Driver
  await page.fill('[data-jb-q]', 'musanze'); await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length === 1);
  assert.equal(await page.locator('.jb-card h3').first().innerText(), 'Test Driver');
  assert.match(page.url(), /q=musanze/);

  // Reset search
  await page.fill('[data-jb-q]', ''); await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length === 3);

  // Location toggle to Abroad - should show 0 jobs (all are in Rwanda)
  await page.click('[data-jb-where="ab"]');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.jb-card[data-jb-id]').count(), 0);
  assert.ok(/where=ab/.test(page.url()));

  // Location toggle back to Rwanda
  await page.click('[data-jb-where="rw"]');
  await page.waitForFunction(() => document.querySelectorAll('.jb-card[data-jb-id]').length === 3);
  assert.equal(await page.locator('[data-jb-where="rw"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-jb-where="ab"]').getAttribute('aria-pressed'), 'false');

  // Empty search shows nothing
  await page.fill('[data-jb-q]', 'zzzz'); await page.waitForSelector('[data-jb-out] .empty');
  assert.equal(await page.locator('.jb-card[data-jb-id]').count(), 0);
  await close();
});

test('save persists, share opens, apply opens the existing flow', async () => {
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); await page.waitForSelector('.jb-card[data-jb-id]');
  await card(page, 'Driver').locator('[data-save]').click(); assert.equal(await card(page, 'Driver').locator('[data-save]').getAttribute('aria-pressed'), 'true');
  await page.reload(); await page.waitForSelector('.jb-card[data-jb-id]'); assert.equal(await card(page, 'Driver').locator('[data-save]').getAttribute('aria-pressed'), 'true');

  await page.click('[data-jb-where="ab"]'); await page.waitForTimeout(100); await page.click('[data-jb-where="rw"]');
  await page.reload(); await page.waitForSelector('.jb-card[data-jb-id]');
  assert.match(await card(page, 'Driver').innerText(), /Driver/);
  assert.match(await card(page, 'Driver').locator('a[href^="https://wa.me/"]').getAttribute('href'), /wa\.me\/\?text=.*Test%20Driver/);
  await card(page, 'Driver').locator('[data-jb-share]').click(); await page.waitForSelector('[data-sh-job]', { state: 'visible' });
  await page.keyboard.press('Escape');
  await card(page, 'Waiter').locator('[data-jb-apply]').click(); await page.waitForURL(/account.*apply=1/);
  await page.waitForSelector('[data-ac-apply-note]');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ej-resume')).t), 'urgent');
  await close();
});

test('a closed vacancy is muted and cannot be applied to', async () => {
  const { page, close } = await newPage({ width: 1280 });
  await page.route('**/api/urgent?closed=1', r => r.fulfill({ json: { posts: [{ id: 'old1', title: 'Ended Cashier', place: 'Kigali', created: Date.now() - 9e8, expires: Date.now() - 864e5, kind: 'card', meta: {}, positions: [], country: 'RW' }] } }));
  await page.goto('/jobs/?closed=1'); await page.waitForSelector('.jb-card.jb-closed');
  const c = page.locator('.jb-card.jb-closed'); assert.match(await c.innerText(), /Closed[\s\S]*This opportunity has ended/);
  assert.equal(await c.locator('[data-jb-apply]').count(), 0); assert.ok(await c.locator('button[disabled]').isVisible()); await close();
});

test('the page says plainly that the 12 standard roles are not vacancies', async () => {
  const { page, close } = await newPage({ width: 1280 }); await page.goto('/jobs/'); const t = await page.locator('main').innerText();
  assert.match(t, /Roles we recruit for/); assert.match(t, /not open vacancies/); assert.ok(!/open roles/i.test(t)); await close();
});