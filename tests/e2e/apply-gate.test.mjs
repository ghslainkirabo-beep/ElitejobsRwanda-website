import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, signUp, signIn } from './harness.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });

test('a signed-out Apply asks to sign in first, then reopens the same application inside My Elite', async () => {
  const { page, errors, close } = await newPage();
  await page.goto('/jobs/waiter/');
  await page.locator('button[data-inq="Waiter"][data-direct]').first().click();
  await page.waitForURL(/\/account\//); await page.waitForSelector('[data-ac-apply-note]');
  await signUp(page, { name: 'Aline Uwase' });
  await page.waitForURL(/\/me\//); await page.waitForSelector('#oa.on', { timeout: 15000 });
  assert.deepEqual(errors, []); await close();
});

test('what was typed survives signing in again (same person)', async () => {
  const { page, context, close } = await newPage();
  const me = await signUp(page, { name: 'Aline Uwase' }); await page.waitForSelector('[data-me-tabs]');
  await page.goto('/jobs/field/hospitality/'); await page.waitForURL(/./);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.inq = 'Waiter'; b.setAttribute('data-direct', ''); document.body.append(b); b.click() });
  await page.waitForSelector('#oa.on'); const first = page.locator('#oa input[name="first"]');
  await first.fill('Alinette'); await page.waitForTimeout(800);   // drafts are kept as you type
  await context.clearCookies();
  await page.goto('/jobs/waiter/');
  await page.locator('button[data-inq="Waiter"][data-direct]').first().click();
  await page.waitForURL(/\/account\//);
  await signIn(page, me);
  await page.waitForSelector('#oa.on', { timeout: 15000 });
  assert.equal(await page.inputValue('#oa input[name="first"]'), 'Alinette');
  await close();
});

test('Continue with Google is always there; until it is switched on it says it is coming soon', async () => {
  const { page, close } = await newPage({ width: 390 });
  await page.goto('/account/'); await page.waitForSelector('[data-ac-g]');
  await page.locator('[data-ac-g]:visible').first().click();
  await page.waitForSelector('[data-ac-gsoon]:visible');
  assert.match(await page.locator('[data-ac-gsoon]:visible').first().textContent(), /coming soon/i);
  assert.ok(new URL(page.url()).pathname === '/account/', 'stays on the page');
  await close();
});

test('the Abroad request asks to sign in first, then opens inside My Elite', async () => {
  const { page, close } = await newPage();
  await page.goto('/abroad/'); await page.waitForSelector('[data-ab-ask]');
  await page.selectOption('[data-ab-sel]', 'AE'); await page.fill('[data-ab-ask] [name="w"]', 'Driver');
  await page.fill('[data-ab-ask] [name="n"]', 'Jean Mugabo'); await page.fill('[data-ab-ask] [name="p"]', '0788123456');
  await page.click('[data-ab-ask] button[type="submit"]');
  await page.waitForURL(/\/account\//);
  await signUp(page);
  await page.waitForSelector('[data-me-ask]');
  assert.equal(await page.inputValue('[data-me-ask] select'), 'AE');
  assert.equal(await page.inputValue('[data-me-ask] input[name="w"]'), 'Driver');
  await page.click('[data-me-ask] button[type="submit"]');
  await page.waitForSelector('[data-me-ask-ok]');
  await close();
});
