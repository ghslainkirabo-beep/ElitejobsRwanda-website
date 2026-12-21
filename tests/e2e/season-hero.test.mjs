// Christmas logo layer and the BK Arena hero refinement. All [REAL]: the built site in a real browser against the real Functions code and a real local D1 database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, api, apiAccount } from './harness.mjs';
let srv; before(async () => { srv = await startServer({ port: 8860 }); }); after(() => srv.stop());
const box = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, w: b.width, h: b.height }; }, sel);

test('[REAL] hero: photos sit lower, clear the arrows and stats, both slides keep one height, transitions still work', async () => {
  const base = { 390: 170, 768: 182, 1366: 182, 1920: 182 };   // where the photo card began before the refinement
  for (const [w, h] of [[390, 844], [768, 1024], [1366, 768], [1920, 1080]]) {
    const { page, errors, close } = await newPage({ width: w, height: h }); await page.goto('/'); await page.waitForTimeout(900); const heights = [];
    for (const i of [0, 1]) {
      if (i) { await page.locator('.ej-tab').nth(1).click(); await page.waitForFunction(() => document.querySelector('.ej-hero').dataset.ehI === '1'); await page.waitForTimeout(900); }
      const m = await box(page, '.ej-slide.on .ej-media'), c = await box(page, '.ej-arr'), st = await box(page, '.ej-stat'), hero = await box(page, '.ej-hero'); heights.push(hero.h);
      assert.ok(m.top >= base[w] + 6, `${w}px slide ${i}: card top ${m.top} should be lower than ${base[w]}`);
      if (w > 900) assert.ok(c.top - m.bottom >= 8, `${w}px slide ${i}: card touches the arrows (${c.top - m.bottom}px gap)`);
      if (st && w > 900) assert.ok(st.top - m.bottom >= 8, `${w}px slide ${i}: card touches the stats`);
      assert.ok(await page.evaluate(() => { const i = document.querySelector('.ej-bgimg img'); return i && i.complete && i.naturalWidth > 0 && /bk-arena/.test(i.currentSrc); }), 'BK Arena photo is loaded');
    }
    assert.ok(Math.abs(heights[0] - heights[1]) <= 2, `${w}px: the two slides differ in height ${heights}`); assert.deepEqual(errors.filter(e => !/net::ERR/.test(String(e))), []); await close();
  }
});

test('[REAL] Christmas logo: header, footer and account show it; the live wordmark and tagline are untouched', async () => {
  for (const w of [390, 1366]) {
    const { page, close } = await newPage({ width: w, height: 800 });
    for (const url of ['/', '/jobs/', '/account/']) {
      await page.goto(url); await page.waitForTimeout(900); assert.equal(await page.evaluate(() => document.documentElement.dataset.season), 'christmas');
      const hat = await box(page, '.nav-in .xm-hat'); assert.ok(hat && hat.w >= 12 && hat.top >= 0, `${url} ${w}px: hat is visible and not cut off at the top`);
      assert.equal(await page.locator('.nav-in .brand img').count(), 1, 'one mark image only: no raster wordmark');
      assert.match(await page.locator('.nav-in .brand-text').innerText(), /Elite\s*Jobs/); assert.equal(await page.locator('.nav-in a.brand').getAttribute('href'), '/'); assert.match(await page.locator('.nav-in a.brand').getAttribute('aria-label'), /Elite Jobs Rwanda/);
    }
    await page.goto('/account/'); await page.waitForSelector('.ac-wrap .xm-hat >> visible=true'); const l = await box(page, '.ac-wrap .xm-wrap img'); assert.ok(l.w >= 20 && l.w <= 58, 'account logo keeps its size');
    await page.goto('/'); await page.evaluate(() => scrollTo(0, 1e6)); await page.waitForSelector('.ft-brand .xm-hat', { state: 'attached' }); assert.ok((await box(page, '.ft-brand .xm-hat')).w > 8, 'footer logo has the hat');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('link[rel=icon]')].every(l => /favicon-xmas/.test(l.getAttribute('href')))), 'favicon is seasonal'); await close();
  }
});

test('[REAL] the dashboard shows the Christmas logo too', async () => {
  const acct = await apiAccount(), me = (await api('/api/account/me', { cookie: acct.cookie })).json, jar = acct.cookie.split('; ').map(c => { const [n, ...v] = c.split('='); return { name: n, value: v.join('='), url: srv.url }; });
  for (const w of [1280, 390]) { const { page, close } = await newPage({ width: w, height: 800 }); await page.context().addCookies(jar); await page.addInitScript(m => localStorage.setItem('ej-acct', JSON.stringify(m)), me); await page.goto('/me/'); await page.waitForTimeout(1500);
    const hat = await box(page, w > 900 ? '.me-side-brand .xm-hat' : '.me-brand .xm-hat'); assert.ok(hat && hat.w > 6 && hat.right > 0, `dashboard ${w}px has the hat`); await close(); }
});

test('[REAL] after the season ends the standard logo returns by itself, with no rebuild', async () => {
  const { page, close } = await newPage({ width: 1366, height: 800 }); await page.clock.install({ time: new Date('2027-02-01T10:00:00Z') });
  for (const url of ['/', '/account/']) { await page.goto(url); await page.waitForTimeout(900); assert.equal(await page.evaluate(() => document.documentElement.dataset.season), undefined);
    assert.equal(await page.locator('.xm-hat:visible').count(), 0, 'no hat is drawn'); assert.ok(await page.evaluate(() => [...document.querySelectorAll('link[rel=icon]')].every(l => !/xmas/.test(l.getAttribute('href')))), 'standard favicon is back'); }
  assert.ok((await box(page, '.nav-in .brand-mark')).w >= 40, 'the standard mark is still there'); await close();
});
