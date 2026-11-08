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
const jobs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/jobs.json'), 'utf8')).filter(j => j.open !== false);
const TODAY = new Date().toISOString().slice(0, 10);

// ---------- helpers ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = (u, w) => u ? `${u}${u.includes('?') ? '&' : '?'}auto=format&fit=crop&w=${w}&q=72` : '';
const catName = c => site.categories[c] || c;
const waLink = (n, text) => `https://wa.me/${n.raw}?text=${encodeURIComponent(text)}`;
const applyText = j => `Hello Elite Jobs Rwanda, I would like to apply for the ${j.title} position.`;
function write(rel, html) { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
function copyDir(a, b) { fs.mkdirSync(b, { recursive: true }); for (const e of fs.readdirSync(a, { withFileTypes: true })) { const s = path.join(a, e.name), d = path.join(b, e.name); e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } }

// ---------- icons (simple strokes, drawn for this site) ----------
const I = {
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 7 7L16 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6Z"/></svg>'
};

// ---------- the page shell ----------
function page({ rel, title, desc, body, canonical, ld, image, bodyClass, pageId }) {
  const url = site.url + (canonical || '/');
  const og = image || site.url + '/img/og.png';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#5B489D" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0F0C1D" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/img/logo.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="EliteJobs">
<link rel="preload" href="/fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css?v=${VERSION}">
<script>try{var t=localStorage.getItem('ej-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="${bodyClass || ''}">
<a class="skip" href="#main" data-i18n="skip">Skip to content</a>
<header class="nav"><div class="nav-in">
  <a class="brand" href="/" aria-label="${esc(site.name)} — home"><img src="/img/logo.svg" alt="" width="34" height="34"><span><b>EliteJobs</b><small>Rwanda</small></span></a>
  <nav class="nav-links" aria-label="Main">
    <a href="/jobs/" data-i18n="nav.jobs">Jobs</a>
    <a href="/employers/" data-i18n="nav.employers">For employers</a>
    <a href="/contact/" data-i18n="nav.contact">Contact</a>
  </nav>
  <button class="lang" type="button" data-lang-btn aria-label="Change language">EN</button>
  <button class="icon-btn" type="button" data-theme-btn aria-label="Switch light or dark">${I.moon}</button>
  <button class="btn btn-wa" type="button" data-wa aria-label="Chat on WhatsApp">${I.wa}<span class="lbl" data-i18n="cta.wa">Chat on WhatsApp</span></button>
  <button class="icon-btn menu-btn" type="button" data-menu aria-label="Menu" aria-expanded="false">${I.menu}</button>
</div></header>
<div class="drawer" id="drawer"><div class="drawer-bg" data-close></div><div class="drawer-in" role="dialog" aria-label="Menu">
  <a href="/" data-i18n="nav.home">Home</a><a href="/jobs/" data-i18n="nav.jobs">Jobs</a><a href="/employers/" data-i18n="nav.employers">For employers</a><a href="/contact/" data-i18n="nav.contact">Contact</a>
  <div class="row2"><button class="btn btn-g" type="button" data-theme-btn>${I.moon}<span data-i18n="theme">Light or dark</span></button></div>
</div></div>
<main id="main" data-page="${pageId}">
${body}
</main>
<footer><div class="wrap foot">
  <div>© ${new Date().getFullYear()} ${esc(site.name)}, Kigali</div>
  <nav aria-label="Footer">
    <a href="/jobs/" data-i18n="nav.jobs">Jobs</a><a href="/employers/" data-i18n="nav.employers">For employers</a><a href="/contact/" data-i18n="nav.contact">Contact</a><a href="/privacy/" data-i18n="nav.privacy">Privacy</a>
    <a href="${site.social.instagram}" rel="noopener" target="_blank" aria-label="Instagram">Instagram</a><a href="${site.social.tiktok}" rel="noopener" target="_blank" aria-label="TikTok">TikTok</a>
    <button type="button" class="install" data-install data-i18n="install">Install the app</button>
  </nav>
</div></footer>
<div class="sheet" id="sheet" aria-hidden="true"><div class="sheet-bg" data-close></div><div class="sheet-in" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><h2 id="sheet-t"></h2><div id="sheet-list"></div><button class="btn btn-g close" type="button" data-close data-i18n="close">Close</button></div></div>
<script>window.SITE=${JSON.stringify({ whatsapp: site.whatsapp, phones: site.phones, email: site.email })}</script>
<script src="/app.js?v=${VERSION}" defer></script>
</body>
</html>`;
}

// ---------- pieces ----------
function jobCard(j, i) {
  return `<article class="job" data-cat="${j.category}" data-text="${esc((j.title + ' ' + j.summary + ' ' + catName(j.category)).toLowerCase())}">
  <div class="ph" data-letter="${esc(j.title[0])}" style="view-transition-name:jp-${j.id}"><img src="${img(j.image, 640)}" alt="" loading="${i < 3 ? 'eager' : 'lazy'}" width="640" height="400" onerror="this.parentNode.classList.add('noimg');this.remove()"></div>
  <div class="body">
    <div class="cat">${esc(catName(j.category))}</div>
    <h3><a href="/jobs/${j.id}/">${esc(j.title)}</a></h3>
    <p>${esc(j.summary)}</p>
    <div class="row"><span>${esc(j.location)}</span><button class="btn btn-wa btn-s go" type="button" data-wa="${esc(j.title)}">${I.wa}<span data-i18n="apply">Apply</span></button></div>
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
  telephone: site.phones[0].raw, address: { '@type': 'PostalAddress', addressLocality: 'Kigali', addressCountry: 'RW' },
  areaServed: 'RW', sameAs: [site.social.instagram, site.social.tiktok]
};

// ---------- pages ----------
function home() {
  const orbitJobs = jobs.slice(0, 8);
  const chips = orbitJobs.map((j, i) => `<li class="chip" style="--a:${Math.round(i * 360 / orbitJobs.length)}deg;--d:${i % 2 ? '33cqw' : '47cqw'}"><a href="/jobs/${j.id}/"><i></i>${esc(j.title)}</a></li>`).join('');
  const counts = Object.keys(site.categories).filter(k => jobs.some(j => j.category === k)).length;
  const body = `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <h1 class="display" data-i18n="hero.h">Find your next job in Kigali.</h1>
    <p class="lead" data-i18n="hero.p">We place people in hotels, restaurants, offices and transport companies across Kigali. Pick a role, message us on WhatsApp, and we take it from there.</p>
    <div class="cta-row">
      <a class="btn btn-p" href="/jobs/" data-i18n="hero.jobs">See open jobs</a>
      <button class="btn btn-wa" type="button" data-wa>${I.wa}<span data-i18n="cta.wa">Chat on WhatsApp</span></button>
    </div>
    <div class="facts">
      <span class="fact"><b>${jobs.length}</b><span data-i18n="facts.roles">open roles</span></span>
      <span class="fact"><b>${counts}</b><span data-i18n="facts.areas">job areas</span></span>
      <span class="fact"><b>Kigali</b><span data-i18n="facts.where">and across Rwanda</span></span>
    </div>
  </div>
  <div class="orbit" aria-label="Open roles">
    <div class="ring"></div><div class="ring r2"></div><div class="glow"></div>
    <div class="hub"><img src="/img/logo.svg" alt="" width="200" height="200"></div>
    <ul class="chips" role="list" style="list-style:none;margin:0;padding:0">${chips}</ul>
  </div>
</div></section>

<section class="sec" id="jobs" aria-labelledby="jobs-h"><div class="wrap">
  <div class="sec-head"><h2 id="jobs-h" data-i18n="jobs.h">Open jobs</h2><p class="muted" data-i18n="jobs.p">Every role here is open now. Tap one to see what the work involves and how to apply.</p></div>
  ${jobsTools()}
  <div class="grid" data-grid>${jobs.map(jobCard).join('')}</div>
  <div class="empty" data-empty hidden data-i18n="jobs.none">No job matches that search. Try another word, or message us on WhatsApp and tell us what you're looking for.</div>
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

<section class="sec" aria-labelledby="how-h"><div class="wrap">
  <div class="sec-head"><h2 id="how-h" data-i18n="how.h">How applying works</h2></div>
  <div class="steps">
    <div>
      <div class="step on" data-step="0"><span class="n">1</span><div><h3 data-i18n="how.1">Choose a role</h3><p data-i18n="how.1p">Look through the open jobs and pick the one that suits you.</p></div></div>
      <div class="step" data-step="1"><span class="n">2</span><div><h3 data-i18n="how.2">Message us</h3><p data-i18n="how.2p">Tap Apply. WhatsApp opens with your message already written. You can also call us.</p></div></div>
      <div class="step" data-step="2"><span class="n">3</span><div><h3 data-i18n="how.3">Send your CV and start</h3><p data-i18n="how.3p">We ask for your CV, arrange an interview and connect you with the employer.</p></div></div>
    </div>
    <div class="phone" aria-hidden="true"><div class="screen">
      <div class="top"><img src="/img/logo.svg" alt=""><div><b>Elite Jobs Rwanda</b><small>online</small></div></div>
      <div class="msgs">
        <div class="msg me" data-m="0">Hello Elite Jobs Rwanda, I would like to apply for the Waiter position.</div>
        <div class="msg them" data-m="1">Hello! Thanks for reaching out. Please send us your CV here or by email.</div>
        <div class="msg me" data-m="2">Here is my CV 📄</div>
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
      <button class="btn btn-wa" type="button" data-wa-text="${esc(t)}">${I.wa}<span data-i18n="emp.wa">Request staff on WhatsApp</span></button>
      <a class="btn btn-g" href="mailto:${site.email}?subject=${encodeURIComponent('Staff request')}&body=${encodeURIComponent(t)}">${I.mail}<span data-i18n="emp.mail">Email us</span></a>
    </div>
  </div>
  <div class="sectors" aria-label="Roles we fill">${[...new Set(jobs.map(j => j.title))].map(t => `<span>${esc(t)}</span>`).join('')}</div>
</div>`;
}
function contactBlock(hid) {
  return `<div class="sec-head"><h2 id="${hid}" data-i18n="c.h">Talk to us</h2><p class="muted" data-i18n="c.p">Message, call or email. We answer during working hours, Monday to Saturday.</p></div>
<div class="contact-grid">
  <div class="cbox"><h3><span class="wa-ic">${I.wa}</span>WhatsApp</h3>${site.whatsapp.map(n => `<a class="line" href="${waLink(n, 'Hello Elite Jobs Rwanda, I am reaching out about job opportunities.')}" target="_blank" rel="noopener">${n.display}</a>`).join('')}</div>
  <div class="cbox"><h3><span class="ph-ic">${I.phone}</span><span data-i18n="c.call">Call</span></h3>${site.phones.map(n => `<a class="line" href="tel:${n.raw}">${n.display}</a>`).join('')}</div>
  <div class="cbox"><h3><span class="ph-ic">${I.mail}</span><span data-i18n="c.email">Email your CV</span></h3><a class="line" style="word-break:break-all;font-size:16px" href="mailto:${site.email}?subject=${encodeURIComponent('CV and information')}">${site.email}</a>
    <div style="display:flex;gap:8px;margin-top:auto"><a class="icon-btn" href="${site.social.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${I.ig}</a><a class="icon-btn" href="${site.social.tiktok}" target="_blank" rel="noopener" aria-label="TikTok">${I.tt}</a></div></div>
</div>`;
}

function jobsPage() {
  const body = `<section class="sec" style="padding-top:140px" aria-labelledby="jh"><div class="wrap">
  <div class="sec-head"><h1 id="jh" class="h2" data-i18n="jobs.h">Open jobs</h1><p class="muted">${jobs.length} <span data-i18n="facts.roles">open roles</span> in Kigali</p></div>
  ${jobsTools()}
  <div class="grid" data-grid>${jobs.map(jobCard).join('')}</div>
  <div class="empty" data-empty hidden data-i18n="jobs.none">No job matches that search. Try another word, or message us on WhatsApp and tell us what you're looking for.</div>
</div></section>`;
  return page({ pageId: 'jobs', canonical: '/jobs/', title: `Open jobs in Kigali — ${site.name}`, desc: `${jobs.length} open roles in Kigali: ${jobs.map(j => j.title).join(', ')}. Apply on WhatsApp, by phone or by email.`, body,
    ld: { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: jobs.map((j, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site.url}/jobs/${j.id}/`, name: j.title })) } });
}

function jobPage(j) {
  const posted = j.posted || '2026-11-08';
  const until = j.validThrough || new Date(Date.parse(posted) + 60 * 864e5).toISOString().slice(0, 10);
  const others = jobs.filter(o => o.id !== j.id && o.category === j.category).slice(0, 3);
  const ld = {
    '@context': 'https://schema.org', '@type': 'JobPosting', title: j.title,
    description: `<p>${esc(j.description)}</p><ul>${j.requirements.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`,
    datePosted: posted, validThrough: until + 'T23:59:59+02:00', industry: catName(j.category),
    hiringOrganization: { '@type': 'Organization', name: site.name, sameAs: site.url, logo: site.url + '/icons/icon-512.png' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.location || 'Kigali', addressCountry: 'RW' } },
    identifier: { '@type': 'PropertyValue', name: site.name, value: j.id }
  };
  if (j.employmentType) ld.employmentType = j.employmentType;
  const body = `<div class="wrap jhero">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/jobs/" data-i18n="nav.jobs">Jobs</a><span aria-hidden="true">/</span><span>${esc(j.title)}</span></nav>
  <div class="jcover"><div class="ph" data-letter="${esc(j.title[0])}" style="position:absolute;inset:0;view-transition-name:jp-${j.id}"><img src="${img(j.image, 1600)}" alt="" width="1600" height="686" onerror="this.parentNode.classList.add('noimg');this.remove()" style="width:100%;height:100%;object-fit:cover"></div>
    <div class="t"><div class="cat">${esc(catName(j.category))} in ${esc(j.location)}</div><h1>${esc(j.title)}</h1></div></div>
</div>
<div class="wrap jbody">
  <div>
    <h2 data-i18n="job.what">The job</h2><p class="lead">${esc(j.description)}</p>
    <h2 data-i18n="job.need">What you need</h2>
    <ul class="reqs">${j.requirements.map(r => `<li>${I.check}<span>${esc(r)}</span></li>`).join('')}</ul>
    ${others.length ? `<h2 data-i18n="job.more">Similar jobs</h2><div class="grid">${others.map(jobCard).join('')}</div>` : ''}
  </div>
  <aside class="apply-card" aria-label="Apply">
    <h2 class="h3" style="margin:0 0 4px" data-i18n="job.apply">Apply for this job</h2>
    <p class="muted" style="font-size:15px;margin-bottom:6px" data-i18n="job.applyp">WhatsApp opens with your message ready. Then send your CV.</p>
    <button class="btn btn-wa" type="button" data-wa="${esc(j.title)}">${I.wa}<span data-i18n="cta.waapply">Apply on WhatsApp</span></button>
    <button class="btn btn-g" type="button" data-call>${I.phone}<span data-i18n="c.call">Call</span></button>
    <a class="btn btn-g" href="mailto:${site.email}?subject=${encodeURIComponent('Application: ' + j.title)}">${I.mail}<span data-i18n="c.cv">Email your CV</span></a>
  </aside>
</div>
<div class="applybar"><button class="btn btn-wa" type="button" data-wa="${esc(j.title)}">${I.wa}<span data-i18n="cta.waapply">Apply on WhatsApp</span></button><button class="btn btn-g" type="button" data-call aria-label="Call">${I.phone}</button></div>`;
  return page({ pageId: 'job', bodyClass: 'has-applybar', canonical: `/jobs/${j.id}/`, title: `${j.title} job in ${j.location} — ${site.name}`, desc: `${j.summary} Apply on WhatsApp, by phone or by email.`, body, ld, image: img(j.image, 1200) });
}

function employersPage() {
  const body = `<section class="sec" style="padding-top:140px"><div class="wrap">${employersBlock('eh')}</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">${contactBlock('ch')}</div></section>`;
  return page({ pageId: 'employers', canonical: '/employers/', title: `Hire staff in Kigali — ${site.name}`, desc: 'Need bar, restaurant, hotel, office, sales or driving staff in Kigali? Tell us who you need and we send you checked candidates.', body, ld: orgLd });
}
function contactPage() {
  const body = `<section class="sec" style="padding-top:140px"><div class="wrap">${contactBlock('ch')}</div></section>`;
  return page({ pageId: 'contact', canonical: '/contact/', title: `Contact — ${site.name}`, desc: `WhatsApp ${site.whatsapp.map(n => n.display).join(' or ')}, call ${site.phones[0].display}, or email ${site.email}.`, body, ld: orgLd });
}
function privacyPage() {
  const body = `<div class="wrap"><article class="prose">
<h1>Privacy</h1>
<p>This page explains what ${esc(site.name)} does with information you share with us when you look for work or hire staff.</p>
<h2>What we collect</h2>
<p>When you contact us on WhatsApp, by phone or by email, we receive what you choose to send: usually your name, phone number, CV and the job you're interested in.</p>
<p>This website does not use advertising trackers. It stores two small settings on your device (light or dark look, and language) so the site remembers them.</p>
<h2>Why we use it</h2>
<p>Only to find you a suitable job: to contact you, arrange interviews and share your CV with employers for roles you have applied for.</p>
<h2>How long we keep it</h2>
<p>We keep your details while we're helping you find work. Ask us at any time to see, correct or delete what we hold about you.</p>
<h2>Your rights</h2>
<p>Under Rwanda's law on the protection of personal data and privacy (Law No. 058/2021), you can ask to access, correct or delete your personal data, or object to how it is used. Email <a href="mailto:${site.email}">${site.email}</a>.</p>
<p class="muted">Last updated ${TODAY}.</p>
</article></div>`;
  return page({ pageId: 'privacy', canonical: '/privacy/', title: `Privacy — ${site.name}`, desc: `How ${site.name} handles the information you share with us.`, body });
}
function offlinePage() {
  const body = `<div class="wrap"><article class="prose"><h1 data-i18n="off.h">You're offline</h1><p data-i18n="off.p">Pages you opened before still work. Connect to the internet to see the latest jobs.</p><p><a class="btn btn-p" href="/" data-i18n="nav.home">Home</a></p></article></div>`;
  return page({ pageId: 'offline', canonical: '/offline.html', title: `Offline — ${site.name}`, desc: 'You are offline.', body });
}
function notFound() {
  const body = `<div class="wrap"><article class="prose"><h1>This page isn't here</h1><p>The job may have been filled, or the link is wrong. Here are the jobs that are open now.</p><p><a class="btn btn-p" href="/jobs/">See open jobs</a></p></article></div>`;
  return page({ pageId: '404', canonical: '/404.html', title: `Page not found — ${site.name}`, desc: 'Page not found.', body });
}

// ---------- build ----------
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(ROOT, 'public'), OUT);
const VERSION = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'public/site.css')) + fs.readFileSync(path.join(ROOT, 'public/app.js')) + JSON.stringify(jobs) + JSON.stringify(site)).digest('hex').slice(0, 10);
const pages = {
  'index.html': home(), 'jobs/index.html': jobsPage(), 'employers/index.html': employersPage(), 'contact/index.html': contactPage(),
  'privacy/index.html': privacyPage(), 'offline.html': offlinePage(), '404.html': notFound()
};
for (const j of jobs) pages[`jobs/${j.id}/index.html`] = jobPage(j);
for (const [rel, html] of Object.entries(pages)) write(rel, html);

// search engines
const urls = ['/', '/jobs/', '/employers/', '/contact/', '/privacy/', ...jobs.map(j => `/jobs/${j.id}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${site.url}${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);

// installable app
write('manifest.webmanifest', JSON.stringify({
  name: site.name, short_name: 'EliteJobs', description: 'Open jobs in Kigali. Apply in minutes.', id: '/', start_url: '/?source=app', scope: '/',
  display: 'standalone', background_color: '#F4F2FA', theme_color: '#5B489D', lang: 'en',
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ],
  shortcuts: [{ name: 'Open jobs', url: '/jobs/' }, { name: 'Contact', url: '/contact/' }]
}, null, 2));
// the service worker gets the build version, so each publish refreshes the cache
write('sw.js', fs.readFileSync(path.join(ROOT, 'src/sw.js'), 'utf8').replace('__VERSION__', VERSION).replace('__PRECACHE__', JSON.stringify(['/', '/jobs/', '/contact/', '/employers/', '/offline.html', `/site.css?v=${VERSION}`, `/app.js?v=${VERSION}`, '/fonts/Geist-Variable.woff2', '/img/logo.svg', '/img/logo-mark.svg'])));
// Cloudflare Pages: caching and security headers
write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Frame-Options: DENY\n  Strict-Transport-Security: max-age=31536000\n\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/sw.js\n  Cache-Control: no-cache\n`);
console.log(`Built ${Object.keys(pages).length} pages (version ${VERSION}) into dist/`);
