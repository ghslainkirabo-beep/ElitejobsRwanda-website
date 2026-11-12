// Draws the share picture for every job field (shown when a field link is pasted in WhatsApp, Instagram, X…).
// Run again after adding a field or renaming one:  node tools/make-og-fields.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const careers = JSON.parse(fs.readFileSync(path.join(R, 'data/careers.json'), 'utf8'));
const ICONS = JSON.parse(fs.readFileSync(path.join(R, 'data/icons.json'), 'utf8'));
const EJ_POS = (() => { const m = fs.readFileSync(path.join(R, 'public/app.js'), 'utf8').match(/const EJ_POS = (\{[\s\S]*?\n\});/); return require('vm').runInNewContext('(' + m[1] + ')'); })();
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(R, 'public/fonts/Geist-Variable.woff2')).toString('base64');
const logo = fs.readFileSync(path.join(R, 'public/img/logo.svg'), 'utf8').replace('<svg ', '<svg width="64" height="64" ');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = (n, s, w) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ICONS.compass}</svg>`;

function card(c) {
  const pos = (EJ_POS[c.name] || '').split('|').filter(Boolean);
  const name = esc(c.name).replace(' &amp; ', ' &amp;&nbsp;');
  const size = 104;
  const chips = pos.slice(0, 3).map(p => `<span class="chip">${esc(p)}</span>`).join('');
  return `<div class="og">
  <div class="sheen"></div>
  <div class="tile">${ico(c.ic, 168, 1.35)}</div>
  <div class="txt">
    <div class="n">${pos.length} kinds of work · Kigali &amp; Rwanda</div>
    <h1 style="font-size:${size}px">${name}</h1>
    <div class="chips">${chips}</div>
  </div>
  <div class="foot"><span class="brand">${logo}<b>EliteJobs</b><small>Rwanda</small></span><span class="cta">Apply in four short chapters</span></div>
</div>`;
}
const css = `@font-face{font-family:G;src:url(${font})}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:G,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.og{position:relative;width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;background:#DCDCE0;color:#111113;display:grid;grid-template-columns:300px 1fr;column-gap:64px;align-items:center;overflow:hidden}
.sheen{position:absolute;inset:0;background:radial-gradient(900px 520px at 18% 10%,rgba(255,255,255,.75),transparent 60%),radial-gradient(700px 420px at 100% 100%,rgba(0,0,0,.06),transparent 60%)}
.tile{position:relative;width:300px;height:300px;border-radius:76px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,#3A3A3F 0%,#111113 62%);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 rgba(0,0,0,.4),0 30px 60px -20px rgba(0,0,0,.45),0 10px 24px -12px rgba(0,0,0,.35);margin-top:-40px}
.tile:after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.16),transparent 45%)}
.txt{position:relative;margin-top:-40px}
.n{font-size:26px;font-weight:560;color:#55555A;letter-spacing:-.2px}
h1{margin:14px 0 26px;text-wrap:balance;overflow:hidden;max-width:740px;font-weight:780;letter-spacing:-.045em;line-height:.96}
.chips{display:flex;flex-wrap:wrap;gap:10px;max-width:720px}
.chip{padding:10px 20px;border-radius:999px;font-size:22px;font-weight:560;color:#323236;background:rgba(255,255,255,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(0,0,0,.08)}
.foot{position:absolute;left:80px;right:80px;bottom:56px;display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:16px}.brand b{font-size:32px;font-weight:720;letter-spacing:-.02em}.brand small{font-size:24px;font-weight:500;color:#55555A;margin-left:-6px}
.cta{padding:16px 30px;border-radius:999px;background:#5B489D;color:#fff;font-size:24px;font-weight:640;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 12px 28px -10px rgba(91,72,157,.7)}`;

(async () => {
  const out = path.join(R, 'public/og/field'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const c of careers) {
    await pg.setContent(`<html><head><style>${css}</style></head><body>${card(c)}</body></html>`);
    await pg.evaluate(async () => {
      await document.fonts.ready;
      const h = document.querySelector('h1'); let s = 104;   // two lines at most: shrink until it fits
      while ((h.getBoundingClientRect().height > s * 0.96 * 2 + 4 || h.scrollWidth > h.clientWidth) && s > 60) { s -= 4; h.style.fontSize = s + 'px' }
      const cs = [...document.querySelectorAll('.chip')], top = cs[0] && cs[0].offsetTop;   // chips: one row only
      cs.forEach(c => { if (c.offsetTop > top) c.remove() });
    });
    await pg.screenshot({ path: path.join(out, c.slug + '.jpg'), type: 'jpeg', quality: 86 });
  }
  await b.close(); console.log('field share pictures:', careers.length);
})();
