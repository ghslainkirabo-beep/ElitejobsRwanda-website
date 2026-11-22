import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, signUp, api } from './harness.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const TABS = ['today', 'for-me', 'journey', 'alerts', 'me'];
const hidden = (page, sel) => page.$eval(sel, el => getComputedStyle(el).display === 'none' || !el.offsetParent).catch(() => true);

test('signing up lands in My Elite with 5 tabs and none of the public chrome', async () => {
  const { page, errors, close } = await newPage();
  await signUp(page);
  await page.waitForURL(/\/me\/(#.*)?$/, { timeout: 15000 });
  await page.goto('/'); await page.waitForURL(/\/me\//);
  await page.waitForSelector('[data-me-tabs]');
  assert.equal(await page.locator('[data-me-tabs] [data-tab]').count(), 5);
  for (const sel of ['header.nav', 'nav.tabbar', 'footer.ft', '.msg-dock']) assert.ok(await hidden(page, sel), sel + ' hidden');
  assert.deepEqual(errors, []); await close();
});

test('each tab opens by tap and by address', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/'); await page.waitForSelector('[data-me-tabs]');
  for (const t of TABS) {
    await page.click(`[data-me-tabs] [data-tab="${t}"]`);
    assert.ok(await page.isVisible(`[data-me-panel="${t}"]`), t + ' visible after tap');
    assert.equal(new URL(page.url()).hash, '#' + t);
  }
  await page.goto('/me/#journey'); await page.waitForSelector('[data-me-panel="journey"]:visible');
  assert.equal(await page.getAttribute('[data-me-tabs] [data-tab="journey"]', 'aria-current'), 'page');
  await close();
});

test('signing out returns to the normal website', async () => {
  const { page, close } = await newPage();
  await signUp(page); await page.goto('/me/'); await page.waitForSelector('[data-me-tabs]');
  await page.click('[data-me-avatar]'); await page.click('[data-me-signout]');
  await page.waitForURL(u => new URL(u).pathname === '/');
  await page.waitForSelector('header.nav', { state: 'visible' });
  assert.ok(!(await page.evaluate(() => document.cookie)).includes('ejin=1'));
  await close();
});

test('Kinyarwanda and French shells are translated', async () => {
  for (const [L, word] of [['rw', 'Uyu munsi'], ['fr', 'Aujourd’hui']]) {
    const { page, close } = await newPage({ lang: L });
    await signUp(page); await page.goto(`/${L}/`); await page.waitForURL(new RegExp(`/${L}/me/`));
    await page.waitForSelector('[data-me-tabs]');
    assert.ok((await page.textContent('[data-me-tabs]')).includes(word), L);
    await close();
  }
});

test('My Elite without a session goes to the sign-in page', async () => {
  const r = await api('/me/', { headers: { Accept: 'text/html' } });
  assert.equal(r.status, 302); assert.equal(new URL(r.location, srv.url).pathname, '/account/');
});

test('no console errors at 360 and 1280, light and dark', async () => {
  for (const width of [360, 1280]) for (const scheme of ['light', 'dark']) {
    const { page, errors, close } = await newPage({ width, scheme });
    await signUp(page); await page.goto('/me/'); await page.waitForSelector('[data-me-tabs]');
    for (const t of TABS) await page.click(`[data-me-tabs] [data-tab="${t}"]`);
    assert.deepEqual(errors, [], `${width} ${scheme}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll ${width}`);
    await close();
  }
});
