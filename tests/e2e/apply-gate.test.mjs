import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, signUp } from './harness.mjs';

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

test('what was typed survives signing in again', async () => {
  const { page, context, close } = await newPage();
  await signUp(page, { name: 'Aline Uwase' }); await page.waitForSelector('[data-me-tabs]');
  await page.goto('/jobs/field/hospitality/'); await page.waitForURL(/./);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.inq = 'Waiter'; b.setAttribute('data-direct', ''); document.body.append(b); b.click() });
  await page.waitForSelector('#oa.on'); const first = page.locator('#oa input[name="first"]');
  await first.fill('Alinette'); await page.waitForTimeout(800);   // drafts are kept as you type
  await context.clearCookies();
  await page.goto('/jobs/waiter/');
  await page.locator('button[data-inq="Waiter"][data-direct]').first().click();
  await page.waitForURL(/\/account\//);
  await signUp(page, { name: 'Aline Uwase' });
  await page.waitForSelector('#oa.on', { timeout: 15000 });
  assert.equal(await page.inputValue('#oa input[name="first"]'), 'Alinette');
  await close();
});

test('Google explains pending activation without offering an inactive OAuth link', async () => {
  const { page, close } = await newPage(); await page.goto('/account/');
  await page.waitForSelector('[data-acct] input[name="phone"]'); await page.waitForTimeout(800);
  assert.equal(await page.locator('a[data-ac-g]').count(), 0);
  await page.click('button[data-ac-g][data-soon]');
  await page.waitForSelector('[data-ac-gsoon]'); await close();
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
