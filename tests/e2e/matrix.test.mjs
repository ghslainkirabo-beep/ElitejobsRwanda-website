import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, signUp } from './harness.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const TABS = ['today', 'for-me', 'journey', 'alerts', 'me'];

for (const lang of ['en', 'rw', 'fr']) test(`every tab, every width, light and dark, motion on and off — ${lang}`, async () => {
  const { page, errors, close } = await newPage({ lang });
  await signUp(page);
  await page.evaluate(() => fetch('/api/account/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: 'hospitality', roles: 'Waiter' }) }));
  await page.goto((lang === 'en' ? '' : '/' + lang) + '/me/'); await page.waitForSelector('[data-me-tabs]');
  const bad = [];
  for (const width of [320, 390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const colorScheme of ['light', 'dark']) for (const reducedMotion of ['no-preference', 'reduce']) {
      await page.emulateMedia({ colorScheme, reducedMotion });
      for (const t of TABS) {
        await page.click(`[data-me-tabs] [data-tab="${t}"]`); await page.waitForTimeout(60);
        const r = await page.evaluate(() => {
          const wide = document.documentElement.scrollWidth > innerWidth + 1;
          const small = [...document.querySelectorAll('[data-me-root] button, [data-me-root] a.btn, [data-me-root] label.btn')].filter(b => b.offsetParent && b.getBoundingClientRect().height > 0 && Math.round(b.getBoundingClientRect().height) < 44).map(b => (b.className || b.tagName) + ':' + Math.round(b.getBoundingClientRect().height));
          return { wide, small: [...new Set(small)] };
        });
        if (r.wide) bad.push(`${width} ${colorScheme} ${t}: sideways scroll`);
        if (r.small.length) bad.push(`${width} ${t}: small targets ${r.small.join(',')}`);
      }
    }
  }
  assert.deepEqual([...new Set(bad)], []); assert.deepEqual(errors, []);
  await close();
});
