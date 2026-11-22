import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { startServer, newPage, signUp, api } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const acctKey = phone => createHash('sha256').update('ejs:' + phone.slice(-9) + '|acct').digest('hex').slice(0, 32);
const ask = page => page.evaluate(() => fetch('/api/abroad/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country: 'AE', work: 'Driver' }) }).then(r => r.status));
const fresh = async page => { await page.goto('/'); await page.waitForURL(/\/me\//); };

test('an application sent from the account appears in Journey at Sent, then moves with the office', async () => {
  const { page, errors, close } = await newPage();
  const { phone } = await signUp(page); await page.waitForSelector('[data-me-tabs]');
  assert.equal(await ask(page), 200);
  await fresh(page); await page.click('[data-me-tabs] [data-tab="journey"]');
  await page.waitForSelector('[data-me-app]');
  assert.equal(await page.locator('[data-me-app]').count(), 1);
  assert.equal(await page.getAttribute('[data-me-app]', 'data-step'), '0');
  await api('/api/hub/status', { method: 'POST', headers: HUB, body: { set: { [acctKey(phone)]: [{ p: 'Driver', t: Date.now(), s: 2, c: 'interview' }] } } });
  await fresh(page); await page.click('[data-me-tabs] [data-tab="journey"]');
  await page.waitForSelector('[data-me-app][data-step="2"]');
  assert.ok(await page.isVisible('[data-me-app] [data-me-upd]'), 'shows when our team last updated it');
  assert.deepEqual(errors, []); await close();
});

test('the bell counts unread alerts and "mark all read" clears it', async () => {
  const { page, close } = await newPage();
  const { phone } = await signUp(page); await page.waitForSelector('[data-me-tabs]');
  await ask(page);
  await api('/api/hub/status', { method: 'POST', headers: HUB, body: { set: { [acctKey(phone)]: [{ p: 'Driver', t: Date.now(), s: 1, c: 'call' }] } } });
  await fresh(page); await page.waitForSelector('.me-bell .me-dot');
  const bell = Number(await page.textContent('.me-bell .me-dot'));
  await page.click('[data-me-tabs] [data-tab="alerts"]'); await page.waitForSelector('[data-me-alert]');
  assert.equal(await page.locator('[data-me-alert].is-new').count(), bell);
  await page.click('[data-me-readall]');
  await page.waitForSelector('.me-bell .me-dot', { state: 'detached' });
  assert.equal(await page.locator('[data-me-alert].is-new').count(), 0);
  await fresh(page); await page.waitForSelector('[data-me-tabs]'); await page.waitForTimeout(600);
  assert.equal(await page.locator('.me-bell .me-dot').count(), 0, 'stays read after a reload');
  await close();
});

test('alert switches are saved', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/#alerts'); await page.waitForSelector('[data-me-al="al_step"]');
  await page.click('[data-me-al="al_step"]');
  await fresh(page); await page.click('[data-me-tabs] [data-tab="alerts"]');
  await page.waitForSelector('[data-me-al="al_step"]');
  assert.equal(await page.getAttribute('[data-me-al="al_step"]', 'aria-checked'), 'false');
  await close();
});
