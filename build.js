#!/usr/bin/env node
// Builds the Elite Jobs Rwanda website into ./dist
//
// Every page is real HTML (so Google can read it and it works without JavaScript);
// app.js then makes moving between pages instant and animated, like an app (SPA),
// and sw.js lets people install it and open it offline (PWA).
//
// Jobs come from data/jobs.json. Later the Elitejobs Hub will write that file
// (Publish to website), and Cloudflare rebuilds the site by itself.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = __dirname, OUT = path.join(ROOT, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site.json'), 'utf8'));
// Seasonal branding (Christmas): a removable layer over the standard logo. Switch it off with "on": false in data/site.json, or it ends by itself on the "to" date.
const SEASON = site.season && site.season.on ? site.season : null, TODAYISO = new Date().toISOString().slice(0, 10);
const SEASON_ATTR = SEASON ? ` data-season-name="${SEASON.name}" data-season-from="${SEASON.from}" data-season-to="${SEASON.to}"${TODAYISO >= SEASON.from && TODAYISO <= SEASON.to ? ` data-season="${SEASON.name}"` : ''}` : '';
const XM_DECO = '<i class="xm xm-hat"></i><svg class="xm xm-snow" viewBox="0 0 100 100" aria-hidden="true"><path d="M55,2 A49,49 0 0 1 92,21" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M57,6.5 A45,45 0 0 1 89,24" fill="none" stroke="#bcd3ea" stroke-width="1.4"/><path d="M63,4 q0,7 3,8 q3,-1 3,-8z M75,8 q0,8 3,9 q3,-1 3,-8z M86,15 q0,6 2.5,7 q2.5,-1 2.5,-7z" fill="#fff"/></svg><i class="xm xm-holly"></i>';
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/jobs.json'), 'utf8')).filter(j => j.open !== false);
const TODAY = new Date().toISOString().slice(0, 10);
const careers = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/careers.json'), 'utf8'));
const guides = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/guides.json'), 'utf8'));
const ICONS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/icons.json'), 'utf8'));
const icon = (n, c) => `<svg class="ico${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.compass}</svg>`;
// the same position catalogue the urgent apply form uses (shared with the Hub)
const EJ_POS = (() => { const m = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8').match(/const EJ_POS = (\{[\s\S]*?\n\});/); return require('vm').runInNewContext('(' + m[1] + ')'); })();
const posOf = c => (EJ_POS[c.name] || '').split('|').filter(Boolean);
const GUIDE = require(path.join(ROOT, 'public/jobguide.js'));
const careerJobs = c => jobs.filter(j => c.jobs.includes(j.id) || j.category === c.slug);
const totalPos = careers.reduce((n, c) => n + posOf(c).length, 0);
const STATEMENT = `${totalPos} kinds of work. ${careers.length} fields. Leave your name and number — that's all it takes to start, and we take it from there.`;

// ---------- helpers ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// photos are placeholders filled on the page from the default Pixabay photos the Hub chose (our own copies, /api/media/…)
const PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const img = (u, w) => !u ? '' : /^fp:/.test(u) ? PX : u;
const fpd = u => /^fp:/.test(u || '') ? ` data-fp="${u}"` : '';
const JOBW = ['waitress', 'waiter', 'bartender', 'barman', 'cashier', 'accountant', 'receptionist', 'supervisor', 'manager', 'driver', 'salesperson', 'sales', 'counter', 'nurse', 'chef', 'cook', 'cleaner', 'teacher', 'mason', 'electrician', 'plumber', 'mechanic', 'tailor', 'hairdresser', 'barber', 'farmer', 'housekeeper', 'nanny', 'guard', 'welder', 'carpenter', 'pharmacist', 'doctor', 'baker', 'storekeeper', 'dishwasher', 'gardener', 'secretary', 'data entry'];
// each regular job gets photo places filled with the default Pixabay photos of its job word, or of its field (our own copies)
{ const seen = {}; jobs.forEach(j => { if (/^\/api\/media\//.test(j.image || '')) return; const t = String(j.title || '').toLowerCase(), w = JOBW.find(x => t.includes(x)), g = w ? 'job:' + w.replace(/ /g, '-') : 'field:' + (j.category || 'other'); seen[g] = (seen[g] || 0) + 1; j.image = `fp:${g}:${seen[g] - 1}`; }); }
const catName = c => site.categories[c] || (careers.find(x => x.slug === c) || {}).name || c;
const waLink = (n, text) => `https://wa.me/${n.raw}?text=${encodeURIComponent(text)}`;
const applyText = j => `Hello Elite Jobs Rwanda, I would like to apply for the ${j.title} position.`;
function write(rel, html) { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
function copyDir(a, b) { fs.mkdirSync(b, { recursive: true }); for (const e of fs.readdirSync(a, { withFileTypes: true })) { const s = path.join(a, e.name), d = path.join(b, e.name); e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } }

// ---------- icons (simple strokes, drawn for this site) ----------
const I = {
  msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v8c0 1.1-.9 2-2 2h-6.5L7 20v-3.5H6c-1.1 0-2-.9-2-2z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 7 7L16 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-8.7C1.3 8.2 3.1 4.8 6.6 4.5c2-.2 3.6 1 5.4 3 1.8-2 3.4-3.2 5.4-3 3.5.3 5.3 3.7 3.8 6.8C19 15.6 12 20 12 20Z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6Z"/></svg>'
};

// ---------- the page shell ----------
function page({ rel, title, desc, body, canonical, ld, image, bodyClass, pageId, noindex }) {
  const url = site.url + (canonical || '/');
  const og = image || site.url + '/img/og.png';
  return `<!doctype html>
<html lang="en"${SEASON_ATTR}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">${noindex ? '\n<meta name="robots" content="noindex">' : ['en', 'rw', 'fr'].map(l => `\n<link rel="alternate" hreflang="${l}" href="${site.url}${l === 'en' ? '' : '/' + l}${canonical || '/'}">`).join('') + `\n<link rel="alternate" hreflang="x-default" href="${url}">`}
<meta name="theme-color" content="#F3F6FC" data-theme-color>${fs.existsSync(path.join(ROOT,"public/video/kigali.mp4"))?'<meta name="ej-video" content="1">':''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icons/favicon-96.png" sizes="96x96" type="image/png">
<link rel="icon" href="/img/logo.svg?v=b2" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="EliteJobs">
<link rel="preload" href="/fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.${VERSION}.css?v=${VERSION}">
<script>try{var t=localStorage.getItem('ej-mode');document.documentElement.dataset.theme=t==='dark'?'dark':'light';if(t==='dark'){var m=document.querySelector('[data-theme-color]');if(m)m.content='#0B1120'}}catch(e){document.documentElement.dataset.theme='light'}(function(){var u=navigator.userAgent,d=document.documentElement,ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1);d.dataset.os=ios?'ios':/Android/.test(u)?'android':/Mac/.test(u)?'mac':/Windows/.test(u)?'win':'other';try{if(/^\\/((rw|fr)\\/)?$/.test(location.pathname)&&!sessionStorage.getItem('ej-intro')&&!navigator.webdriver&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('intro')}catch(e){}})()</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="${bodyClass || ''}"><!--email_off-->${pageId === 'home' ? introMarkup() : ''}
<a class="skip" href="#main" data-i18n="skip">Skip to content</a>
<header class="nav"><div class="nav-in">
  <a class="brand ej" href="/" aria-label="Elite Jobs Rwanda Home">
  <i class="xm-wrap xm-for-brand-mark"><img src="/img/logo-mark.png" alt="Elite Jobs" class="brand-mark">${XM_DECO}</i>
  <div class="brand-text">
    <b><i>Elite</i> <em>Jobs</em></b>
    <small class="ej-r">Rwanda</small>
  </div>
</a><span class="nav-title" aria-hidden="true"></span>
  <nav class="nav-links" aria-label="Main">
    <a href="/#urgent" class="urgent-link" data-urgent-link hidden><i class="live" aria-hidden="true"></i><span data-i18n="nav.urgent">Urgent</span></a>
    <a href="/jobs/" data-i18n="nav.jobs">Jobs</a>
    <a href="/careers/" data-i18n="nav.careers">Careers</a>
    <a href="/guides/" data-i18n="nav.guides">Guides</a>
    <a href="/training/" data-i18n="nav.training">Training</a>
    <a href="/employers/" data-i18n="nav.employers">For employers</a>
    <a href="/contact/" data-i18n="nav.contact">Contact</a>
  </nav>
  <button class="icon-btn" type="button" data-spot aria-label="Search jobs (Ctrl K)">${I.search}</button>
  <a class="icon-btn acct-btn" href="/account/" aria-label="My account" data-acct-btn>${I.user}</a>
  <button class="lang" type="button" data-lang-btn>EN<span class="sr"> — change language</span></button>
  <button class="icon-btn" type="button" data-theme-btn aria-label="Switch light or dark">${I.moon}</button>
  <div class="ab-sw" data-ab-sw data-on="${pageId === 'abroad' ? 'ab' : 'rw'}" role="group" aria-label="Jobs in Rwanda or abroad"><i class="ab-th" aria-hidden="true"></i><a class="ab-o" href="/" data-sw="rw" draggable="false" aria-label="Jobs in Rwanda" title="In Rwanda"><span class="ab-rw" aria-hidden="true"><img src="/flags/rw.svg" alt="" width="22" height="22"></span><span class="ab-t" data-i18n="ab.rw">In Rwanda</span></a><a class="ab-o" href="/abroad/" data-sw="ab" draggable="false" aria-label="Jobs abroad" title="Abroad"><span class="ab-globe" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17"/><ellipse class="m" cx="12" cy="12" rx="4.2" ry="9"/><ellipse class="m m2" cx="12" cy="12" rx="4.2" ry="9"/></svg></span><span class="ab-t" data-i18n="ab.nav">Abroad</span></a></div>
  <button class="icon-btn menu-btn" type="button" data-menu aria-label="Menu" aria-expanded="false">${I.menu}</button>
</div></header>
<div class="drawer" id="drawer"><div class="drawer-bg" data-close></div><div class="drawer-in" role="dialog" aria-label="Menu">
  <a href="/" data-i18n="nav.home">Home</a><a href="/account/" data-i18n="nav.acct">My account</a><a href="/#urgent" data-urgent-link hidden><span data-i18n="nav.urgent">Urgent</span>&nbsp;<i class="live" aria-hidden="true"></i></a><a href="/jobs/" data-i18n="nav.jobs">Jobs</a><a href="/careers/" data-i18n="nav.careers">Careers</a><a href="/guides/" data-i18n="nav.guides">Guides</a><a href="/training/" data-i18n="nav.training">Training</a><a href="/employers/" data-i18n="nav.employers">For employers</a><a href="/contact/" data-i18n="nav.contact">Contact</a><a href="/abroad/" class="menu-abroad"><img src="/img/globe.svg" alt="" width="22" height="22"><span data-i18n="ab.nav">Abroad</span></a><a href="/saved/"><span data-i18n="nav.saved">Saved</span><span class="count" data-saved-count></span></a>
  <button type="button" class="btn btn-p install drawer-install" data-install><span data-i18n="install">Install the app</span></button><div class="row2"><button class="btn btn-g" type="button" data-theme-btn>${I.moon}<span data-i18n="theme">Light or dark</span></button><button class="btn btn-g" type="button" data-lang-btn aria-label="Change language">EN</button></div><div class="hx-row" data-hx-row hidden><span data-hx-l>Vibration</span><button type="button" class="hx-tg" role="switch" aria-checked="true" data-hx-tg aria-label="Vibration"></button></div>
</div></div>
<main id="main" data-page="${pageId}">
${body}
</main>
<nav class="tabbar" aria-label="Sections">
  <a href="/" data-tab="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 10.5 12 3.8l8.5 6.7V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z"/></svg><span data-i18n="nav.home">Home</span></a>
  <a href="/jobs/" data-tab="jobs"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/></svg><span data-i18n="nav.jobs">Jobs</span></a>
  <a href="/#urgent" data-tab="urgent" class="tb-urgent"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2.8 5 13.2h6l-1 8 8.5-10.4h-6z"/></svg><span data-i18n="nav.urgent">Urgent</span><i class="live" data-urgent-link hidden aria-hidden="true"></i></a>
  <a href="/careers/" data-tab="careers"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg><span data-i18n="nav.careers">Careers</span></a>
  <a href="/saved/" data-tab="saved"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.3C19.5 15.4 12 20 12 20z"/></svg><span data-i18n="nav.saved">Saved</span></a>
</nav>
<footer class="ft"><div class="wrap ft-in">
  <div class="ft-brand">
    <a class="brand ej" href="/" aria-label="Elite Jobs Rwanda Home">
  <img src="/img/logo-mark.png" alt="Elite Jobs" class="brand-mark">
  <div class="brand-text">
    <b><i>Elite</i> <em>Jobs</em></b>
    <small class="ej-r">Rwanda</small>
  </div>
</a>
    <p class="ft-line">${icon('pin')}<span>${esc(site.address)}</span></p>
    <p class="ft-line">${icon('clock')}<span><span data-i18n="ft.days">${esc(site.hours.days)}</span>${esc(site.hours.time)}</span></p>
  </div>
  <div class="ft-col"><h2 class="ft-h" data-i18n="ft.reach">Reach us</h2>
    <a class="ft-line" href="mailto:${site.email}">${I.mail}<span><b class="cn-break">${site.email}</b><small data-i18n="ft.general">Questions and employers</small></span></a>
    <a class="ft-line" href="mailto:${site.hr_email}">${icon('inbox')}<span><b class="cn-break">${site.hr_email}</b><small data-i18n="ft.hr">CVs and job seekers</small></span></a>
    <a class="ft-line" href="tel:${site.phones[0].raw}">${I.phone}<span><b>${site.phones[0].display}</b><small data-i18n="c.call">Call</small></span></a>
  </div>
  <nav class="ft-col" aria-label="Footer"><h2 class="ft-h" data-i18n="ft.site">Explore</h2>
    <a href="/jobs/" data-i18n="nav.jobs">Jobs</a><a href="/careers/" data-i18n="nav.careers">Careers</a><a href="/guides/" data-i18n="nav.guides">Guides</a><a href="/training/" data-i18n="nav.training">Training</a><a href="/employers/" data-i18n="nav.employers">For employers</a><a href="/abroad/" data-i18n="ab.nav2">Jobs abroad</a><a href="/contact/" data-i18n="nav.contact">Contact</a><a href="/saved/" data-i18n="nav.saved">Saved</a><a href="/status/" data-i18n="nav.status">My application</a><a href="/privacy/" data-i18n="nav.privacy">Privacy</a><a href="/terms/" data-i18n="nav.terms">Terms</a>
  </nav>
  <div class="ft-col"><h2 class="ft-h" data-i18n="ft.follow">Follow us</h2>
    <div class="ft-soc"><a class="icon-btn" href="${site.social.instagram}" rel="noopener" target="_blank" aria-label="Instagram">${I.ig}</a><a class="icon-btn" href="${site.social.tiktok}" rel="noopener" target="_blank" aria-label="TikTok">${I.tt}</a>${site.social.channel.url ? `<a class="icon-btn" href="${site.social.channel.url}" rel="noopener" target="_blank" aria-label="WhatsApp channel: ${esc(site.social.channel.name)}">${icon('channel')}</a>` : ''}</div>
    ${site.social.channel.url ? `<a class="ft-line" href="${site.social.channel.url}" rel="noopener" target="_blank">${icon('channel')}<span><b>${esc(site.social.channel.name)}</b><small data-i18n="ft.channel">WhatsApp channel</small></span></a>` : ''}
    <button type="button" class="btn btn-g btn-s install" data-install data-i18n="install">Install the app</button>
  </div>
  <p class="ft-copy">© ${new Date().getFullYear()} ${esc(site.name)} · ${esc(site.address)}</p>
</div></footer>
<div class="sheet" id="sheet" aria-hidden="true"><div class="sheet-bg" data-close></div><div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><h2 id="sheet-t"></h2><div id="sheet-list"></div><button class="btn btn-g close" type="button" data-close data-i18n="close">Close</button></div></div>
<div class="ua" id="ua" aria-hidden="true"><div class="ua-bg" data-ua-close></div>
<form class="ua-in" role="dialog" aria-modal="true" aria-labelledby="ua-t" novalidate data-ua-form>
  <header class="ua-head"><img data-ua-img alt="" width="96" height="120"><span class="ua-mini" data-ua-mini hidden></span><div><p class="muted" data-ua-left></p><h2 id="ua-t" data-ua-title></h2></div><button class="icon-btn ua-x" type="button" data-ua-close aria-label="Close">✕</button></header>
  <ol class="ua-steps" aria-label="Steps"><li data-ua-step="0" aria-current="step"><span>1</span><b data-i18n="u.s1">You</b></li><li data-ua-step="1"><span>2</span><b data-i18n="u.s2">Experience</b></li><li data-ua-step="2"><span>3</span><b data-i18n="u.s3">Photos</b></li></ol>
  <div class="ua-body">
    <fieldset class="ua-ch" data-ch="0"><legend data-i18n="u.c1">About you</legend>
      <div class="f ua-pos" data-ua-posbox><span>Position you are applying for * <em data-ua-pos-pick></em></span>
        <input type="search" data-ua-pos-q placeholder="Search a position, for example waiter" autocomplete="off" aria-label="Search positions">
        <div class="ua-pos-list" data-ua-pos-list role="radiogroup" aria-label="Position — choose one"></div><p class="muted" data-ua-pos-none hidden>Nothing like that in the list — type it below.</p>
        <label class="ua-pos-o"><span>Not in the list? Type your position</span><input data-ua-pos-other maxlength="60" placeholder="For example: tailor"></label></div>
      <label class="f"><span>Full name *</span><input name="name" autocomplete="name" required maxlength="60"></label>
      <div class="f2"><label class="f"><span>Phone *</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0788 123 456" required></label>
      <label class="f"><span>WhatsApp, if different</span><input name="whatsapp" type="tel" inputmode="tel" placeholder="0788 123 456"></label></div>
      <div class="f"><span>Gender * <em class="ua-for" data-ua-for hidden></em></span><div class="langs ua-g" role="radiogroup" aria-label="Gender"><label><input type="radio" name="gender" value="f"><span>Female</span></label><label><input type="radio" name="gender" value="m"><span>Male</span></label></div></div>
      <label class="f"><span>Email, if you have one</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="name@gmail.com"></label>
      <div class="f2"><label class="f"><span>National ID number</span><input name="idno" inputmode="numeric" maxlength="20"></label>
      <label class="f"><span>Year you were born</span><input name="born" inputmode="numeric" maxlength="4" placeholder="1998"></label></div>
      <label class="f"><span>Where you live (district, sector) *</span><input name="lives" placeholder="Kicukiro, Gikondo" required maxlength="80"></label>
      <label class="chk member"><input type="checkbox" name="member" value="yes"><span class="box" aria-hidden="true"></span><span>I am already a member of Elite Jobs Rwanda</span></label>
      <label class="f" data-ua-memno hidden><span>Member number, if you know it</span><input name="memberNo" maxlength="30" autocomplete="off"></label>
    </fieldset>
    <fieldset class="ua-ch" data-ch="1" hidden><legend data-i18n="u.c2">Your experience</legend>
      <label class="f"><span>Experience in this kind of work *</span><select name="experience" required><option value="">Choose</option><option>None yet</option><option>Less than 1 year</option><option>1–2 years</option><option>3–5 years</option><option>More than 5 years</option></select></label>
      <label class="f"><span>Last place you worked</span><input name="lastJob" maxlength="80" placeholder="Business name"></label>
      <div class="f2"><label class="f"><span>Education</span><select name="education"><option value="">Choose</option><option>Primary</option><option>Secondary</option><option>TVET or diploma</option><option>Bachelor’s degree</option><option>Other</option></select></label>
      <label class="f"><span>When can you start? *</span><select name="start" required><option value="">Choose</option><option>Today</option><option>Tomorrow</option><option>This week</option><option>Next week</option></select></label></div>
      <div class="f"><span>Languages you speak</span><div class="langs" data-langs>${['Kinyarwanda', 'English', 'French', 'Swahili'].map(l => `<label><input type="checkbox" value="${l}"><span>${l}</span></label>`).join('')}</div></div>
      <label class="f"><span>A few words about you</span><textarea name="about" rows="3" maxlength="600" placeholder="What you’re good at, the shifts you can work…"></textarea></label>
    </fieldset>
    <fieldset class="ua-ch" data-ch="2" hidden><legend data-i18n="u.c3">Photos and documents</legend>
      <p class="muted" style="margin:0 0 14px" data-i18n="u.c3p">Clear photos taken with your phone are fine.</p>
      <div class="shots">${['A clear photo of you', 'Your national ID (front)', 'Your national ID (back)'].map((t, n) => `<label class="shot" data-shot="${n}"><input type="file" accept="image/*" data-file="${n}"><span class="shot-img"></span><span class="shot-t">${t}</span><span class="shot-add" aria-hidden="true">+</span></label>`).join('')}</div>
      <div class="ua-docs">${[['cv', 'Your CV'], ['dip', 'Diploma or certificate']].map(([k, t]) => `<label class="ua-doc" data-ua-doc="${k}"><input type="file" accept="application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp" data-ua-docin="${k}"><span class="ua-doc-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h4"/><path class="li-ln" style="--d:.04s" pathLength="1" d="M9 12.5h6"/><path class="li-ln" style="--d:.2s" pathLength="1" d="M9 15.5h4"/><g class="li-ok"><circle cx="18" cy="18.6" r="4.8"/><path pathLength="1" d="M15.9 18.7l1.5 1.5 2.7-2.9"/></g></svg></span><span class="ua-doc-t"><b>${t}<i data-ua-req></i></b><small data-ua-docname>PDF, Word or a photo — up to 2 MB</small></span></label>`).join('')}</div>
      <label class="chk consent"><input type="checkbox" name="consent" value="yes"><span class="box" aria-hidden="true"></span><span>I agree that Elite Jobs Rwanda uses these details and photos only to place me in this job. <a href="/privacy/" target="_blank">Privacy</a></span></label>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    </fieldset>
    <div class="ua-done" data-ua-done hidden><div class="ua-tick li-sent" aria-hidden="true"><svg viewBox="0 0 48 48"><g class="li-bub"><path class="li-s" pathLength="1" d="M12 12h20a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6H21l-7 6v-6h-2a6 6 0 0 1-6-6v-9a6 6 0 0 1 6-6z"/><circle class="li-dot" style="--d:.42s" cx="16" cy="22.5" r="1.9"/><circle class="li-dot" style="--d:.5s" cx="22" cy="22.5" r="1.9"/><circle class="li-dot" style="--d:.58s" cx="28" cy="22.5" r="1.9"/></g><g class="li-pill"><rect x="29" y="2" width="17" height="11" rx="5.5"/><path pathLength="1" d="M33.5 7.6l2.4 2.3 4.6-4.6"/></g></svg></div><h2 data-i18n="u.ok">Application sent</h2><p data-ua-ref></p><p class="muted" data-i18n="u.okp">Our team will call you soon. Keep your phone near you.</p><button class="btn btn-p" type="button" data-ua-close data-i18n="close">Close</button></div>
  </div>
  <p class="ua-err" role="alert" data-ua-err></p>
  <footer class="ua-foot" data-ua-foot>
    <button class="btn btn-g" type="button" data-ua-back hidden data-i18n="u.back">Back</button>
    <button class="btn btn-p" type="button" data-ua-next><span data-i18n="u.next">Next</span></button>
    <button class="liquid" type="submit" data-ua-submit hidden><span class="goo" aria-hidden="true"><i></i><i></i><i></i></span><span class="lq-t" data-i18n="u.submit">Submit</span></button>
  </footer>
</form>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg>
</div>
<div class="spot" id="spot" aria-hidden="true"><div class="spot-bg" data-close></div><div class="spot-in" role="dialog" aria-modal="true" aria-label="Search">
  <label class="spot-field">${I.search}<span class="sr">Search jobs and pages</span><input type="search" id="spot-q" placeholder="Search jobs, for example cashier" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="spot-list"></label>
  <ul id="spot-list" role="listbox" aria-label="Results"></ul>
  <p class="spot-hint"><kbd>↑</kbd><kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</p>
</div></div>
<script>window.SITE=${JSON.stringify({ whatsapp: site.whatsapp, phones: site.phones, email: site.email })};window.JOBS=${JSON.stringify(jobs.map(j => ({ id: j.id, t: j.title, c: catName(j.category), s: j.summary, l: j.location, i: /^\/api\/media\//.test(j.image || "") ? j.image : "", g: j.gender || "", k: j.category || "", ...(j.salmax !== undefined ? { sm: j.salmax } : {}) })))};window.CAREERS=${JSON.stringify(careers.map(c => ({ n: c.name, u: c.slug })))};window.GUIDES=${JSON.stringify(guides.map(g => ({ t: g.title, u: g.slug, s: g.sum })))}</script>
<button class="msg-dock" type="button" data-inq="" aria-label="Message us"><i aria-hidden="true"></i>${I.msg}<span data-i18n="cta.msg">Message us</span></button>
<script src="/countries.js?v=${VERSION}" defer></script>
<script src="/app.${VERSION}.js?v=${VERSION}" defer></script>${pageId === 'me' ? `\n<script src="/me.${VERSION}.js?v=${VERSION}" defer></script>` : ''}
<!--/email_off--></body>
</html>`;
}

// ---------- pieces ----------
function jobCard(j, i) {
  return `<article class="job" data-cat="${j.category}" data-text="${esc((j.title + ' ' + j.summary + ' ' + catName(j.category)).toLowerCase())}">
  <div class="ph" data-letter="${esc(j.title[0])}" style="view-transition-name:jp-${j.id}"><img src="${img(j.image, 640)}"${fpd(j.image)} alt="" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async" width="640" height="400" onerror="this.parentNode.classList.add('noimg');this.remove()"></div>
  <button class="save" type="button" data-save="${j.id}" aria-pressed="false" aria-label="Save ${esc(j.title)}">${I.heart}</button>
  <div class="body">
    <div class="cat">${esc(catName(j.category))}</div>
    <h3><a href="/jobs/${j.id}/">${esc(j.title)}</a></h3>${j.gender ? `<span class="job-g">${j.gender === 'f' ? 'Women only' : 'Men only'} · employer’s requirement</span>` : ''}
    <p>${esc(j.summary)}</p>
    <div class="row"><span>${esc(j.location)}</span><button class="btn btn-p btn-s go" type="button" data-inq="${esc(j.title)}">${I.msg}<span data-i18n="apply">Apply</span></button></div>
  </div>
</article>`;
}
function jobsTools() {
  const cats = Object.entries(site.categories);
  return `<div class="tools">
  <div class="seg" role="group" aria-label="Filter by area">
    <button type="button" aria-pressed="true" data-filter="all" data-i18n="all">All</button>
    ${cats.filter(([k]) => jobs.some(j => j.category === k)).map(([k, v]) => `<button type="button" aria-pressed="false" data-filter="${k}">${esc(v)}</button>`).join('')}
  </div>
  <label class="search">${I.search}<span class="sr">Search jobs</span><input type="search" data-search placeholder="Search, for example driver" autocomplete="off"></label>
</div>`;
}

const orgLd = {
  '@context': 'https://schema.org', '@type': 'EmploymentAgency', name: site.name, alternateName: ['EliteJobs', 'EliteJobsRwanda'],
  url: site.url, logo: site.url + '/icons/icon-512.png', image: site.url + '/img/og.png', email: site.email,
  telephone: site.phones[0].raw, address: { '@type': 'PostalAddress', streetAddress: 'BK Arena', addressLocality: 'Kigali', addressCountry: 'RW' },
  openingHours: site.hours.ld, areaServed: { '@type': 'Country', name: 'Rwanda' }, slogan: site.tagline, knowsLanguage: ['en', 'rw', 'fr'],
  contactPoint: site.phones.map(p => ({ '@type': 'ContactPoint', telephone: p.raw, contactType: 'customer service', areaServed: 'RW', availableLanguage: ['English', 'Kinyarwanda', 'French'] })), sameAs: [site.social.instagram, site.social.tiktok, site.social.channel.url].filter(Boolean)
};

// ---------- pages ----------
// ---------- the film: one 14-second timeline, played live on Home and recorded from /film/ ----------
function film(rec) {
  const total = careers.reduce((a, c) => a + posOf(c).length, 0);
  const hosp = careers.find(c => c.slug === 'hospitality');
  const ring = careers.map((c, i) => `<li style="--g:${(i * 360 / careers.length).toFixed(2)}deg;${tileStyle(c)}"><i>${icon(c.ic)}</i></li>`).join('');
  const row = (ic, t) => `<p class="ejf-row">${icon(ic)}<span>${t}</span></p>`;
  return `<div class="ejf${rec ? ' ejf-rec' : ''}" data-ejf>
  <div class="ejf-bg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i><i class="b4"></i></div>
  <div class="ejf-white" aria-hidden="true"></div>
  <p class="ejf-a1" aria-hidden="true"><span class="ejf-plus">${I.plus}</span><span class="w w1">Ready</span> <span class="w w2">to</span> <span class="w w3">find</span> <span class="w w4">your</span> <span class="w w5">next</span> <span class="w w6">job?</span></p>
  <div class="ejf-bar" aria-hidden="true">${I.search}<span>Search ${total} kinds of work</span></div>
  <ul class="ejf-ring" aria-hidden="true">${ring}</ul>
  <div class="ejf-panel" aria-hidden="true"><p class="ejf-pbar">${I.search}<span>Elite Jobs</span></p>${row('folder', 'Open jobs')}${row('bolt', 'Urgent hiring')}${row('compass', `${careers.length} fields of work`)}${row('note', 'Apply in four chapters')}</div>
  <div class="ejf-a4" aria-hidden="true"><h2>Search any job.<br>Find your field.</h2><div class="ejf-pill"><span class="ejf-ty">${[...'waiter'].map(l => `<b>${l}</b>`).join('')}<i class="ejf-caret"></i></span><span class="ejf-res">${icon(hosp.ic)}${esc(hosp.name)} · ${posOf(hosp).length} kinds of work</span></div></div>
  <div class="ejf-end"><div class="ejf-clouds" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <h2 data-i18n="f.end">Apply in four short chapters.</h2>
    ${rec ? `<p class="ejf-cta ejf-url"><img src="/img/logo-mark.svg" alt="" width="20" height="20">elitejobsrwanda.com</p>`
      : `<form class="ejf-cta ejf-go" action="/jobs/" method="get" role="search"><label class="sr" for="ejf-q">Search any job</label>${I.search}<input id="ejf-q" name="q" type="search" placeholder="Try waiter, driver…" autocomplete="off"><button type="submit" data-i18n="f.go">Search</button></form>`}
  </div>
</div>`;
}
function filmPage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Elite Jobs film</title>
<link rel="stylesheet" href="/site.${VERSION}.css?v=${VERSION}"><style>html,body{margin:0;height:100%;background:#000}body{display:grid;place-items:center}.ejf{width:100vw;height:100vh;border-radius:0;aspect-ratio:auto}</style></head>
<body>${film(true)}<script>const f=document.querySelector('[data-ejf]');if(!/rec/.test(location.search)){f.classList.add('play');f.addEventListener('animationend',()=>{},{once:true})}else f.classList.add('play')</script></body></html>`;
}

// the 4-second opening on the Home page: job icons rush past, the Elite "e" turns into view,
// then it lands in the hero's circle of jobs and the page is yours. Shown once per visit; any tap, key or scroll skips it.
function introMarkup() {
  const n = 12, tiles = careers.slice(0, n).map((c, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return `<i style="--x:${(Math.cos(a) * 31).toFixed(2)}vmin;--y:${(Math.sin(a) * 31).toFixed(2)}vmin;--w:${(.25 + i * .07).toFixed(2)}s">${icon(c.ic)}</i>`;
  }).join('');
  return `<div class="in-box" aria-hidden="true"><div class="in-tiles">${tiles}</div><div class="in-coin"><img src="/img/logo.svg?v=b2" alt="" width="200" height="200"></div><div class="in-load"><b>EliteJobs <span>Rwanda</span></b><span class="in-bar"><i></i></span></div></div>`;
}
// hero pictures live in public/img/hero/ (made by tools/make-hero-images.py): <name>-<width>.avif|webp|jpg. A missing picture falls back to the plain navy hero.
function heroPic(name, widths, w, h, attrs, sizes) {
  const dir = path.join(ROOT, 'public/img/hero'), has = (n, e) => fs.existsSync(path.join(dir, name + '-' + n + '.' + e));
  const fmts = ['avif', 'webp', 'jpg'].filter(e => widths.every(n => has(n, e)));
  if (!fmts.length) return '';
  const set = e => widths.map(n => '/img/hero/' + name + '-' + n + '.' + e + ' ' + n + 'w').join(', '), last = fmts[fmts.length - 1];
  const src = fmts.slice(0, -1).map(e => '<source type="image/' + e + '" srcset="' + set(e) + '" sizes="' + sizes + '">').join('');
  return '<picture>' + src + '<img src="/img/hero/' + name + '-' + widths[widths.length - 1] + '.' + last + '" srcset="' + set(last) + '" sizes="' + sizes + '" alt="" width="' + w + '" height="' + h + '" decoding="async" ' + attrs + '></picture>';
}
function heroMedia(name) {
  const p = heroPic(name, [640, 1200], 1200, 900, name === 'job-seekers' ? 'fetchpriority="high"' : 'loading="lazy"', '(max-width:900px) 92vw, 46vw');
  return p ? '<div class="ej-media">' + p + '</div>' : '<div class="ej-media empty" aria-hidden="true"></div>';
}
function heroBg() { const p = heroPic('bk-arena', [640, 1115], 1115, 627, 'fetchpriority="high"', '100vw'); return p ? '<div class="ej-bgimg" aria-hidden="true">' + p + '</div>' : ''; }
function home() {
  const orbitJobs = jobs.slice(0, 8);
  const chips = orbitJobs.map((j, i) => `<li class="chip" style="--a:${Math.round(i * 360 / orbitJobs.length)}deg;--d:${i % 2 ? '33cqw' : '47cqw'}"><a href="/jobs/${j.id}/"><i></i>${esc(j.title)}</a></li>`).join('');
  const counts = Object.keys(site.categories).filter(k => jobs.some(j => j.category === k)).length;
  const body = `
<section class="hero ej-hero${heroBg() ? ' has-bgimg' : ''}" data-eh data-eh-i="0" aria-label="Elite Jobs Rwanda">
  ${heroBg()}
  <div class="wrap ej-wrap">
    <div class="ej-tabs" role="tablist" aria-label="Who are you?">
      <button class="ej-tab" role="tab" id="eh-t0" type="button" aria-selected="true" aria-controls="eh-p0" data-eh-tab="0" data-i18n="hero.seek">Job seekers</button>
      <button class="ej-tab" role="tab" id="eh-t1" type="button" aria-selected="false" aria-controls="eh-p1" tabindex="-1" data-eh-tab="1" data-i18n="nav.employers">For employers</button>
    </div>
    <div class="ej-stage" data-eh-stage aria-live="off">
      <div class="ej-slide on" role="tabpanel" id="eh-p0" aria-labelledby="eh-t0">
        <div class="ej-copy">
          <h1 class="display" data-i18n="hero.h">Find your next job in Kigali.</h1>
          <p class="lead" data-i18n="hero.p">We place people in hotels, restaurants, offices and transport companies across Kigali. Pick a role, leave your name and number, and we take it from there.</p>
          <div class="cta-row">
            <a class="btn btn-p" href="/jobs/" data-i18n="hero.jobs">See open jobs</a>
            <button class="btn btn-g" type="button" data-inq="">${I.msg}<span data-i18n="cta.msg">Message us</span></button>
          </div>
        </div>
        ${heroMedia('job-seekers')}
      </div>
      <div class="ej-slide rev" role="tabpanel" id="eh-p1" aria-labelledby="eh-t1" inert>
        ${heroMedia('employers')}
        <div class="ej-copy">
          <h2 class="display" data-i18n="emp.h">Need staff? Tell us who you're looking for.</h2>
          <ul class="ej-list">
            <li>${I.check}<span data-i18n="emp.1">Bar, restaurant, hotel, office, sales and driving staff</span></li>
            <li>${I.check}<span data-i18n="emp.2">We find candidates, check them and send you a shortlist</span></li>
            <li>${I.check}<span data-i18n="emp.3">One person or a whole team, in Kigali and across Rwanda</span></li>
          </ul>
          <div class="cta-row">
            <a class="btn btn-p" href="/employers/#b-h" data-i18n="emp.build">Build a staff request</a>
            <button class="btn btn-wa" type="button" data-wa-text="${esc('Hello Elite Jobs Rwanda, our business needs staff. Role(s): ___ . How many: ___ . Start date: ___ .')}">${I.wa}<span data-i18n="emp.wa">Request staff on WhatsApp</span></button>
          </div>
        </div>
      </div>
    </div>
    <div class="ej-ctl"><button class="ej-arr" type="button" data-eh-step="-1"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg><span class="sr" data-i18n="ctl.prev">Previous</span></button><button class="ej-arr ej-pp" type="button" data-eh-play aria-pressed="true"><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5v14l11-7z"/></svg><span class="sr l-pause" data-i18n="ctl.pause">Pause</span><span class="sr l-play" data-i18n="ctl.play">Play</span></button><button class="ej-arr" type="button" data-eh-step="1"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg><span class="sr" data-i18n="ctl.next">Next</span></button></div>
    <ul class="ej-stats" role="list" aria-label="Elite Jobs Rwanda in numbers"><li class="ej-stat"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16v11H4z"/><path d="M9 8V6h6v2M4 13h16"/></svg><div><b data-ej-n="487">487</b><span data-i18n="st.jobs">Jobs posted</span></div></li><li class="ej-stat"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3"/></svg><div><b data-ej-n="19">19</b><span data-i18n="st.cos">Hiring companies</span></div></li><li class="ej-stat"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.500 2.700-6 6-6s6 2.500 6 6"/><circle cx="17" cy="9" r="2.400"/><path d="M16 14.200c3 .2 5 2.200 5 5.200"/></svg><div><b data-ej-n="17102">17,102</b><span data-i18n="st.seekers">Job seekers</span></div></li><li class="ej-stat"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.500"/><path d="m8.200 12.300 2.700 2.700 5-5.300"/></svg><div><b data-ej-n="1200">1,200</b><span data-i18n="st.hired">People hired</span></div></li></ul>
  </div>
</section>

${urgentBlock()}

<!-- the film slot: one moving piece that melts into the page; replace film() to change it -->
<section class="ejf-sec" aria-label="Search any job">${film()}</section>

<section class="st-quick" data-st aria-labelledby="st-h"><div class="wrap">
  <h2 id="st-h" class="sr">Elite Jobs Rwanda in one sentence</h2>
  <p class="st-text" aria-hidden="true" style="--n:${STATEMENT.split(' ').length}">${STATEMENT.split(' ').map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(' ')}</p>
  <p class="sr">${esc(STATEMENT)}</p>
</div></section>

<section class="sec kc-sec" id="jobs" aria-labelledby="jobs-h"><div class="wrap">
  <div class="sec-head"><h2 id="jobs-h" class="h2" data-i18n="jobs.h">Open jobs</h2><p class="muted"><span data-i18n="kc.p">Pick a field. Every card holds the work inside it —</span> ${careers.length} <span data-i18n="kc.f">fields</span>.</p></div>
  <div class="kc-grid">${careers.slice(0, 8).map(fieldCard).join('')}</div>
  <p class="kc-all"><a class="btn btn-p" href="/jobs/"><span data-i18n="kc.all">See all fields</span> (${careers.length})</a></p>
</div></section>

<section class="sec" aria-labelledby="m-h"><div class="wrap">
  <div class="match">
    <div><h2 id="m-h" class="h2" data-i18n="match.h">Not sure which job fits you?</h2><p class="lead" style="margin-top:16px" data-i18n="match.p">Choose what you're best at and we'll show you the roles to look at first.</p></div>
    <div class="picks" role="group" aria-label="What are you best at?">
      <button class="pick" type="button" aria-pressed="false" data-pick="bartender,barman,waiter,waitress,counterlady"><span data-i18n="match.a">Looking after customers</span><small data-i18n="match.as">Hotels, bars, restaurants</small></button>
      <button class="pick" type="button" aria-pressed="false" data-pick="cashier,data-entry,receptionist"><span data-i18n="match.b">Numbers and computers</span><small data-i18n="match.bs">Till, records, front desk</small></button>
      <button class="pick" type="button" aria-pressed="false" data-pick="manager,supervisor"><span data-i18n="match.c">Leading a team</span><small data-i18n="match.cs">Shifts and whole teams</small></button>
      <button class="pick" type="button" aria-pressed="false" data-pick="driver,sales-officer"><span data-i18n="match.d">Being on the move</span><small data-i18n="match.ds">Driving and selling</small></button>
    </div>
    <div class="result" data-result aria-live="polite"></div>
  </div>
</div></section>

${pathsBlock()}

<section class="sec jr-sec" aria-labelledby="jr-h"><div class="wrap">
  <div class="sec-head"><h2 id="jr-h" class="h2" data-i18n="jr.h">From application to placement</h2><p class="muted" data-i18n="jr.p">What happens after you apply, step by step. You can follow every step yourself.</p></div>
  <ol class="jr"><li><i aria-hidden="true">1</i><h3 data-i18n="jr.s1">Apply</h3><p data-i18n="jr.s1p">Online in four short steps, or on WhatsApp. It takes a few minutes.</p></li><li><i aria-hidden="true">2</i><h3 data-i18n="jr.s2">We call you</h3><p data-i18n="jr.s2p">A real person from our team calls to talk about the job. Not a machine.</p></li><li><i aria-hidden="true">3</i><h3 data-i18n="jr.s3">Interview</h3><p data-i18n="jr.s3p">You meet our interview team at our office, BK Arena in Kigali.</p></li><li><i aria-hidden="true">4</i><h3 data-i18n="jr.s4">Result</h3><p data-i18n="jr.s4p">We tell you the result, whether it is yes or not this time.</p></li><li><i aria-hidden="true">5</i><h3 data-i18n="jr.s5">Placed</h3><p data-i18n="jr.s5p">If it is a fit, we introduce you to the employer and you start.</p></li></ol>
  <p class="jr-go"><a class="btn btn-p" href="/status/" data-i18n="jr.st">Where is my application?</a> <a class="btn btn-g" href="/account/" data-i18n="jr.ac">Open my account</a></p>
</div></section>

<section class="sec sk-sec" aria-labelledby="cx-hh"><div class="wrap">
  <div class="sec-head"><h2 id="cx-hh" data-i18n="cx.hh">Explore every career</h2><p class="muted" data-i18n="cx.hp">${totalPos} positions in ${careers.length} fields — see what each one is like and tell us which is yours.</p></div>
  <div class="sk" data-stack>${careers.slice(0, 6).map((c, i) => `<a class="sk-card" href="/careers/${c.slug}/" style="${tileStyle(c)};--k:${i}">
    <div class="sk-l"><span class="sk-ic" aria-hidden="true">${icon(c.ic)}</span><h3>${esc(c.name)}</h3><p>${esc(c.intro.split('. ')[0])}.</p><span class="sk-go">${posOf(c).length} positions →</span></div>
    <div class="sk-r" aria-hidden="true">${fieldPhotos(c).length ? `<div class="sk-ph">${fieldPhotos(c).slice(0, 3).map(u => `<span><img alt="" loading="lazy" decoding="async" src="${PX}" data-fp="${u}"></span>`).join('')}</div>` : ''}<div class="sk-chips">${posOf(c).slice(0, 9).map(p => `<span>${esc(p)}</span>`).join('')}</div></div></a>`).join('')}</div>
  <div class="cta-row" style="margin-top:28px"><a class="btn btn-p" href="/careers/"><span data-i18n="cx.all">Explore all ${careers.length} fields</span></a></div>
</div></section>
<section class="sec nm-sec" aria-label="Elite Jobs in numbers"><div class="wrap nm">
  ${[[jobs.length, 'open jobs right now', '/jobs/'], [totalPos, 'kinds of work we place', '/careers/'], [careers.length, 'career fields', '/careers/'], [guides.length, 'free guides', '/guides/']].map(([n, l, u]) => `<a class="nm-i" href="${u}"><b data-count="${n}">${n}</b><span>${esc(l)}</span></a>`).join('')}
</div></section>
<section class="sec" aria-labelledby="g-hh"><div class="wrap">${guidesStrip('g-hh')}</div></section>

<section class="sec" aria-labelledby="how-h"><div class="wrap">
  <div class="sec-head"><h2 id="how-h" data-i18n="how.h">How applying works</h2></div>
  <div class="steps">
    <div>
      <div class="step on" data-step="0"><span class="n">1</span><div><h3 data-i18n="how.1">Choose a role</h3><p data-i18n="how.1p">Look through the open jobs and pick the one that suits you.</p></div></div>
      <div class="step" data-step="1"><span class="n">2</span><div><h3 data-i18n="how.2">Message us</h3><p data-i18n="how.2p">Tap Apply and leave your name and phone number. You can also call us.</p></div></div>
      <div class="step" data-step="2"><span class="n">3</span><div><h3 data-i18n="how.3">Send your CV and start</h3><p data-i18n="how.3p">We ask for your CV, arrange an interview and connect you with the employer.</p></div></div>
    </div>
    <div class="phone" aria-hidden="true"><div class="screen">
      <div class="top"><img src="/img/logo.svg?v=b2" alt=""><div><b>Elite Jobs Rwanda</b><small>online</small></div></div>
      <div class="msgs">
        <div class="msg me" data-m="0">Hello Elite Jobs Rwanda, I would like to apply for the Waiter position.</div>
        <div class="msg them" data-m="1">Hello! Thanks for reaching out. Please send us your CV here or by email.</div>
        <div class="msg me" data-m="2">Here is my CV <span class="msg-file">${icon('doc')}CV.pdf</span></div>
        <div class="msg them" data-m="2">Received. Can you come for an interview on Tuesday at 10:00?</div>
      </div>
    </div></div>
  </div>
</div></section>

<section class="sec" aria-labelledby="e-h"><div class="wrap">${employersBlock('e-h')}</div></section>
<section class="sec" aria-labelledby="c-h"><div class="wrap">${contactBlock('c-h')}</div></section>`;
  return page({ rel: 'index.html', pageId: 'home', canonical: '/', title: `${site.name} — Jobs in Kigali, Rwanda`, desc: `Open jobs in Kigali: ${jobs.slice(0, 6).map(j => j.title.toLowerCase()).join(', ')} and more. Apply in minutes on WhatsApp, by phone or by email.`, body,
    ld: [orgLd, { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.url }] });
}

// Urgent hiring: filled live from the website back-end (published from the Hub).
// Hidden when nothing is urgent.
function urgentBlock() {
  return `<section class="sec urgent" id="urgent" aria-labelledby="u-h" data-urgent hidden><div class="wrap">
  <div class="sec-head"><div><p class="live-tag"><i class="live" aria-hidden="true"></i><span data-i18n="u.tag">Hiring today</span></p><h2 id="u-h" data-i18n="u.h">Urgent hiring</h2></div><p class="muted" data-i18n="u.p">Employers need people now. Tap a job and apply in 3 short steps.</p></div>
  <div class="stage stage-duo">
    <div class="duo-ph ip" aria-label="All urgent jobs"><i class="ip-btn ip-act" aria-hidden="true"></i><i class="ip-btn ip-vu" aria-hidden="true"></i><i class="ip-btn ip-vd" aria-hidden="true"></i><i class="ip-btn ip-pw" aria-hidden="true"></i>
      <div class="duo-s"><div class="ip-bar"><b data-u-time>9:41</b><span class="ip-ico"><svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg viewBox="0 0 26 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor"/><rect x="2.5" y="2.5" width="16" height="7" rx="2"/><rect x="23.5" y="4" width="2" height="4" rx="1"/></svg></span></div><p class="duo-h ip-title" data-i18n="u.all">All urgent jobs</p><ul data-u-list></ul><i class="ip-home" aria-hidden="true"></i></div>
      <span class="duo-hinge" aria-hidden="true"></span>
      <div class="duo-s duo-2"><div class="ip-island" data-u-island aria-hidden="true"><span class="ip-la-l"></span><span class="ip-la-r"></span></div><div class="ip-bar"><b data-u-time>9:41</b><span class="ip-ico"><svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg viewBox="0 0 26 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor"/><rect x="2.5" y="2.5" width="16" height="7" rx="2"/><rect x="23.5" y="4" width="2" height="4" rx="1"/></svg></span></div><img class="ip-logo" src="/img/logo.svg?v=b2" alt="" width="22" height="22"><p class="ip-date" data-u-date></p><p class="ip-big" data-u-time>9:41</p><div class="ip-widget"><p class="duo-h" data-i18n="u.ends">Ends in</p><p class="duo-clock" data-u-clock>—</p><p class="duo-note" data-i18n="u.note">Urgent jobs close when the employer has enough people.</p></div><i class="ip-home" aria-hidden="true"></i></div>
    </div>
    <div class="fold" aria-label="Urgent job">
      <div class="fold-screen"><i class="mb-cam" aria-hidden="true"></i><div class="mb-status" aria-hidden="true"><span class="mb-app"><img src="/img/logo-mark.svg" alt="" width="12" height="12">Elite Jobs</span><span class="mb-sys"><svg viewBox="0 0 16 12"><path d="M8 11.5 1 4.6a10 10 0 0 1 14 0Z"/></svg><svg viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor"/><rect x="2.5" y="2.5" width="14" height="7" rx="2"/><rect x="23.5" y="4" width="2" height="4" rx="1"/></svg><b data-u-time>9:41</b></span></div>
        <div class="pane-l" role="button" tabindex="0" data-u-open><span class="sr">Apply: </span><img data-u-img alt="" width="1080" height="1350"><div class="u-card" data-u-card hidden></div></div>
        <span class="hinge" aria-hidden="true"></span>
        <div class="pane-r">
          <div class="u-meta"><span data-u-place></span><span class="u-left" data-u-left></span></div>
          <h3 data-u-title></h3>
          <p data-u-text></p>
          <button class="btn btn-p liquid-sm" type="button" data-u-open><span data-i18n="u.apply">Apply now</span></button>
          <div class="u-dots" role="tablist" aria-label="Urgent jobs" data-u-dots></div>
        </div>
      </div>
      <div class="mb-crease" aria-hidden="true"><span class="mb-brand">ELITEJOBS</span></div>
      <div class="fold-base mb-deck" aria-hidden="true"><div class="mb-dock"><i class="mb-ic mb-ej"><img src="/img/logo-mark.svg" alt="" width="22" height="22"></i><i class="mb-ic mb-ic1"></i><i class="mb-ic mb-ic2"></i><i class="mb-ic mb-ic3"></i><i class="mb-ic mb-ic4"></i><i class="mb-ic mb-ic5"></i><i class="mb-ic mb-ic6"></i></div><div class="mb-keys">${"QWERTYUIOP ASDFGHJKL ZXCVBNM".split(" ").map(r => `<div class="mb-row">${[...r].map(k => `<i>${k}</i>`).join("")}</div>`).join("")}<div class="mb-row"><i class="mb-space"></i></div></div><div class="mb-pad"></div></div>
    </div>
  </div>
</div></section>`;
}

// "Where a job can lead": built from each job's "next" roles in jobs.json
function pathsBlock() {
  const byId = Object.fromEntries(jobs.map(j => [j.id, j]));
  const edges = jobs.flatMap(j => (j.next || []).filter(n => byId[n]).map(n => [j.id, n]));
  const inMap = new Set(edges.flat()); if (!inMap.size) return '';
  const lvl = {}; const depth = id => lvl[id] != null ? lvl[id] : (lvl[id] = Math.max(0, ...edges.filter(e => e[1] === id).map(e => depth(e[0]) + 1)));
  [...inMap].forEach(depth);
  const cols = []; [...inMap].forEach(id => (cols[lvl[id]] = cols[lvl[id]] || []).push(id));
  const names = ['Start here', 'Build skills', 'Lead a shift', 'Run the business'], keys = ['path.c0', 'path.c1', 'path.c2', 'path.c3'];
  return `<section class="sec" aria-labelledby="p-h"><div class="wrap">
  <div class="sec-head"><h2 id="p-h" data-i18n="path.h">Where a job can lead</h2><p class="muted" data-i18n="path.p">Common ways people grow from one role to the next. Tap a role to see its path.</p></div>
  <div class="paths" data-paths data-edges='${JSON.stringify(edges)}'><svg class="links" aria-hidden="true"></svg>
    ${cols.map((c, i) => `<div class="pcol"><div class="ptitle" data-i18n="${keys[i] || ''}">${names[i] || ''}</div>${c.map(id => `<button class="node" type="button" data-node="${id}" aria-pressed="false">${esc(byId[id].title)}</button>`).join('')}</div>`).join('')}
  </div>
  <p class="ptrail" data-trail aria-live="polite"></p>
</div></section>`;
}

function employersBlock(hid) {
  const t = 'Hello Elite Jobs Rwanda, our business needs staff. Role(s): ___ . How many: ___ . Start date: ___ .';
  return `<div class="employers">
  <div>
    <h2 id="${hid}" class="h2" data-i18n="emp.h">Need staff? Tell us who you're looking for.</h2>
    <ul>
      <li>${I.check}<span data-i18n="emp.1">Bar, restaurant, hotel, office, sales and driving staff</span></li>
      <li>${I.check}<span data-i18n="emp.2">We find candidates, check them and send you a shortlist</span></li>
      <li>${I.check}<span data-i18n="emp.3">One person or a whole team, in Kigali and across Rwanda</span></li>
    </ul>
    <div class="cta-row">
      <a class="btn btn-p" href="/employers/#b-h" data-i18n="emp.build">Build a staff request</a>
      <button class="btn btn-wa" type="button" data-wa-text="${esc(t)}">${I.wa}<span data-i18n="emp.wa">Request staff on WhatsApp</span></button>
      <a class="btn btn-g" href="mailto:${site.email}?subject=${encodeURIComponent('Staff request')}&body=${encodeURIComponent(t)}">${I.mail}<span data-i18n="emp.mail">Email us</span></a>
    </div>
  </div>
  <div class="ems" data-ems aria-label="Roles we fill">${(() => { const seen = new Set(); return jobs.filter(j => j.image && !seen.has(j.image) && seen.add(j.image)); })().map((j, i) => `<a class="ems-t" href="/jobs/${j.id}/"><img alt="" loading="lazy" decoding="async" src="${img(j.image, 640)}"${fpd(j.image)}><span class="ems-c">${esc(j.title)}</span></a>`).join('')}</div>
</div>`;
}
function contactBlock(hid) {
  const MAP = 'https://www.google.com/maps/search/?api=1&query=BK+Arena+Kigali';
  const CHEV = '<svg class="tg-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const row = (href, ic, cls, title, sub, ext) => `<a class="tg-r" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="tg-ic ${cls}">${ic}</span><span class="tg-t"><b>${title}</b><small>${sub}</small></span>${CHEV}</a>`;
  return `<div class="tg">
  <div class="tg-l">
    <h2 id="${hid}" class="tg-title" data-i18n="c.h">Talk to us</h2>
    <p class="tg-p" data-i18n="c.p2">A real person answers — message, call, email or visit us.</p>
    <p class="tk-open" data-open-now hidden></p>
    <div class="tg-cta"><button class="btn btn-p" type="button" data-inq="">${I.msg}<span data-i18n="tk.cb">Leave your number — we call you</span></button></div>
    <div class="tg-soc"><a class="icon-btn" href="${site.social.instagram}" rel="noopener" target="_blank" aria-label="Instagram">${I.ig}</a><a class="icon-btn" href="${site.social.tiktok}" rel="noopener" target="_blank" aria-label="TikTok">${I.tt}</a>${site.social.channel.url ? `<a class="tk-ch" href="${site.social.channel.url}" rel="noopener" target="_blank">${icon('channel')}<span data-i18n="tk.ch">Follow our WhatsApp channel</span></a>` : ''}</div>
  </div>
  <div class="tg-r-col">
    <section class="tg-g" aria-label="WhatsApp"><h3 class="tg-gh">WhatsApp</h3><div class="tg-b">${site.whatsapp.map(n => row(waLink(n, 'Hello Elite Jobs Rwanda, I am reaching out about job opportunities.'), I.wa, 'tg-wa', n.display, '<span data-i18n="tk.chat">Chat with us</span>', true)).join('')}</div></section>
    <section class="tg-g" aria-label="Call"><h3 class="tg-gh" data-i18n="c.call">Call</h3><div class="tg-b">${site.phones.map(n => row('tel:' + n.raw, I.phone, '', n.display, '<span data-i18n="tk.tap">Tap to call</span>')).join('')}</div></section>
    <section class="tg-g tg-wide" aria-label="Email"><h3 class="tg-gh" data-i18n="c.email2">Email</h3><div class="tg-b">${row(`mailto:${site.hr_email}?subject=${encodeURIComponent('My CV')}`, icon('inbox'), '', `<span class="tk-mail">${site.hr_email}</span>`, '<span data-i18n="ft.hr">CVs and job seekers</span>')}${row('mailto:' + site.email, I.mail, '', `<span class="tk-mail">${site.email}</span>`, '<span data-i18n="ft.general">Questions and employers</span>')}</div></section>
    <section class="tg-g tg-wide" aria-label="Visit us"><h3 class="tg-gh" data-i18n="tk.visit">Visit us</h3><div class="tg-b">${row(MAP, icon('pin'), '', esc(site.address), '<span data-i18n="ft.map">Open in Google Maps</span>', true)}<div class="tg-r tg-static"><span class="tg-ic">${icon('clock')}</span><span class="tg-t"><b><span data-i18n="ft.days">${esc(site.hours.days)}</span> · ${esc(site.hours.time)}</b><small data-i18n="ft.open">Opening hours</small></span></div></div></section>
  </div>
</div>`;
}

// ---------- open jobs: every field as a living card, then one page per field ----------
// three photo places per field, filled on the page with the field's default Pixabay photos
function fieldPhotos(c) { return [0, 1, 2].map(i => `fp:field:${c.slug}:${i}`); }
function fieldExamples(c) { const open = careerJobs(c).map(j => j.title); return [...new Set([...open, ...posOf(c)])].slice(0, 12); }
function fieldCard(c, i, h = 3) {
  const ex = fieldExamples(c), ph = fieldPhotos(c), open = careerJobs(c).length, n = posOf(c).length;
  const data = esc(JSON.stringify({ ex, ph }));
  return `<a class="kc" href="/jobs/field/${c.slug}/" style="${tileStyle(c)};--d:${(i % 6) * 0.35}s" data-kc="${data}" data-kc-q="${esc((c.name + ' ' + posOf(c).join(' ')).toLowerCase())}">
  <div class="kc-bento" aria-hidden="true">
    <span class="kc-t kc-ph"><i class="kc-glyph">${icon(c.ic)}</i>${ph[0] ? `<img alt="" ${i < 2 && h === 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${i >= 4 && h === 2 ? 'data-src' : 'src'}="${PX}" data-fp="${ph[0]}">` : ''}</span>
    <span class="kc-t kc-job"><small>${open ? 'Open now' : 'Kind of work'}</small><b data-kc-a>${esc(ex[0] || c.name)}</b></span>
    <span class="kc-t kc-num"><b data-count="${n}">${n}</b><small>kinds of work</small></span>
    <span class="kc-t kc-ic kc-ph2">${ph[1] ? `<img alt="" loading="lazy" decoding="async" ${i >= 4 && h === 2 ? 'data-src' : 'src'}="${PX}" data-fp="${ph[1]}">` : ''}<i>${icon(c.ic)}</i></span>
    <span class="kc-t kc-list"><span data-kc-b>${esc(ex.slice(1, 4).join('\n'))}</span></span>
  </div>
  <div class="kc-name"><span class="kc-nic" aria-hidden="true">${icon(c.ic)}</span><h${h} class="kc-h">${esc(c.name)}</h${h}><p>${open ? `<b>${open}</b> open now · ` : ''}${n} <span data-i18n="kc.k">kinds of work</span></p></div>
</a>`;
}
function jobsPage() {
  const total = careers.reduce((a, c) => a + posOf(c).length, 0);
  const body = `<section class="jb-hero" aria-labelledby="jb-h"><div class="wrap"><p class="jb-eye" data-i18n="jb.eye">Jobs in Rwanda</p><h1 id="jb-h" data-i18n="jb.h">Open jobs available in Rwanda</h1><p class="jb-lead" data-i18n="jb.p">Vacancies posted by our Kigali team, each with the time left. Not seeing yours? Tell us what you do and we will call when one fits.</p><div class="jb-cta"><a class="btn btn-p" href="#vacancies" data-i18n="jb.see">See every job</a><button class="btn btn-g" type="button" data-inq="" data-i18n="jb.tell">Tell me when one fits</button></div><p class="jb-links"><a href="/abroad/" data-i18n="jb.abroad">Jobs abroad</a> · <a href="/guides/" data-i18n="jb.safe">Is this offer real?</a></p></div></section><section class="sec jb-board" id="vacancies" aria-labelledby="jb-vh"><div class="wrap"><h2 id="jb-vh" class="sr" data-i18n="jb.vh">Open vacancies</h2><div data-jb></div></div></section><section class="sec kc-sec" aria-labelledby="jh"><div class="wrap">
  <div class="sec-head kc-head"><h2 id="jh" class="h2" data-i18n="jb.roles">Roles we recruit for</h2><p class="muted jb-note" data-i18n="jb.rp">These are the kinds of work we recruit for, not open vacancies. Tell us what you do and we will call when one opens.</p><p class="muted"><span data-i18n="kc.p">Pick a field. Every card holds the work inside it —</span> ${careers.length} <span data-i18n="kc.f">fields</span>, ${total} <span data-i18n="kc.k">kinds of work</span>.</p></div>
  <label class="cx-search kc-search">${I.search}<span class="sr">Find a field by any job</span><input type="search" data-kc-find placeholder="Find any job — waiter, driver…" autocomplete="off"></label>
  <div class="kc-grid" data-kc-grid>${careers.map((c, i) => fieldCard(c, i, 2)).join('')}</div>
  <div class="empty" data-kc-none hidden><span data-i18n="jobs.none">No job matches that search. Try another word, or message us and tell us what you're looking for.</span> <button class="btn btn-p btn-s" type="button" data-inq="" style="margin-left:8px">${I.msg}<span data-i18n="cta.msg">Message us</span></button></div>
</div></section>`;
  return page({ pageId: 'jobs', canonical: '/jobs/', title: `Open jobs in Kigali and Rwanda — ${careers.length} fields — ${site.name}`, desc: `${careers.length} fields and ${total} kinds of work: ${careers.slice(0, 6).map(c => c.name).join(', ')} and more. ${jobs.length} open now. Apply in four short chapters.`, body,
    ld: { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: careers.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site.url}/jobs/field/${c.slug}/`, name: c.name })) } });
}
function fieldPage(c, i) {
  const open = careerJobs(c), pos = posOf(c).slice().sort((a, b) => a.localeCompare(b)), ph = fieldPhotos(c);
  const prev = careers[(i - 1 + careers.length) % careers.length], next = careers[(i + 1) % careers.length];
  const body = `<div class="wrap cf-top"><nav class="crumbs" aria-label="Breadcrumb"><a href="/jobs/" data-i18n="jobs.h">Open jobs</a><span aria-hidden="true">/</span><span>${esc(c.name)}</span></nav></div>
<section class="kf-hero" style="${tileStyle(c)}"><div class="wrap kf-in">
  <div><span class="kc-nic kf-ic" aria-hidden="true">${icon(c.ic)}</span><h1 class="kf-title">${esc(c.name)}</h1><p class="kf-intro">${esc(c.intro)}</p>
  <p class="cf-stats">${open.length ? `<span><b>${open.length}</b> open now</span>` : ''}<span><b>${pos.length}</b> <span data-i18n="kc.k">kinds of work</span></span><span><a href="/careers/${c.slug}/"><span data-i18n="kf.ask">What employers ask for</span> →</a></span></p>
  <button class="kf-savef" type="button" data-save="f:${c.slug}" aria-pressed="false">${I.heart}<span class="kf-s0" data-i18n="kf.save">Save this field</span><span class="kf-s1" data-i18n="kf.saved">Saved</span></button></div>
  ${ph.length ? `<div class="kf-photos" aria-hidden="true">${ph.slice(0, 3).map(u => `<img alt="" loading="lazy" src="${PX}" data-fp="${u}">`).join('')}</div>` : ''}
</div></section>
<section class="sec" style="padding-top:28px" aria-labelledby="kf-o"><div class="wrap">
  ${open.length ? `<div class="sec-head"><h2 id="kf-o" class="h3" data-i18n="kf.open">Open now</h2><p class="muted" data-i18n="kf.openp">Apply in four short chapters. We call you back.</p></div><div class="grid">${open.map(jobCard).join('')}</div>` : `<h2 id="kf-o" class="sr">Open now</h2><div class="kf-none"><b>Nothing posted in ${esc(c.name.toLowerCase())} right now.</b><span class="muted">Apply for the kind of work you do below — we call you as soon as an employer asks.</span></div>`}
  <div class="sec-head" style="margin-top:28px"><h2 class="h3">${pos.length} <span data-i18n="kc.k">kinds of work</span></h2><p class="muted" data-i18n="kf.allp">Tap one to apply. We keep your application and call you when it opens.</p></div>
  <label class="cx-search cx-sm">${I.search}<span class="sr">Filter</span><input type="search" data-kf-q placeholder="Filter ${esc(c.name.toLowerCase())}" autocomplete="off"></label>
  <div class="kf-grid" data-kf-list>${pos.map(p => `<div class="kf-cell"><button type="button" class="kf-pos" data-inq="${esc(p)}" data-inq-kind="position" data-kf-p="${esc(p.toLowerCase())}"><span class="kf-pic" aria-hidden="true">${icon(c.ic)}</span><b>${esc(p)}</b><span class="kf-go">${I.msg}<span data-i18n="apply">Apply</span></span></button><button type="button" class="kf-heart" data-save="${esc('p:' + c.slug + '|' + p)}" aria-pressed="false" aria-label="Save ${esc(p)}">${I.heart}</button></div>`).join('')}</div>
  <p class="muted" data-kf-none hidden>Nothing with that name here. <a href="/jobs/">Look in the other fields</a>.</p>
</div></section>
<nav class="wrap cf-nav" aria-label="Other fields"><a href="/jobs/field/${prev.slug}/" style="${tileStyle(prev)}"><small>← <span data-i18n="kf.prev">Previous field</span></small><b>${icon(prev.ic)} ${esc(prev.name)}</b></a><a href="/jobs/field/${next.slug}/" style="${tileStyle(next)}"><small><span data-i18n="kf.next">Next field</span> →</small><b>${icon(next.ic)} ${esc(next.name)}</b></a></nav>`;
  return page({ pageId: 'field', canonical: `/jobs/field/${c.slug}/`, image: `${site.url}/og/field/${c.slug}.jpg`, title: `${c.name} jobs in Kigali and Rwanda — ${site.name}`, desc: `${open.length ? open.length + ' open now. ' : ''}${pos.length} kinds of ${c.name.toLowerCase()} work: ${pos.slice(0, 5).join(', ')} and more. Apply in four short chapters.`, body,
    ld: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Open jobs', item: site.url + '/jobs/' }, { '@type': 'ListItem', position: 2, name: c.name, item: `${site.url}/jobs/field/${c.slug}/` }] } });
}

const fmtDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Kigali' });
// the picture shown when a job is shared (WhatsApp, Facebook, LinkedIn): the job's own photo, else its field's share picture
const OG_FIELD = { hospitality: 'hospitality', corporate: 'office-admin', operations: 'driving-logistics', cleaning: 'cleaning', security: 'security', health: 'health-care', sales: 'sales-marketing' };
const OG_WORD = [[/driv/i, 'driving-logistics'], [/sales|seller/i, 'sales-marketing'], [/clean|janit|housek/i, 'cleaning'], [/guard|secur/i, 'security'], [/nurse|care/i, 'health-care'], [/develop|software|it /i, 'it-technology']];
function jobOg(j) {
  if (j.image && !/^fp:/.test(j.image) && /^https?:/.test(j.image)) return j.image;
  const w = OG_WORD.find(([re]) => re.test(j.title)), slug = w ? w[1] : OG_FIELD[j.category];
  return slug && fs.existsSync(path.join(ROOT, 'public/og/field', slug + '.jpg')) ? `${site.url}/og/field/${slug}.jpg` : `${site.url}/img/og.png`;
}
function jobPage(j) {
  const posted = j.posted, until = j.validThrough;
  const others = jobs.filter(o => o.id !== j.id && o.category === j.category).slice(0, 3);
  // the full job: same guide the website's job view uses, built into the page so Google can read it too
  const gField = (careers.find(c => (c.jobs || []).includes(j.id)) || {}).name || 'Other';
  const G = GUIDE.build(j.title, gField);
  const gList = a => `<ul class="reqs">${a.map(r => `<li>${I.check}<span>${esc(r)}</span></li>`).join('')}</ul>`;
  const guideHtml = `<h2>Responsibilities</h2>${gList(G.responsibilities)}
    <h2>Requirements</h2><div class="jg-two"><div><h3 class="jg-h">Must have</h3>${gList(G.mustHave)}</div><div><h3 class="jg-h">Nice to have</h3>${gList(G.niceToHave)}</div></div>
    <h3 class="jg-h">Qualifications</h3><p>${esc(G.qualifications)}</p>
    <h3 class="jg-h">Skills</h3><div class="jv-tags">${G.skills.map(x => `<span>${esc(x)}</span>`).join('')}</div>
    <h2>Working conditions</h2>${gList(G.conditions)}
    <h2>Interview prep</h2><p class="muted" style="margin-bottom:12px">Questions employers often ask for this job — tap one for a tip.</p>
    <div class="jv-qs">${G.interview.map(x => `<details class="jv-q"><summary><span>${esc(x.q)}</span><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></i></summary><p>${esc(x.a)}</p></details>`).join('')}</div>
    ${gList(G.tips)}<h3 class="jg-h">What to wear</h3><p>${esc(G.wear)}</p>
    <h2>How to apply</h2><ol class="jv-time steps">${['Read this page so you know the job well', 'Press Apply now and fill in the form — it takes a few minutes', 'We call you to talk about the job', 'Come for your interview at our office, BK Arena', 'If it is a fit, we introduce you to the employer'].map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol>
    <h3 class="jg-h">What we will ask when we call you</h3>${gList(G.callAsks)}`;
  const ld = !(posted && until >= new Date().toISOString().slice(0, 10)) ? null : {
    '@context': 'https://schema.org', '@type': 'JobPosting', title: j.title,
    description: `<p>${esc(j.description)}</p><ul>${j.requirements.map(r => `<li>${esc(r)}</li>`).join('')}</ul><h3>Responsibilities</h3><ul>${G.responsibilities.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`,
    responsibilities: G.responsibilities.join('; '), skills: G.skills.join(', '), qualifications: G.qualifications,
    datePosted: posted, validThrough: until + 'T23:59:59+02:00', industry: catName(j.category),
    hiringOrganization: { '@type': 'Organization', name: site.name, sameAs: site.url, logo: site.url + '/icons/icon-512.png' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.location || 'Kigali', ...((j.location || 'Kigali') === 'Kigali' ? { addressRegion: 'Kigali City' } : {}), addressCountry: 'RW' } },
    identifier: { '@type': 'PropertyValue', name: site.name, value: j.id }
  };
  if (j.employmentType) ld.employmentType = j.employmentType;
  if (ld) ld.directApply = true;
  const body = `<div class="wrap jhero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/jobs/" data-i18n="nav.jobs">Jobs</a><span aria-hidden="true">/</span><span>${esc(j.title)}</span></nav>
  <div class="jcover"><div class="ph" data-letter="${esc(j.title[0])}" style="position:absolute;inset:0;view-transition-name:jp-${j.id}"><img src="${img(j.image, 1600)}"${fpd(j.image)} sizes="(max-width: 1240px) 100vw, 1180px" alt="" decoding="async" fetchpriority="high" width="1600" height="686" onerror="this.parentNode.classList.add('noimg');this.remove()" style="width:100%;height:100%;object-fit:cover"></div>
    <div class="t"><div class="cat">${esc(catName(j.category))} in ${esc(j.location)}</div><h1>${esc(j.title)}</h1></div></div>
</div>
<div class="wrap jbody">
  <div>
    <h2 data-i18n="job.what">The job</h2><p class="lead">${esc(j.description)}</p>
    <h2 data-i18n="job.need">What you need</h2>
    <ul class="reqs">${j.requirements.map(r => `<li>${I.check}<span>${esc(r)}</span></li>`).join('')}</ul>
    ${j.day ? `<h2 data-i18n="job.day">A typical day</h2><ol class="day">${j.day.map(d => `<li><span>${esc(d)}</span></li>`).join('')}</ol>` : ''}
    ${guideHtml}
    ${j.bring ? `<h2 data-i18n="job.bring">Before you apply</h2><p class="muted" style="margin-bottom:14px" data-i18n="job.bringp">Have these ready. Tick them off as you go; this list stays on your phone.</p>
    <div class="checklist" data-checklist="${j.id}">${j.bring.map((b, k) => `<label class="chk"><input type="checkbox" data-k="${k}"><span class="box" aria-hidden="true"></span><span>${esc(b)}</span></label>`).join('')}<div class="progress" aria-hidden="true"><i></i></div></div>` : ''}
    ${(j.next || []).filter(n => jobs.some(o => o.id === n)).length ? `<h2 data-i18n="job.next">Where it can lead</h2><div class="cta-row">${j.next.filter(n => jobs.some(o => o.id === n)).map(n => `<a class="btn btn-g" href="/jobs/${n}/">${esc(jobs.find(o => o.id === n).title)}</a>`).join('')}</div>` : ''}
    ${others.length ? `<h2 data-i18n="job.more">Similar jobs</h2><div class="grid">${others.map(jobCard).join('')}</div>` : ''}
  </div>
  <aside class="apply-card" aria-label="Apply">
    <h2 class="h3" style="margin:0 0 4px" data-i18n="job.apply">Apply for this job</h2>
    ${posted && until ? `<p class="jdates">${icon('clock')}<span><span data-i18n="job.posted">Posted</span> ${fmtDay(posted)} · <span data-i18n="job.until">open until</span> ${fmtDay(until)}</span></p>` : ''}
    ${j.gender ? `<p class="job-g" style="margin-bottom:8px">${j.gender === 'f' ? 'Women only' : 'Men only'} · employer’s requirement</p>` : ''}
    <p class="muted" style="font-size:15px;margin-bottom:6px" data-i18n="job.applyp">Apply in 4 short chapters. We call you back — no WhatsApp needed.</p>
    <button class="btn btn-p" type="button" data-inq="${esc(j.title)}" data-direct>${I.msg}<span data-i18n="cta.msgapply">Apply now</span></button>
    <button class="btn btn-g" type="button" data-call>${I.phone}<span data-i18n="c.call">Call</span></button>
    <a class="btn btn-g" href="mailto:${site.email}?subject=${encodeURIComponent('Application: ' + j.title)}">${I.mail}<span data-i18n="c.cv">Email your CV</span></a>
    <div class="duo"><button class="btn btn-g btn-s" type="button" data-save="${j.id}" aria-pressed="false">${I.heart}<span data-i18n="job.save">Save</span></button><button class="btn btn-g btn-s" type="button" data-share="${esc(j.title)}">${I.share}<span data-i18n="job.share">Share</span></button></div>
  </aside>
</div>
<div class="applybar"><button class="btn btn-p" type="button" data-inq="${esc(j.title)}" data-direct>${I.msg}<span data-i18n="cta.msgapply">Apply now</span></button><button class="btn btn-g" type="button" data-call aria-label="Call">${I.phone}</button></div>`;
  return page({ pageId: 'job', bodyClass: 'has-applybar', canonical: `/jobs/${j.id}/`, title: `${j.title} job in ${j.location} — ${site.name}`, desc: `${j.summary} Apply with your name and number, by phone or by email.`, body, ld, image: jobOg(j) });
}

function builderBlock() {
  const roles = [...new Set(jobs.map(j => j.title))];
  return `<section class="sec" aria-labelledby="b-h"><div class="wrap">
  <div class="sec-head"><h2 id="b-h" data-i18n="b.h">Build your staff request</h2><p class="muted" data-i18n="b.p">Choose the roles and how many people you need. Your message writes itself; send it on WhatsApp or by email.</p></div>
  <div class="builder" data-builder>
    <div>
      <div class="roles">${roles.map(r => `<div class="role-row"><span>${esc(r)}</span><div class="stepper"><button type="button" class="icon-btn" data-step-role="${esc(r)}" data-d="-1" aria-label="One less ${esc(r)}">${I.minus}</button><output data-count="${esc(r)}">0</output><button type="button" class="icon-btn" data-step-role="${esc(r)}" data-d="1" aria-label="One more ${esc(r)}">${I.plus}</button></div></div>`).join('')}</div>
      <div class="fields">
        <label><span data-i18n="b.biz">Business name</span><input name="biz" autocomplete="organization" placeholder="For example, Kigali Lodge"></label>
        <label><span data-i18n="b.where">Where</span><input name="where" placeholder="For example, Kimihurura, Kigali"></label>
        <label><span data-i18n="b.when">Start date</span><input name="when" type="date"></label>
        <label class="wide"><span data-i18n="b.notes">Anything else</span><textarea name="notes" rows="3" placeholder="Shifts, languages, experience…"></textarea></label>
      </div>
    </div>
    <div class="preview">
      <div class="bubble" data-preview aria-live="polite"></div>
      <div class="cta-row"><button class="btn btn-wa" type="button" data-send="wa" disabled>${I.wa}<span data-i18n="b.wa">Send on WhatsApp</span></button><a class="btn btn-g" data-send="mail" href="#" aria-disabled="true">${I.mail}<span data-i18n="b.mail">Send by email</span></a></div>
      <p class="muted" style="font-size:14px" data-b-hint data-i18n="b.hint">Add at least one person to send your request.</p>
    </div>
  </div>
</div></section>`;
}
function employersPage() {
  const body = `<section class="sec" style="padding-top:92px"><div class="wrap">${employersBlock('eh')}</div></section>
${builderBlock()}
<section class="sec" style="padding-top:0"><div class="wrap"><p class="tk-link"><a href="/employers/toolkit/">Free hiring toolkit: job descriptions and plain hiring words →</a></p>${contactBlock('ch')}</div></section>`;
  return page({ pageId: 'employers', canonical: '/employers/', title: `Hire staff in Kigali — ${site.name}`, desc: 'Need bar, restaurant, hotel, office, sales or driving staff in Kigali? Tell us who you need and we send you checked candidates.', body, ld: orgLd });
}
function trainingPage() {
  // Training & courses: the list comes from the Hub (Admin, IT and the Training coach keep it); people register from their own account
  const step = (n, t, p) => `<li class="tr-step"><b class="tr-sn">${n}</b><h3 data-i18n="tr.s${n}">${t}</h3><p data-i18n="tr.s${n}p">${p}</p></li>`;
  const body = `<section class="tr-page" data-training aria-labelledby="tr-h"><div class="wrap">
  <div class="tr-hero"><p class="tr-eye" data-i18n="tr.eye">Training &amp; courses</p>
    <h1 id="tr-h" data-i18n="tr.h">Learn the skill. Get the job.</h1>
    <p data-i18n="tr.p">Short, practical courses for the work employers ask us for. Register in a minute — a person from our team calls you to confirm your place.</p>
    <div class="tr-cta"><a class="btn tr-b1" href="#tr-list" data-i18n="tr.c1">See the courses</a></div></div>
  <ol class="tr-steps">${step(1, 'Choose a course', 'See what you will learn, when it starts and where.')}${step(2, 'Register', 'From your account, in under a minute.')}${step(3, 'We call you', 'Our team confirms your place and answers your questions.')}${step(4, 'Learn and get hired', 'Finish the course; we put you forward for jobs that need it.')}</ol>
  <div id="tr-list" class="tr-anchor"></div>
  <div class="tr-head"><h2 class="tr-h2" data-i18n="tr.now">Open for registration</h2><div class="tr-chips" data-tr-chips role="group" aria-label="Filter by field"></div></div>
  <div class="tr-grid" data-tr-grid aria-live="polite"><p class="muted" data-i18n="tr.load">Loading courses…</p></div>
  <div class="tr-none" data-tr-none hidden><div><h2 class="tr-h2" data-i18n="tr.soon">New courses are being prepared</h2><p data-i18n="tr.soonp">Tell us what you want to learn. We will call you as soon as a course opens.</p></div>
    <form class="tr-notify" data-tr-notify novalidate><label><span data-i18n="tr.what">What do you want to learn?</span><input name="w" maxlength="40" placeholder="Hospitality, driving, computer skills…" required></label>
    <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
    <label class="tr-ok"><input type="checkbox" name="ok" required> <span data-i18n="tr.ok">Our team may call me about courses.</span></label>
    <p class="tr-err" data-tr-err role="alert"></p><button class="btn btn-p" type="submit" data-i18n="tr.tell">Tell me when a course opens</button></form>
    <div class="tr-sent" data-tr-nsent hidden></div></div>
</div></section>
<div class="tr-sheet" data-tr-sheet hidden><div class="tr-bg" data-tr-close></div><div class="tr-card" role="dialog" aria-modal="true" aria-labelledby="tr-sh" data-tr-in></div></div>`;
  return page({ pageId: 'training', canonical: '/training/', image: `${site.url}/og/training.jpg`, title: `Training & courses — ${site.name}`, desc: 'Short, practical courses from Elite Jobs Rwanda for the work employers ask for. See what you learn, when and where, and register in a minute.', body });
}
function contactPage() {
  // a confident page with a point of view: why we exist, then the one right door for each visitor
  const door = (n, title, p, action) => `<article class="cn-door" data-cn-tilt><i class="cn-spot" aria-hidden="true"></i><span class="cn-door-n" aria-hidden="true">${icon(["compass","hands","chat"][n - 1])}</span><h2 class="cn-dh" data-i18n="cn.d${n}">${title}</h2><p class="muted" data-i18n="cn.d${n}p">${p}</p><div class="cn-door-a">${action}</div></article>`;
  const body = `<section class="cn-hero" data-cn-hero aria-labelledby="cn-h"><i class="cn-glow" aria-hidden="true"></i><div class="wrap">
  <h1 id="cn-h" class="cn-h" data-cn-words data-i18n="cn.h">Every great career starts with one honest conversation.</h1>
  <p class="lead cn-lead cn-rise" data-i18n="cn.p">${esc(site.name)} exists for that conversation. Tell us who you are and what you can do — we will tell you where you belong. Kigali, Monday to Saturday.</p>
</div></section>
<section class="sec cn-doors-s" aria-label="How to reach us"><div class="wrap"><div class="cn-doors">
  ${door(1, "I'm looking for work", 'Apply in four short chapters. A real person from our team calls you back — not a bot, not a form that disappears.', `<button class="btn btn-p" type="button" data-inq="">${I.msg}<span data-i18n="cta.msg">Message us</span></button><a class="btn btn-g" href="/jobs/" data-i18n="hero.jobs">See open jobs</a>`)}
  ${door(2, "I'm hiring", 'Tell us the roles and how many people. We find them, check them and bring you a shortlist you can actually use.', `<a class="btn btn-p" href="/employers/" data-i18n="cn.hire">Request staff</a><a class="btn btn-g" href="tel:${site.phones[0].raw}">${I.phone}<span>${site.phones[0].display}</span></a>`)}
  ${door(3, 'I have a question', 'Partnerships, press, a CV to send, or something we haven’t thought of yet. Write to us — every email is read by a person.', `<a class="btn btn-p cn-mail" href="mailto:${site.email}?subject=${encodeURIComponent('Hello Elite Jobs Rwanda')}">${I.mail}<span data-i18n="c.email">Email us</span></a>`)}
</div></div></section>
<section class="sec cn-lines-s" aria-labelledby="cn-l"><div class="wrap cn-lines">
  <div><h2 id="cn-l" class="h3" data-i18n="cn.l">Direct lines</h2><p class="muted" data-i18n="cn.lp">Monday to Saturday, during working hours. If we miss your call, we call back.</p></div>
  <div class="cn-list">
    ${site.phones.map(n => `<a class="cn-row" href="tel:${n.raw}"><span class="cn-ic">${I.phone}</span><span><b>${n.display}</b><small data-i18n="c.call">Call</small></span></a>`).join('')}
    <a class="cn-row" href="mailto:${site.email}"><span class="cn-ic">${I.mail}</span><span><b class="cn-break">${site.email}</b><small data-i18n="c.email">Email</small></span></a>
    <a class="cn-row" href="mailto:${site.hr_email}"><span class="cn-ic">${icon('inbox')}</span><span><b class="cn-break">${site.hr_email}</b><small data-i18n="ft.hr">CVs and job seekers</small></span></a>
    <a class="cn-row" href="https://www.google.com/maps/search/?api=1&query=BK+Arena+Kigali" target="_blank" rel="noopener"><span class="cn-ic">${icon('pin')}</span><span><b>${esc(site.address)}</b><small data-i18n="ft.map">Open in Maps</small></span></a>
    <div class="cn-row"><span class="cn-ic">${icon('clock')}</span><span><b><span data-i18n="ft.days">${esc(site.hours.days)}</span> · ${esc(site.hours.time)}</b><small data-i18n="ft.open">Opening hours</small></span></div>
    ${site.whatsapp.map(n => `<a class="cn-row" href="${waLink(n, 'Hello Elite Jobs Rwanda, I am contacting you about hiring staff.')}" target="_blank" rel="noopener"><span class="cn-ic cn-wa">${I.wa}</span><span><b>${n.display}</b><small data-i18n="cn.wa">WhatsApp — for employers and partners</small></span></a>`).join('')}
    <div class="cn-row cn-soc"><a class="icon-btn" href="${site.social.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${I.ig}</a><a class="icon-btn" href="${site.social.tiktok}" target="_blank" rel="noopener" aria-label="TikTok">${I.tt}</a><span class="muted">@elitejobsrwanda</span></div>
  </div>
</div></section>
<section class="cn-bel" data-scene data-cn-bel aria-labelledby="cn-b"><div class="cn-bel-stick"><div class="wrap">
  <h2 id="cn-b" class="cn-bel-h" data-i18n="cn.b">What we believe</h2>
  <div class="cn-believe">
    <figure class="cn-slide" data-n="0"><blockquote data-i18n="cn.b1">Talent is everywhere. Access isn’t.</blockquote><figcaption class="muted" data-i18n="cn.b1p">Most people are one introduction away from the work they were made for. We are that introduction.</figcaption></figure>
    <figure class="cn-slide" data-n="1"><blockquote data-i18n="cn.b2">A CV is a summary. A person is a story.</blockquote><figcaption class="muted" data-i18n="cn.b2p">That is why we pick up the phone instead of filtering you out.</figcaption></figure>
    <figure class="cn-slide" data-n="2"><blockquote data-i18n="cn.b3">The right job doesn’t only pay you. It changes who you become.</blockquote><figcaption class="muted" data-i18n="cn.b3p">So we don’t just fill positions. We place people where they grow.</figcaption></figure>
  </div>
  <div class="cn-dots" aria-hidden="true"><i></i><i></i><i></i></div>
</div></div></section>
<section class="cn-endsc" data-scene aria-labelledby="cn-e"><div class="cn-end-stick"><div class="wrap cn-end">
  <p id="cn-e" class="cn-q" data-cn-words data-cn-scrub data-i18n="cn.q">The question isn’t whether you are ready for work. It’s whether the work is ready for you.</p>
  <div class="cta-row"><button class="btn btn-p" type="button" data-inq="">${I.msg}<span data-i18n="cta.msg">Message us</span></button><a class="btn btn-g" href="/careers/" data-i18n="cn.explore">Explore careers</a></div>
  <p class="muted cn-promise" data-i18n="cn.promise">Your number is used to talk to you about work — never sold, never shared without your yes.</p>
</div></div></section>`;
  return page({ pageId: 'contact', canonical: '/contact/', title: `Contact — ${site.name}`, desc: `Every great career starts with one honest conversation. Call ${site.phones[0].display}, email ${site.email}, or leave your number and we call you back.`, body, ld: orgLd });
}
function savedPage() {
  const F = Object.fromEntries(careers.map(c => [c.slug, [c.name, ICONS[c.ic] || ICONS.compass]]));
  const body = `<section class="sec" style="padding-top:92px" aria-labelledby="sh"><div class="wrap">
  <div class="sec-head"><h1 id="sh" class="h2" data-i18n="saved.h">Saved</h1><p class="muted" data-i18n="saved.p">Jobs, fields and kinds of work you saved on this device. Apply when you're ready.</p></div>
  <div class="sv-block" data-sv-fields hidden><h2 class="sv-h" data-i18n="saved.f">Fields</h2><div class="kc-grid sv-kc">${careers.map((c, i) => fieldCard(c, i, 3).replace('<a class="kc"', `<a class="kc" data-sv-f="${c.slug}" hidden`)).join('')}</div></div>
  <div class="sv-block" data-sv-pos hidden><h2 class="sv-h" data-i18n="saved.k">Kinds of work</h2><div class="kf-grid" data-sv-poslist></div></div>
  <div class="sv-block" data-sv-vac hidden><h2 class="sv-h" data-i18n="saved.v">Vacancies</h2><div class="jb-grid" data-sv-vaclist></div></div>
  <div class="sv-block" data-sv-jobs hidden><h2 class="sv-h" data-i18n="saved.j">Jobs</h2><div class="grid" data-saved-grid>${jobs.map(jobCard).join('')}</div></div>
  <div class="empty sv-empty" data-saved-empty><span class="sv-ic" aria-hidden="true">${I.heart}</span><p data-i18n="saved.none">Nothing saved yet. Tap the heart on a job, a field or a kind of work to keep it here.</p><p style="margin-top:16px"><a class="btn btn-p" href="/jobs/" data-i18n="hero.jobs">See open jobs</a></p></div>
</div></section><script type="application/json" id="sv-fields">${JSON.stringify(F).replace(/</g, '\\u003c')}</script>`;
  return page({ pageId: 'saved', canonical: '/saved/', title: `Saved — ${site.name}`, desc: 'Jobs, fields and kinds of work you saved on this device.', body, noindex: true });
}
function abroadPage() {
  // the Abroad page: the jobs the office posts in the Hub with a country other than Rwanda. Lists, clocks and the checklist are filled live by app.js.
  const step = (h, p, k) => `<li><b data-i18n="ab.s${k}">${h}</b><span data-i18n="ab.s${k}p">${p}</span></li>`;
  const body = `<section class="ab-page" data-abroad aria-labelledby="ab-h"><div class="wrap">
  <div class="ab-hero"><svg class="ab-map" data-ab-map viewBox="0 0 600 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <h1 id="ab-h" data-i18n="ab.h">Work abroad.</h1>
    <p data-i18n="ab.p">Jobs outside Rwanda, posted by our team in Kigali. Apply the same simple way — a person from our team calls you back.</p>
    <span class="ab-live" data-ab-live hidden><i aria-hidden="true"></i><span></span></span>
    <div class="ab-cta"><a class="btn ab-b1" href="#ab-jobs" data-i18n="ab.c1">See jobs abroad</a><a class="btn ab-b2" href="#ab-ask" data-i18n="ab.c2">Tell us where you want to work</a></div></div>

  <div id="ab-jobs" class="ab-anchor"></div>
  <div class="ab-head"><div><h2 class="ab-h2" data-i18n="ab.now">Hiring abroad now</h2><p class="ab-sub" data-i18n="ab.nowp">Each job is a ticket: where it is, what it pays and when it closes. Tap one to read all of it before you apply.</p></div></div>
  <div class="ab-chips" data-ab-chips role="toolbar" aria-label="Countries" hidden></div>
  <div class="ab-passes" data-ab-list hidden></div>
  <div class="ab-none" data-ab-empty hidden><b data-i18n="ab.none">No jobs abroad are open right now.</b> <span data-i18n="ab.nonep2">New jobs abroad appear here first. Tell us below where you would like to work, and we call you when a job there opens.</span></div>

  <h2 class="ab-h2" data-i18n="ab.where2">Where you could work</h2><p class="ab-sub" data-i18n="ab.where2p">The time there right now, the money you are paid in and the language at work. Tap a country to see its jobs.</p>
  <div class="ab-dest" data-ab-dest></div>

  <h2 class="ab-h2" data-i18n="ab.how">How it works</h2><p class="ab-sub" data-i18n="ab.howp">The same steps as a job in Kigali — with more to prepare before you fly.</p>
  <ol class="ab-steps">${step('Apply here', 'Choose a job abroad and send the short form, with your photos.', 1)}${step('We call you', 'A person from our team calls you to talk about the job and the country.', 2)}${step('Interview', 'Come for your interview at our office, BK Arena, Kigali.', 3)}${step('Get your papers ready', 'Passport, criminal record certificate, medical check — the list is below.', 4)}${step('Read your contract, then travel', 'Pay, hours, housing and the ticket written down in a language you understand.', 5)}</ol>

  <h2 class="ab-h2" data-i18n="ab.real">A real offer or a fake one?</h2><p class="ab-sub" data-i18n="ab.realp">Most job offers abroad are real. These are the signs that tell them apart.</p>
  <div class="ab-vs"><div class="ab-ok"><h3 data-i18n="ab.okh">A real offer</h3><ul>
    <li data-i18n="ab.ok1">A written contract before you travel, in a language you understand</li><li data-i18n="ab.ok2">The employer’s full name and address, which you can check</li><li data-i18n="ab.ok3">Pay, hours, housing and the ticket written down</li><li data-i18n="ab.ok4">A work visa — not a tourist visa — for a job</li><li data-i18n="ab.ok5">You keep your own passport</li></ul></div>
  <div class="ab-no"><h3 data-i18n="ab.noh">Warning signs</h3><ul>
    <li data-i18n="ab.no1">Someone asks you for money to get you the job</li><li data-i18n="ab.no2">Only promises — no contract</li><li data-i18n="ab.no3">You are told to travel on a tourist visa and “sort out the work there”</li><li data-i18n="ab.no4">Pay that seems too good, and pressure to leave fast</li><li data-i18n="ab.no5">Someone wants to keep your passport</li></ul></div></div>
  <p class="ab-safe" data-ab-warn></p>

  <h2 class="ab-h2" data-i18n="ab.ready">Before you go</h2><p class="ab-sub" data-i18n="ab.readyp2">Tick each one when it is ready. Your ticks stay on this phone.</p>
  <div class="ab-prog" data-ab-prog><span><i></i></span><b></b></div>
  <ol class="ab-ready" data-ab-ready></ol>

  <div id="ab-ask" class="ab-anchor"></div>
  <div class="ab-ask-box"><div><h2 class="ab-h2" data-i18n="ab.askh">Tell us where you want to work</h2><p data-i18n="ab.nonep">New jobs abroad appear here first. Tell us where you would like to work and we will contact you when a job there opens.</p></div>
    <div><form class="ab-ask" data-ab-ask novalidate><label><span data-i18n="ab.where">Where would you like to work?</span><select name="c" data-ab-sel required></select></label>
    <label><span data-i18n="ab.what">The work you do</span><input name="w" maxlength="60" placeholder="Waiter, driver, caregiver…" required></label>
    <label><span data-i18n="ab.name">First and last name</span><input name="n" maxlength="60" autocomplete="name" required></label>
    <label><span data-i18n="ab.phone">Phone number</span><input name="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="0788 123 456" required></label>
    <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
    <p class="ab-err" data-ab-err role="alert"></p>
    <button class="btn btn-p" type="submit"><span data-i18n="ab.send">Send to our team</span></button></form>
    <div class="ab-sent" data-ab-sent hidden></div></div></div>

  <div class="ab-emp"><div><h2 class="ab-h2" data-i18n="ab.emph">Hiring from Rwanda?</h2><p data-i18n="ab.empp">Employers and agencies abroad: tell us the jobs, the country and how many people you need. We find, check and interview candidates in Kigali.</p></div>
    <div class="ab-emp-b"><a class="btn btn-p" href="mailto:${site.email}?subject=${encodeURIComponent('Hiring from Rwanda')}">${I.mail}<span data-i18n="ab.empm">Email us</span></a><a class="btn btn-g" href="tel:${site.phones[0].raw}">${site.phones[0].display}</a></div></div>
</div></section>`;
  return page({ pageId: 'abroad', canonical: '/abroad/', title: `Jobs abroad — ${site.name}`, desc: 'Jobs outside Rwanda posted by Elite Jobs Rwanda: the country, the city, the pay in local money and how to apply — plus how to tell a real offer from a fake one, and what to have ready before you travel.', body });
}
// My Elite: the signed-in world. me.js paints it; this is the first frame (a calm skeleton, never blank)
function mePage() {
  const body = `<section class="me" data-me-root aria-label="My Elite"><div class="me-skel" aria-hidden="true"><i></i><i></i><i></i></div><noscript><p>Turn on JavaScript to use My Elite.</p></noscript></section>`;
  return page({ pageId: 'me', canonical: '/me/', title: `My Elite — ${site.name}`, desc: 'Your private space at Elite Jobs Rwanda: jobs that fit you, your applications, alerts and profile.', body, bodyClass: 'me-page', noindex: true });
}
function accountPage() {
  const body = `<section class="sec ac-page" aria-label="My account"><div class="wrap ac-wrap" data-acct><noscript><p>Turn on JavaScript to use your account.</p></noscript><div class="ac-load" aria-hidden="true"></div></div></section>`;
  return page({ pageId: 'account', canonical: '/account/', title: `My account — ${site.name}`, desc: 'Your Elite Jobs Rwanda account: your applications and their steps, your plan, your profile and CV.', body });
}
function statusPage() {
  const body = `<section class="sec st-page" aria-labelledby="sth"><div class="wrap st-wrap">
  <h1 id="sth" class="h2" data-i18n="st.h">Where is my application?</h1>
  <p class="muted st-lead" data-i18n="st.p">Type the phone number you applied with. To keep your applications private, add the last 4 digits of your national ID — or your year of birth if you didn't give an ID.</p>
  <form class="st-form" data-st-form novalidate>
    <label><span data-i18n="st.phone">Phone number</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0788 123 456" required></label>
    <label><span data-i18n="st.code">Last 4 ID digits or year of birth</span><input name="code" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="1234" required></label>
    <button class="btn btn-p" data-i18n="st.go">Check</button>
    <p class="st-err" data-st-err role="alert"></p>
  </form>
  <div class="st-res" data-st-res aria-live="polite"></div>
  <p class="muted st-note" data-i18n="st.note">Steps are updated by our team in Kigali, usually within a few minutes. Applications from the last 5 months are shown.</p>
</div></section>`;
  return page({ pageId: 'status', canonical: '/status/', title: `Where is my application? — ${site.name}`, desc: 'Check how far your Elite Jobs Rwanda application has gone: received, call, interview, result, placed.', body });
}
function shortlistPage() {
  const body = `<div class="wrap"><section class="sl" data-shortlist>
<p class="eyebrow">Private shortlist</p><h1 data-sl-title>Your shortlist</h1>
<p class="lead" data-sl-sub>Opening…</p>
<div class="sl-list" data-sl-list></div>
<p class="sl-note">Names and interview marks only. Contact details are shared by Elite Jobs Rwanda once you choose who to interview. This link is private: don't forward it.</p>
</section></div>`;
  return page({ pageId: 'shortlist', canonical: '/s/', title: `Shortlist — ${site.name}`, desc: 'A private shortlist from Elite Jobs Rwanda.', body, noindex: true });
}
const JD = [
  ['Housekeeper', 'Keep the home clean and tidy: rooms, kitchen, laundry and ironing. Some cooking on request.', ['Honest and discreet', 'Experience in a home or hotel', 'Can follow a weekly routine']],
  ['Driver', 'Drive the employer and family safely, keep the car clean and logged, plan routes and run errands.', ['Valid driving licence for the vehicle', 'Clean driving record', 'Knows Kigali’s roads']],
  ['Waiter / waitress', 'Welcome guests, take orders, serve food and drinks, and keep tables and the bill accurate.', ['Friendly and quick', 'English and Kinyarwanda', 'Restaurant or hotel experience a plus']],
  ['Security guard', 'Protect the premises and people, control who enters, patrol and write the daily log.', ['Calm and alert', 'Training or past security work', 'Can work night shifts']],
  ['Receptionist', 'Welcome visitors, answer calls and messages, keep the diary and the front desk in order.', ['Clear spoken English', 'Basic computer use', 'Well organised']],
  ['Cashier', 'Take payments in cash and mobile money, give receipts, and balance the till at the end of the day.', ['Good with numbers', 'Trustworthy', 'Past cashier work a plus']],
  ['Cook', 'Prepare meals to the menu and hygiene rules, manage stock and keep the kitchen clean.', ['Knows Rwandan and international dishes', 'Food hygiene habits', 'Works fast under pressure']],
];
const GLOSS = [
  ['Job description', 'A short text that says what the person will do, where, the hours and the pay. The clearer it is, the better the people who apply.'],
  ['Shortlist', 'The few people, out of everyone who applied, who fit best and are invited to an interview.'],
  ['Probation', 'A first period of work during which employer and worker check the job suits them. Its length is set in the contract within the limits of Rwanda’s labour law.'],
  ['Employment contract', 'The written agreement between employer and worker: job, pay, hours, leave and how either side can end it.'],
  ['Notice period', 'The time one side must give the other before ending the contract, as written in the contract and the law.'],
  ['RSSB', 'Rwanda Social Security Board. Employers register their workers and pay social security contributions. Check current rates with RSSB.'],
  ['Replacement guarantee', 'A promise from the agency to find a new person, at no extra fee, if the person placed leaves within an agreed time.'],
  ['Reference check', 'A call to a past employer to confirm what the person told us about their work.'],
];
function toolkitPage() {
  const body = `<div class="wrap"><article class="prose tk">
<h1>Free hiring toolkit</h1>
<p class="lead">Ready job descriptions for the roles we fill most in Rwanda, and plain answers to hiring words. Free to copy and use.</p>
<h2>Job descriptions</h2>
<div class="tk-grid">${JD.map(([t, d, r]) => `<section class="tk-card"><h3>${esc(t)}</h3><p>${esc(d)}</p><ul>${r.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button type="button" class="btn ghost" data-tk-copy>Copy</button></section>`).join('')}</div>
<h2>Hiring words, in plain language</h2>
<dl class="tk-gl">${GLOSS.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
<p>Rules on contracts, probation and contributions come from Rwanda’s labour law and RSSB. For the exact numbers, check the official sources or ask us.</p>
<p><a class="btn" href="/employers/">Ask us to hire for you</a></p>
</article></div>`;
  return page({ pageId: 'toolkit', canonical: '/employers/toolkit/', title: `Free hiring toolkit — ${site.name}`, desc: 'Free job description templates and a plain-language hiring glossary for employers in Rwanda.', body });
}
function privacyPage() {
  const body = `<div class="wrap"><article class="prose">
<h1>Privacy</h1>
<p>This page explains what ${esc(site.name)} does with information you share with us when you look for work or hire staff.</p>
<h2>What we collect</h2>
<p><b>When you apply on this website</b>, we receive what you type and upload in the application: your name, phone and WhatsApp numbers, email, gender, date of birth, national ID number, where you live and where you want to work, the shifts and days you can work, the salary you expect, your education and work experience, three photos of you, and, if you add them, your CV and a certificate. Short applications for urgent jobs ask for less: your name, phone, where you live, your experience, when you can start, photos and, for some jobs, a CV.</p>
<p><b>When you leave your number, message us on WhatsApp, call or email</b>, we receive what you choose to send.</p>
<p><b>Your photos</b> are checked for the camera details saved inside the file (for example the camera model and the date taken), and noted for the person who reviews your application. An edited, filtered, resized or compressed photo is not refused for that reason. A person always makes the final decision, and uploading a photo does not verify your identity.</p>
<p><b>On your device</b>, this site remembers a few things only in your own browser: the jobs you already applied for, your language, light or dark look, the ticks on a job's "Before you apply" list, and the details you typed in an application, so your next application is filled in for you. These stay on your device and are not sent to us; clearing your browser's data for this site removes them.</p>
<p><b>Saved jobs</b>, if you sign in, your saved jobs are stored on your account and sync across all your devices (phones, tablets, computers). On each device, saved jobs appear in My Elite → Saved. You can save or unsave jobs from any device, and the change is reflected everywhere you're signed in.</p>
<p><b>If you make an account</b>, we keep your name, your phone number, your password (stored scrambled, so nobody, not even our staff, can read it), the details you add to your profile and the CV you make or upload. To prove the phone is yours, our office sends you a code by SMS; the website forgets the code once it is used. Your account shows how far your applications have gone; the website only receives the step (for example "interview"), never notes about you.</p>
<p><b>Cookies.</b> When you sign in, the website sets one cookie that keeps you signed in. It is needed for the account to work and is removed when you sign out. This website does not use advertising trackers or advertising cookies. We count visits with Cloudflare Web Analytics, which does not use cookies and does not follow you to other sites.</p>
<p><b>Visit statistics.</b> We count visits with Google Analytics in its privacy mode. Until you choose, it sets no cookies and sends Google only an anonymous signal that a page was visited (with the kind of device and the rough area), so nobody can be recognised; Google estimates the rest. The website asks once whether we may count your visits in full detail. If you tap Allow, Google Analytics also uses its own cookies to tell us how people move around the site and whether they come back. If you tap No thanks, it stays in privacy mode with no cookies. It never tells us who you are, Google's advertising features are switched off, and we never use it for ads. <button type="button" class="btn btn-g" data-stats-change>Change my choice</button></p>
<h2>Why we use it</h2>
<p>Only to find you work: to check your application, call you, arrange interviews, and share your details with an employer for a job you applied for. We do not sell your information.</p>
<h2>Who can see it</h2>
<p>Our staff, in our own internal system, each only as far as their role needs (for example, the people who call applicants or run interviews). Opening a CV or certificate, and downloading personal details, is recorded. Employers see your details only for the jobs you applied for.</p>
<h2>Services we use</h2>
<p>The website runs on Cloudflare, which carries the pages and the applications to us. Job photos come from Pixabay and are kept on this website, so no other service is contacted to show them. If you allowed visit statistics, your browser also connects to Google Analytics. If you contact us on WhatsApp, WhatsApp's own terms apply to that chat.</p>
<h2>How long we keep it</h2>
<p>We keep your application in our records so we can contact you about this and future jobs. Ask us at any time to see, correct or delete what we hold about you, and we will. You can also delete your website account yourself, in My Elite → Me.</p>
<p>Every application needs a website account. Your account keeps a short list of the applications you sent from it (the job, the date and your reference — not your photos, ID number or answers) so you can follow them in My Elite. The list lasts as long as your account; you can download it, or delete it together with your account, in My Elite → Me.</p>
<h2>Your rights</h2>
<p>Under Rwanda's law on the protection of personal data and privacy (Law No. 058/2021), you can ask to access, correct or delete your personal data, or object to how it is used. Email <a href="mailto:${site.email}">${site.email}</a> or call us.</p>
<p class="muted">Last updated ${TODAY}.</p>
</article></div>`;
  return page({ pageId: 'privacy', canonical: '/privacy/', title: `Privacy — ${site.name}`, desc: `How ${site.name} handles the information you share with us.`, body });
}
function termsPage() {
  const body = `<div class="wrap"><article class="prose">
<h1>Terms of use</h1>
<p>These terms explain how ${esc(site.name)} works with the people who use this website: people looking for work and businesses looking for staff. By using the website you agree to them. If something here is unclear, call or write to us before you go on.</p>
<h2>Who we are</h2>
<p>${esc(site.name)} is a recruitment agency in Kigali, Rwanda. We find work for job seekers and find staff for employers. Our office is at BK Arena, Kigali. You can reach us at <a href="mailto:${site.email}">${site.email}</a> or ${esc(site.phones[0].display)}.</p>
<h2>Looking for work</h2>
<ul>
<li>Give true details. Your name, phone number, experience and documents must be your own and correct. Photos must be clear photos of you, not of another person, not an ID card or document and not a screenshot.</li>
<li>We check what you send. If details are false, we can stop the application and close the account.</li>
<li>Applying does not promise you a job. We call the people who fit, arrange interviews, and the employer makes the final choice.</li>
<li>We may limit how many applications one person can send, so every application gets real attention. If you reach the limit, the website tells you, and our office explains what you can do.</li>
<li>Be on time for interviews we arrange, or tell us early if you cannot come.</li>
</ul>
<h2>Your account</h2>
<ul>
<li>One account per person, made with your own phone number.</li>
<li>Keep your password to yourself. Nobody from ${esc(site.name)} will ever ask for it or for your SMS code.</li>
<li>Nobody may enter or use another person's account.</li>
<li>Every application needs an account. Each one you send is kept on your account so you can follow it in My Elite → Journey: only the job, the date and your reference — never your photos, ID number or answers, which go to our team as before.</li>
<li>That list stays as long as your account. In My Elite → Me you can download everything your account holds, sign out of every phone at once, or delete your account; deleting removes the list too.</li>
<li>You can delete your account at any time in My Elite → Me.</li>
</ul>
<h2>Hiring staff</h2>
<ul>
<li>Jobs you ask us to fill must be real, legal and paid as agreed with the person you hire.</li>
<li>Use the details of the people we send you only to hire for that job. Do not share them or use them for anything else.</li>
<li>We agree the details of our service with each employer before we start.</li>
</ul>
<h2>Not allowed</h2>
<ul>
<li>Posting or sending fake jobs or fake applications.</li>
<li>Copying the website's job lists or people's details with programs, or trying to break into the website.</li>
<li>Using the ${esc(site.name)} name to ask anyone for money. We never ask for money through a phone number or account that is not on this website. If someone does, tell us.</li>
</ul>
<h2>The website</h2>
<p>We work to keep the jobs and information on this website correct and up to date, but a job can close or change before we update it. The ${esc(site.name)} name, logo and the words and pictures we made belong to us; job photos come from Pixabay under the Pixabay Content License.</p>
<h2>Your information</h2>
<p>How we collect and protect your information is explained on our <a href="/privacy/">Privacy</a> page.</p>
<h2>Changes and law</h2>
<p>We may update these terms; the date below shows the latest version. These terms follow the laws of Rwanda.</p>
<p class="muted">Last updated ${TODAY}.</p>
</article></div>`;
  return page({ pageId: 'terms', canonical: '/terms/', title: `Terms of use — ${site.name}`, desc: `The rules for using ${site.name}: applying for work, your account, hiring staff, and what is not allowed.`, body });
}
function offlinePage() {
  // shown when the app or site is opened without internet on a page that was never opened before
  const body = `<section class="off-page" data-off-page><div class="off-card">
  <div class="off-art" aria-hidden="true"><svg viewBox="0 0 120 120"><circle class="off-ring" cx="60" cy="60" r="54"/><g class="off-wifi" fill="none" stroke-linecap="round"><path d="M28 50a46 46 0 0 1 64 0"/><path d="M38 61a31 31 0 0 1 44 0"/><path d="M48 72a16 16 0 0 1 24 0"/><circle cx="60" cy="83" r="4.5" fill="currentColor" stroke="none"/></g><path class="off-cut" d="M33 33 87 87"/></svg></div>
  <h1 data-i18n="off.h2">You’re offline.</h1>
  <p data-i18n="off.p2">Elite Jobs needs the internet to show new jobs and send applications. The pages you opened before still work — they are below.</p>
  <div class="off-acts"><button class="btn btn-p" type="button" data-off-retry><span data-i18n="off.retry">Try again</span></button></div>
  <div class="off-saved" data-off-saved hidden><h2 data-i18n="off.saved">Saved on this device</h2><div class="off-list" data-off-list></div></div>
  <p class="off-auto"><i aria-hidden="true"></i><span data-i18n="off.auto">This page reconnects by itself when the internet is back.</span></p>
</div></section>`;
  return page({ pageId: 'offline', canonical: '/offline.html', title: `Offline — ${site.name}`, desc: 'You are offline.', body, noindex: true });
}

// ---------- careers explorer: every field, every position ----------
// monochrome: every field is graphite, with a small change in depth so neighbours read apart
// Midnight Neon: midnight-navy depths instead of graphite (only seen in dark mode; light mode cards use the lavender card colour)
const MONO = [['#26304F', '#0B1120'], ['#2E3A5E', '#111A30'], ['#1E293B', '#070B16'], ['#34406A', '#16203A']];
const tileStyle = c => { const k = [...(c.slug || c.name || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % MONO.length; return `--a:${MONO[k][0]};--b:${MONO[k][1]}` };
function careersIndex() {
  const tiles = careers.map((c, i) => {
    const n = posOf(c).length, open = careerJobs(c).length;
    return `<a class="ctile${i < 2 ? ' big' : ''}" href="/careers/${c.slug}/" style="${tileStyle(c)};view-transition-name:ct-${c.slug}">
      <span class="ct-ic" aria-hidden="true">${icon(c.ic)}</span><span class="ct-n">${esc(c.name)}</span>
      <span class="ct-m">${n} positions${open ? ` · <b>${open} open now</b>` : ''}</span>
      <span class="ct-p" aria-hidden="true">${posOf(c).slice(0, 4).map(esc).join(' · ')}</span></a>`;
  }).join('') + `<button type="button" class="ctile ct-ask" data-inq=""><span class="ct-ic" aria-hidden="true">${icon('chat')}</span><span class="ct-n">Can't find your work?</span><span class="ct-m">Leave your name and number — we match people to new roles every week.</span></button>`;
  const body = `<section class="sec cx-hero" aria-labelledby="cx-h"><div class="wrap">
  <p class="eyebrow-live"><i class="live" aria-hidden="true"></i><span>${totalPos} positions in ${careers.length} fields</span></p>
  <h1 id="cx-h" class="display cx-title" data-i18n="cx.h">Explore careers in Rwanda.</h1>
  <p class="lead" data-i18n="cx.p">Every kind of work we place people in — what it's like, what employers ask for, and how to start. Find yours, then leave us your number.</p>
  <label class="cx-search">${I.search}<span class="sr">Search all positions</span><input type="search" data-cx-q placeholder="Search ${totalPos} positions, for example nurse" autocomplete="off"></label>
  <div class="cx-results" data-cx-results hidden aria-live="polite"></div>
</div></section>
<section class="sec" style="padding-top:0" aria-label="Career fields"><div class="wrap"><div class="ctiles">${tiles}</div></div></section>
<section class="sec" aria-labelledby="g-h"><div class="wrap">${guidesStrip('g-h')}</div></section>`;
  return page({ pageId: 'careers', canonical: '/careers/', title: `Explore careers in Rwanda — ${totalPos} positions — ${site.name}`, desc: `Explore ${careers.length} career fields and ${totalPos} positions in Rwanda: what the work is like, what employers ask for and how to start.`, body,
    ld: { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: careers.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site.url}/careers/${c.slug}/`, name: c.name })) } });
}
function careerPage(c, i) {
  const pos = posOf(c).slice().sort((a, b) => a.localeCompare(b));
  const groups = {}; pos.forEach(p => (groups[p[0].toUpperCase()] = groups[p[0].toUpperCase()] || []).push(p));
  const open = careerJobs(c);
  const prev = careers[(i - 1 + careers.length) % careers.length], next = careers[(i + 1) % careers.length];
  const ask = p => `Hello Elite Jobs Rwanda, I am looking for work as ${p}. Can you help me?`;
  const body = `<div class="wrap cf-top"><nav class="crumbs" aria-label="Breadcrumb"><a href="/careers/" data-i18n="nav.careers">Careers</a><span aria-hidden="true">/</span><span>${esc(c.name)}</span></nav></div>
<section class="cf-hero" style="${tileStyle(c)}"><div class="wrap cf-hero-in">
  <div class="cf-ic" aria-hidden="true" style="view-transition-name:ct-${c.slug}">${icon(c.ic)}</div>
  <div><h1 class="cf-title">${esc(c.name)}</h1><p class="cf-intro">${esc(c.intro)}</p>
  <p class="cf-stats"><span><b>${pos.length}</b> positions</span>${open.length ? `<span><b>${open.length}</b> open now</span>` : ''}<span><a href="/#urgent">Urgent jobs →</a></span></p></div>
</div></section>
<div class="wrap cf-body">
  <div class="cf-main">
    <section aria-labelledby="cf-a"><h2 id="cf-a">What employers usually ask for</h2><ul class="reqs">${c.asks.map(a => `<li>${I.check}<span>${esc(a)}</span></li>`).join('')}</ul></section>
    <section class="cf-start" aria-labelledby="cf-s"><h2 id="cf-s">How to start</h2><p>${esc(c.start)}</p></section>
    ${open.length ? `<section aria-labelledby="cf-o"><h2 id="cf-o">Open now in this field</h2><div class="grid">${open.slice(0, 6).map(jobCard).join('')}</div></section>` : ''}
    <section aria-labelledby="cf-p"><h2 id="cf-p">All ${pos.length} positions</h2><p class="muted">Tap a position and leave your number. We'll contact you when it opens.</p>
      <label class="cx-search cx-sm">${I.search}<span class="sr">Filter positions</span><input type="search" data-cf-q placeholder="Filter ${esc(c.name.toLowerCase())}" autocomplete="off"></label>
      <div class="cf-az" data-cf-list>${Object.keys(groups).map(L => `<div class="cf-g" data-cf-g><span class="cf-l" aria-hidden="true">${L}</span><div class="cf-chips">${groups[L].map(p => `<button type="button" class="cf-chip" data-inq="${esc(p)}" data-inq-kind="position" data-cf-p="${esc(p.toLowerCase())}">${esc(p)}</button>`).join('')}</div></div>`).join('')}</div>
      <p class="muted" data-cf-none hidden>No position with that name here. <a href="/careers/">Search all fields</a>.</p>
    </section>
  </div>
  <aside class="cf-side" aria-label="Get help">
    <div class="apply-card"><h2 class="h3" style="margin:0 0 6px">Looking for ${esc(c.name.toLowerCase())} work?</h2><p class="muted" style="font-size:15px;margin-bottom:8px">Tell us what you want and where you live. We'll call you when something fits.</p>
      <button class="btn btn-p" type="button" data-inq="${esc(c.name)}" data-inq-kind="position" data-direct>${I.msg}<span data-i18n="cta.msg">Message us</span></button>
      <a class="btn btn-g" href="/jobs/">See all open jobs</a></div>
    <div class="cf-guides"><h3>Read before you apply</h3>${guides.slice(0, 3).map(g => `<a href="/guides/${g.slug}/"><span aria-hidden="true">${icon(g.ic)}</span><span>${esc(g.title)}</span></a>`).join('')}</div>
  </aside>
</div>
<nav class="wrap cf-nav" aria-label="Other fields"><a href="/careers/${prev.slug}/" style="${tileStyle(prev)}"><small>← Previous field</small><b>${icon(prev.ic)} ${esc(prev.name)}</b></a><a href="/careers/${next.slug}/" style="${tileStyle(next)}"><small>Next field →</small><b>${icon(next.ic)} ${esc(next.name)}</b></a></nav>`;
  return page({ pageId: 'career', canonical: `/careers/${c.slug}/`, title: `${c.name} jobs in Rwanda — ${pos.length} positions — ${site.name}`, desc: `${c.intro.split('. ')[0]}. ${pos.length} positions, from ${pos.slice(0, 3).join(', ')} to ${pos.slice(-1)[0]}.`, body,
    ld: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Careers', item: site.url + '/careers/' }, { '@type': 'ListItem', position: 2, name: c.name, item: `${site.url}/careers/${c.slug}/` }] } });
}
// ---------- guides ----------
function guidesStrip(hid) {
  return `<div class="sec-head"><h2 id="${hid}" data-i18n="gd.h">Guides for job seekers</h2><p class="muted" data-i18n="gd.p">Short, practical reads: CVs, interviews, your first week and staying safe.</p></div>
  <div class="gcards">${guides.map(g => `<a class="gcard" href="/guides/${g.slug}/"><span class="gc-ic" aria-hidden="true">${icon(g.ic)}</span><b>${esc(g.title)}</b><span class="muted">${esc(g.sum)}</span><small>${g.mins} min read</small></a>`).join('')}</div>`;
}
function guidesIndex() {
  const body = `<section class="sec" style="padding-top:92px" aria-labelledby="gi-h"><div class="wrap">${guidesStrip('gi-h').replace('<h2 id="gi-h"', '<h1 id="gi-h"').replace('</h2><p class="muted" data-i18n="gd.p"', '</h1><p class="muted" data-i18n="gd.p"')}</div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div class="match" style="grid-template-columns:1fr"><div><h2 class="h2">Know which work you want?</h2><p class="lead" style="margin-top:12px">Explore ${totalPos} positions in ${careers.length} fields and tell us which one is yours.</p><div class="cta-row" style="margin-top:20px"><a class="btn btn-p" href="/careers/">Explore careers</a><a class="btn btn-g" href="/jobs/">See open jobs</a></div></div></div></div></section>`;
  return page({ pageId: 'guides', canonical: '/guides/', title: `Guides for job seekers in Kigali — ${site.name}`, desc: 'How to write a CV, prepare for an interview, start a new job and stay safe while looking for work in Rwanda.', body });
}
function guidePage(g, i) {
  const next = guides[(i + 1) % guides.length];
  const id = k => 'g' + k;
  const body = `<div class="wrap gp-top"><nav class="crumbs" aria-label="Breadcrumb"><a href="/guides/" data-i18n="nav.guides">Guides</a><span aria-hidden="true">/</span><span>${esc(g.title)}</span></nav></div>
<article class="wrap gp" aria-labelledby="gp-h">
  <header class="gp-head"><span class="gp-ic" aria-hidden="true">${icon(g.ic)}</span><h1 id="gp-h" class="h2">${esc(g.title)}</h1><p class="lead">${esc(g.sum)}</p><p class="muted">${g.mins} min read</p><div class="gp-bar" aria-hidden="true"><i data-gp-progress></i></div></header>
  <div class="gp-grid">
    <nav class="gp-toc" aria-label="In this guide"><b>In this guide</b>${g.parts.map((p, k) => `<a href="#${id(k)}" data-gp-link="${id(k)}">${esc(p.h)}</a>`).join('')}</nav>
    <div class="gp-body">${g.parts.map((p, k) => `<section id="${id(k)}" data-gp-sec><h2>${esc(p.h)}</h2>${p.p ? `<p>${esc(p.p)}</p>` : ''}${p.l ? `<ul class="reqs">${p.l.map(x => `<li>${I.check}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}</section>`).join('')}
      <div class="apply-card gp-cta"><h2 class="h3" style="margin:0">Ready to apply?</h2><p class="muted" style="margin:6px 0 12px">Choose a job, or tell us what you're looking for.</p><div class="cta-row"><a class="btn btn-p" href="/jobs/">See open jobs</a><button class="btn btn-g" type="button" data-inq="">${I.msg}<span data-i18n="cta.msg">Message us</span></button></div></div>
      <a class="gp-next" href="/guides/${next.slug}/"><small>Next guide</small><b>${icon(next.ic)} ${esc(next.title)}</b><span class="muted">${esc(next.sum)}</span></a>
    </div>
  </div>
</article>`;
  return page({ pageId: 'guide', canonical: `/guides/${g.slug}/`, title: `${g.title} — ${site.name}`, desc: g.sum, body,
    ld: { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.sum, author: { '@type': 'Organization', name: site.name }, publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: site.url + '/icons/icon-512.png' } }, mainEntityOfPage: `${site.url}/guides/${g.slug}/` } });
}
function notFound() {
  const body = `<section class="sec" style="padding-top:92px"><div class="wrap">
  <div class="sec-head"><h1 class="h2">This page isn't here.</h1><p class="muted">The job may have been filled, or the link is wrong. Search for the work you want, or pick a field.</p></div>
  <form class="cx-search kc-search" action="/jobs/" method="get" role="search">${I.search}<label class="sr" for="nf-q">Find any job</label><input id="nf-q" name="q" type="search" placeholder="Find any job: waiter, driver, cashier…" autocomplete="off"></form>
  <div class="kc-grid">${careers.slice(0, 8).map((c, i) => fieldCard(c, i, 2)).join('')}</div>
  <p class="kc-all"><a class="btn btn-p" href="/jobs/"><span data-i18n="kc.all">See all fields</span> (${careers.length})</a></p>
</div></section>`;
  return page({ pageId: '404', canonical: '/404.html', title: `Page not found — ${site.name}`, desc: 'Page not found.', body, noindex: true });
}

// the shell for one urgent job's own page (/urgent/:id/) — functions/urgent/[id].js fills it from the live job
function urgentTemplate() {
  return page({ pageId: 'urgent', canonical: '/urgent/%%ID%%/', title: '%%TITLE%%', desc: '%%DESC%%', image: '%%IMG%%', body: '%%BODY%%', noindex: true })
    .replace('</head>', '%%LD%%\n</head>');
}

// ---------- build ----------
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(ROOT, 'public'), OUT);
{ const cssPath = path.join(OUT, 'site.css'); const css = fs.readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, ' ').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').replace(/ {2,}/g, ' ').trim(); fs.writeFileSync(cssPath, css); }
const VERSION = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'public/site.css')) + fs.readFileSync(path.join(ROOT, 'public/app.js')) + fs.readFileSync(path.join(ROOT, 'public/me.js')) + JSON.stringify(jobs) + JSON.stringify(site) + JSON.stringify(careers) + JSON.stringify(guides)).digest('hex').slice(0, 10);
const pages = {
  'index.html': home(), 'film/index.html': filmPage(), 'jobs/index.html': jobsPage(), 'employers/index.html': employersPage(), 'contact/index.html': contactPage(), 'training/index.html': trainingPage(),
  's/index.html': shortlistPage(), 'employers/toolkit/index.html': toolkitPage(), 'privacy/index.html': privacyPage(), 'terms/index.html': termsPage(), 'status/index.html': statusPage(), 'account/index.html': accountPage(), 'me/index.html': mePage(), 'saved/index.html': savedPage(), 'abroad/index.html': abroadPage(), 'offline.html': offlinePage(), '404.html': notFound(), 'urgent-tpl.html': urgentTemplate()
};
for (const j of jobs) pages[`jobs/${j.id}/index.html`] = jobPage(j);
careers.forEach((c, i) => { pages[`jobs/field/${c.slug}/index.html`] = fieldPage(c, i); });
pages['careers/index.html'] = careersIndex(); careers.forEach((c, i) => { pages[`careers/${c.slug}/index.html`] = careerPage(c, i); });
pages['guides/index.html'] = guidesIndex(); guides.forEach((g, i) => { pages[`guides/${g.slug}/index.html`] = guidePage(g, i); });
for (const [rel, html] of Object.entries(pages)) write(rel, html);
// for "Jobs for you" in My account: every field, the kinds of work in it, and the open jobs pages
fs.writeFileSync(path.join(OUT, 'match.json'), JSON.stringify({ fields: careers.map(c => ({ s: c.slug, n: c.name, ic: c.ic, r: posOf(c), j: careerJobs(c).map(j => ({ id: j.id, t: j.title, l: j.location })) })) }));
// for AI assistants (ChatGPT, Claude, Perplexity…): a plain summary of who we are and where things are, built from the same data as the pages
fs.writeFileSync(path.join(OUT, 'llms.txt'), [
  `# ${site.name}`, '',
  `> ${site.name} is a recruitment agency in ${site.city}, Rwanda. It finds work for job seekers and staff for employers, mostly in hospitality, cleaning, security, driving and other everyday work, across ${careers.length} fields. Job seekers apply on the website in English, Kinyarwanda or French; a person from the team calls them and interviews take place at the office.`, '',
  `- Office: ${site.address}`, `- Open: ${site.hours.days}, ${site.hours.time}`, `- Phone: ${site.phones.map(p => p.display).join(', ')}`, `- WhatsApp: ${site.whatsapp.map(w => w.display).join(', ')}`, `- Email: ${site.email}`,
  `- Instagram: ${site.social.instagram}`, `- TikTok: ${site.social.tiktok}`, '',
  '## Main pages', '',
  `- [Open jobs](${site.url}/jobs/): every open job, searchable, with how to apply`,
  `- [Careers](${site.url}/careers/): what each kind of work involves and how to start`,
  `- [Guides](${site.url}/guides/): writing a CV, interviews, the first week, staying safe from job scams`,
  `- [Training & courses](${site.url}/training/): short practical courses; register from your account`,
  `- [For employers](${site.url}/employers/): how to ask for staff`,
  `- [Where is my application?](${site.url}/status/): check the step an application has reached`,
  `- [My account](${site.url}/account/): applications, profile and CV for job seekers`,
  `- [Contact](${site.url}/contact/)`, `- [Privacy](${site.url}/privacy/)`, `- [Terms](${site.url}/terms/)`, '',
  '## Fields of work', '', ...careers.map(c => `- [${c.name || c.title || c.slug}](${site.url}/careers/${c.slug}/)`), '',
  '## Guides', '', ...guides.map(g => `- [${g.title}](${site.url}/guides/${g.slug}/)`), ''
].join('\n'));

// search engines
const urls = ['/', '/jobs/', '/abroad/', '/training/', '/careers/', '/guides/', '/employers/', '/employers/toolkit/', '/contact/', '/account/', '/status/', '/privacy/', '/terms/', ...jobs.map(j => `/jobs/${j.id}/`), ...careers.map(c => `/jobs/field/${c.slug}/`), ...careers.map(c => `/careers/${c.slug}/`), ...guides.map(g => `/guides/${g.slug}/`)];
// Kinyarwanda and French copies of every page (/rw/…, /fr/…): the same page with its interface words translated,
// so Google can show each language to the people searching in it. Words without a translation stay in English.
const T18 = (() => { const m = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8').match(/const T = (\{[\s\S]*?\n\});/); return require('vm').runInNewContext('(' + m[1] + ')'); })();
const LOCAL = new Set(urls);
function translate(html, L, u) {
  const T = T18[L], abs = site.url + u;
  return html
    .replace('<html lang="en">', `<html lang="${L}">`)
    .replace('<html lang="en"', `<html lang="${L}"`)
    .replace(`<link rel="canonical" href="${abs}">`, `<link rel="canonical" href="${site.url}/${L}${u}">`)
    .replace(`<meta property="og:url" content="${abs}">`, `<meta property="og:url" content="${site.url}/${L}${u}">`)
    .replace(/(<([a-z0-9]+)\b[^>]*?\sdata-i18n="([^"]+)")([^>]*>)([^<]*)(<\/\2>)/g, (m, a, tag, k, b, txt, end) =>
      T[k] && typeof T[k] === 'string' ? `${a} data-en="${txt.replace(/"/g, '&quot;')}"${b}${esc(T[k])}${end}` : m)
    .replace(/href="(\/[^"#?]*)([#?][^"]*)?"/g, (m, p, rest) => LOCAL.has(p) ? `href="/${L}${p}${rest || ''}"` : m);
}
for (const L of ['rw', 'fr']) write(`${L}/me/index.html`, translate(fs.readFileSync(path.join(OUT, 'me/index.html'), 'utf8'), L, '/me/'));   // My Elite in each language (not in the sitemap)
for (const L of ['rw', 'fr']) for (const u of urls) {
  const rel = u === '/' ? 'index.html' : u.slice(1) + 'index.html';
  write(`${L}/${rel}`, translate(fs.readFileSync(path.join(OUT, rel), 'utf8'), L, u));
}
const allUrls = [...urls, ...urls.map(u => '/rw' + u), ...urls.map(u => '/fr' + u)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls.map(u => `  <url><loc>${site.url}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
// the Hub's Vacancy poster fetches the open jobs from here, to post one as an urgent job in seconds (public data: the same as the job pages)
write('openjobs.json', JSON.stringify({ t: TODAY, jobs: jobs.map(j => ({ id: j.id, title: j.title, category: j.category, location: j.location, summary: j.summary, description: j.description, requirements: j.requirements || [], day: j.day || [], bring: j.bring || [], gender: j.gender || '' })) }));
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /urgent-tpl.html\nDisallow: /cdn-cgi/\nSitemap: ${site.url}/sitemap.xml\nSitemap: ${site.url}/sitemap-urgent.xml\n`);
// Cloudflare counts every request that runs a Function (free plan: 100,000 a day). Without this file the middleware ran on every
// image, font, flag and script. Only these paths need a Function: the API, the live links, and the pages the sign-in redirect looks at.
const FN = ['/api/*', '/j/*', '/p/*', '/urgent/*', '/sitemap-urgent.xml'];
const MW = ['/', '/index.html', '/account/', '/account/index.html', '/jobs/*', '/abroad/', '/abroad/index.html', '/saved/', '/saved/index.html', '/status/', '/status/index.html', '/me/', '/me/index.html'];
write('_routes.json', JSON.stringify({ version: 1, description: 'Functions run only where needed; everything else is a free static file.',
  include: [...FN, ...MW, ...MW.map(p => '/rw' + p), ...MW.map(p => '/fr' + p), '/rw/urgent/*', '/fr/urgent/*'], exclude: [] }, null, 1));

// installable app
write('manifest.webmanifest', JSON.stringify({
  name: site.name, short_name: 'EliteJobs', description: 'Jobs in Kigali, across Rwanda and abroad. Apply in minutes; a person from our team calls you back.', id: '/', start_url: '/?source=app', scope: '/',
  display: 'standalone', background_color: '#F3F6FC', theme_color: '#F3F6FC', lang: 'en',
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ],
  shortcuts: [{ name: 'Open jobs', url: '/jobs/' }, { name: 'Urgent hiring', url: '/#urgent' }, { name: 'Jobs abroad', url: '/abroad/' }, { name: 'Training', url: '/training/' }, { name: 'My account', url: '/account/' }],
  categories: ['business', 'productivity'], orientation: 'any', dir: 'ltr',
  // real screenshots of the site: Chrome shows them in its install window on Android and on computers
  screenshots: [
    { src: '/img/app/phone-home.webp', sizes: '1080x2340', type: 'image/webp', form_factor: 'narrow', label: 'Open jobs in Kigali' },
    { src: '/img/app/phone-abroad.webp', sizes: '1080x2340', type: 'image/webp', form_factor: 'narrow', label: 'Jobs abroad' },
    { src: '/img/app/wide-home.webp', sizes: '1920x1080', type: 'image/webp', form_factor: 'wide', label: 'Elite Jobs Rwanda on a computer' }
  ],
  // lets the site know when it is already installed on this phone or computer
  related_applications: [{ platform: 'webapp', url: site.url + '/manifest.webmanifest' }]
}, null, 2));
// the service worker gets the build version, so each publish refreshes the cache
fs.copyFileSync(path.join(OUT, 'site.css'), path.join(OUT, `site.${VERSION}.css`)); fs.copyFileSync(path.join(OUT, 'app.js'), path.join(OUT, `app.${VERSION}.js`)); fs.copyFileSync(path.join(OUT, 'me.js'), path.join(OUT, `me.${VERSION}.js`));
write('sw.js', fs.readFileSync(path.join(ROOT, 'src/sw.js'), 'utf8').replace('__VERSION__', VERSION).replace('__PRECACHE__', JSON.stringify(['/', '/?source=app', '/jobs/', '/abroad/', '/careers/', '/saved/', '/contact/', '/employers/', '/offline', '/icons/icon-192.png', '/img/globe.svg', ...require(path.join(ROOT, 'public/countries.js')).LIST.map(c => `/flags/${c.code.toLowerCase()}.svg`), `/site.${VERSION}.css?v=${VERSION}`, `/app.${VERSION}.js?v=${VERSION}`, '/fonts/Geist-Variable.woff2', '/img/logo.svg?v=b2', '/img/logo-mark.svg'])));
// Cloudflare Pages: caching and security headers
// Content security policy: only our own scripts run — each inline script and the three picture fallbacks are allowed by their exact fingerprint
const CSP = (() => {
  const crypto = require('crypto'), h = t => `'sha256-${crypto.createHash('sha256').update(t).digest('base64')}'`;
  const scripts = new Set(), handlers = new Set();
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.html')) { const html = fs.readFileSync(f, 'utf8');
    for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (!/src=|ld\+json/.test(m[1])) scripts.add(h(m[2]));
    for (const m of html.matchAll(/ on[a-z]+="([^"]*)"/g)) handlers.add(h(m[1])); } });
  walk(OUT);
  // handlers the app adds to pages at runtime (picture fallbacks)
  for (const m of fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8').matchAll(/ on[a-z]+="([^"$]*)"/g)) handlers.add(h(m[1]));
  return ["default-src 'self'", `script-src 'self' ${[...scripts].join(' ')} 'unsafe-hashes' ${[...handlers].join(' ')} https://static.cloudflareinsights.com https://www.googletagmanager.com`,
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com", "font-src 'self'", "connect-src 'self' https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
    "media-src 'self' blob:", "worker-src 'self'", "manifest-src 'self'", "frame-src 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", 'upgrade-insecure-requests'].join('; ');
})();
write('_headers', `/*\n  Content-Security-Policy: ${CSP}\n  Cross-Origin-Opener-Policy: same-origin\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Frame-Options: DENY\n  Strict-Transport-Security: max-age=31536000\n\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/site.css\n  Cache-Control: public, max-age=3600\n\n/app.js\n  Cache-Control: public, max-age=3600\n\n/site.*.css\n  Cache-Control: public, max-age=31536000, immutable\n\n/app.*.js\n  Cache-Control: public, max-age=31536000, immutable\n\n/img/*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=86400\n\n/icons/*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=86400\n\n/og/*\n  Cache-Control: public, max-age=604800\n\n/rw.json\n  Cache-Control: public, max-age=86400\n\n/sw.js\n  Cache-Control: no-cache\n`);
console.log(`Built ${Object.keys(pages).length} pages (version ${VERSION}) into dist/`);
