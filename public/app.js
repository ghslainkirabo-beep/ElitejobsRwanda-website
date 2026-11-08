/* Elite Jobs Rwanda — the app layer.
   Makes the site feel like an app: instant page changes with a "magic move" (SPA),
   installable and offline (PWA), language and theme switches, WhatsApp sheets. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const S = window.SITE || { whatsapp: [], phones: [], email: '' };
const store = { get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p) } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------- languages: English first; Kinyarwanda and French ----------------
// Kinyarwanda and French texts should be checked by a native speaker before launch.
const T = {
  rw: {
    skip: 'Jya ku bikubiyemo', theme: 'Urumuri cyangwa umwijima', 'nav.home': 'Ahabanza', 'nav.jobs': 'Akazi', 'nav.employers': 'Ku bakoresha', 'nav.contact': 'Twandikire', 'nav.privacy': 'Ibanga',
    'cta.wa': 'Tuvugane kuri WhatsApp', 'cta.waapply': 'Saba kuri WhatsApp', apply: 'Saba', all: 'Byose', close: 'Funga', install: 'Shyira porogaramu muri telefoni',
    'hero.h': 'Bona akazi kawe gakurikira i Kigali.', 'hero.p': 'Dushakira abantu akazi mu mahoteli, za resitora, ibiro n’ibigo by’ubwikorezi i Kigali. Hitamo umwanya, utwandikire kuri WhatsApp, ibindi tubikurikirane.',
    'hero.jobs': 'Reba imyanya ihari', 'facts.roles': 'imyanya ifunguye', 'facts.areas': 'ibice by’akazi', 'facts.where': 'n’ahandi mu Rwanda',
    'jobs.h': 'Imyanya ifunguye', 'jobs.p': 'Imyanya yose iri hano irakinguye ubu. Kanda ku mwanya urebe ibyo usabwa n’uko wasaba.', 'jobs.none': 'Nta mwanya uhuye n’ibyo washakishije. Gerageza irindi jambo, cyangwa utwandikire kuri WhatsApp utubwire icyo ushaka.',
    'match.h': 'Ntuzi umwanya ukubereye?', 'match.p': 'Hitamo icyo ushoboye cyane, tukwereke imyanya wahera ho.', 'match.a': 'Kwakira abakiriya', 'match.as': 'Amahoteli, utubari, za resitora', 'match.b': 'Imibare na mudasobwa', 'match.bs': 'Kwakira amafaranga, inyandiko, kwakira abantu', 'match.c': 'Kuyobora itsinda', 'match.cs': 'Amatsinda y’akazi', 'match.d': 'Akazi ko kugenda', 'match.ds': 'Gutwara imodoka no gucuruza', 'match.r': 'Imyanya yo kureba mbere:',
    'how.h': 'Uko gusaba bikorwa', 'how.1': 'Hitamo umwanya', 'how.1p': 'Reba imyanya ifunguye uhitemo ukubereye.', 'how.2': 'Twandikire', 'how.2p': 'Kanda “Saba”. WhatsApp ifunguka ubutumwa bwawe bwanditse. Ushobora no kuduhamagara.', 'how.3': 'Ohereza CV utangire', 'how.3p': 'Tugusaba CV, tugategura ikiganiro cy’akazi, tukaguhuza n’umukoresha.',
    'emp.h': 'Mukeneye abakozi? Tubwire abo mushaka.', 'emp.1': 'Abakozi bo mu tubari, resitora, amahoteli, ibiro, abacuruzi n’abashoferi', 'emp.2': 'Dushaka abakandida, tukabagenzura, tukaboherereza abatoranyijwe', 'emp.3': 'Umuntu umwe cyangwa itsinda ryose, i Kigali no mu Rwanda hose', 'emp.wa': 'Saba abakozi kuri WhatsApp', 'emp.mail': 'Twandikire kuri email',
    'c.h': 'Tuvugane', 'c.p': 'Twandikire, uduhamagare cyangwa utwoherereze email. Dusubiza mu masaha y’akazi, kuva ku wa mbere kugeza ku wa gatandatu.', 'c.call': 'Hamagara', 'c.email': 'Ohereza CV kuri email', 'c.cv': 'Ohereza CV kuri email',
    'job.what': 'Akazi', 'job.need': 'Ibyo usabwa', 'job.more': 'Indi myanya isa nawo', 'job.apply': 'Saba uyu mwanya', 'job.applyp': 'WhatsApp ifunguka ubutumwa bwawe bwiteguye. Hanyuma wohereze CV yawe.',
    'off.h': 'Nta interineti ufite', 'off.p': 'Impapuro wafunguye mbere ziracyakora. Jya kuri interineti urebe imyanya mishya.',
    'sheet.wa': 'Hitamo nimero ya WhatsApp', 'sheet.call': 'Hitamo nimero yo guhamagara'
  },
  fr: {
    skip: 'Aller au contenu', theme: 'Clair ou sombre', 'nav.home': 'Accueil', 'nav.jobs': 'Emplois', 'nav.employers': 'Employeurs', 'nav.contact': 'Contact', 'nav.privacy': 'Confidentialité',
    'cta.wa': 'Discuter sur WhatsApp', 'cta.waapply': 'Postuler sur WhatsApp', apply: 'Postuler', all: 'Tout', close: 'Fermer', install: 'Installer l’application',
    'hero.h': 'Trouvez votre prochain emploi à Kigali.', 'hero.p': 'Nous plaçons des personnes dans des hôtels, restaurants, bureaux et entreprises de transport à Kigali. Choisissez un poste, écrivez-nous sur WhatsApp, et nous nous occupons du reste.',
    'hero.jobs': 'Voir les offres', 'facts.roles': 'postes ouverts', 'facts.areas': 'domaines', 'facts.where': 'et partout au Rwanda',
    'jobs.h': 'Offres d’emploi', 'jobs.p': 'Tous ces postes sont ouverts maintenant. Touchez-en un pour voir le travail et comment postuler.', 'jobs.none': 'Aucune offre ne correspond. Essayez un autre mot, ou écrivez-nous sur WhatsApp pour nous dire ce que vous cherchez.',
    'match.h': 'Vous ne savez pas quel poste vous convient ?', 'match.p': 'Choisissez ce que vous faites le mieux, nous vous montrons les postes à regarder en premier.', 'match.a': 'S’occuper des clients', 'match.as': 'Hôtels, bars, restaurants', 'match.b': 'Chiffres et ordinateurs', 'match.bs': 'Caisse, saisie, accueil', 'match.c': 'Diriger une équipe', 'match.cs': 'Équipes et services', 'match.d': 'Être en mouvement', 'match.ds': 'Conduite et vente', 'match.r': 'Postes à regarder en premier :',
    'how.h': 'Comment postuler', 'how.1': 'Choisissez un poste', 'how.1p': 'Parcourez les offres et choisissez celle qui vous convient.', 'how.2': 'Écrivez-nous', 'how.2p': 'Touchez Postuler. WhatsApp s’ouvre avec votre message déjà écrit. Vous pouvez aussi nous appeler.', 'how.3': 'Envoyez votre CV et commencez', 'how.3p': 'Nous vous demandons votre CV, organisons un entretien et vous mettons en contact avec l’employeur.',
    'emp.h': 'Besoin de personnel ? Dites-nous qui vous cherchez.', 'emp.1': 'Personnel de bar, restaurant, hôtel, bureau, vente et chauffeurs', 'emp.2': 'Nous trouvons et vérifions les candidats, puis vous envoyons une sélection', 'emp.3': 'Une personne ou une équipe entière, à Kigali et dans tout le Rwanda', 'emp.wa': 'Demander du personnel sur WhatsApp', 'emp.mail': 'Nous écrire',
    'c.h': 'Parlons-en', 'c.p': 'Écrivez, appelez ou envoyez un e-mail. Nous répondons aux heures de bureau, du lundi au samedi.', 'c.call': 'Appeler', 'c.email': 'Envoyer votre CV', 'c.cv': 'Envoyer votre CV',
    'job.what': 'Le poste', 'job.need': 'Ce qu’il faut', 'job.more': 'Postes similaires', 'job.apply': 'Postuler à ce poste', 'job.applyp': 'WhatsApp s’ouvre avec votre message prêt. Envoyez ensuite votre CV.',
    'off.h': 'Vous êtes hors ligne', 'off.p': 'Les pages déjà ouvertes fonctionnent. Connectez-vous pour voir les dernières offres.',
    'sheet.wa': 'Choisissez un numéro WhatsApp', 'sheet.call': 'Choisissez un numéro à appeler'
  }
};
const EN = { 'sheet.wa': 'Choose a WhatsApp number', 'sheet.call': 'Choose a number to call', 'match.r': 'Roles to look at first:', close: 'Close' };
const LANGS = ['en', 'rw', 'fr'];
let lang = LANGS.includes(store.get('ej-lang')) ? store.get('ej-lang') : 'en';
const t = k => (lang !== 'en' && T[lang][k]) || EN[k] || k;
function applyLang(root = document) {
  document.documentElement.lang = lang === 'rw' ? 'rw' : lang;
  $$('[data-i18n]', root).forEach(el => {
    if (el.dataset.en == null) el.dataset.en = el.textContent;
    const k = el.dataset.i18n; el.textContent = lang === 'en' ? el.dataset.en : (T[lang][k] || el.dataset.en);
  });
  $$('[data-lang-btn]').forEach(b => b.textContent = lang.toUpperCase());
}

// ---------------- theme ----------------
function toggleTheme() {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  const go = () => { document.documentElement.dataset.theme = next; store.set('ej-theme', next) };
  document.startViewTransition && !reduce ? document.startViewTransition(go) : go();
}

// ---------------- sheet: choose a number ----------------
const waText = title => title ? `Hello Elite Jobs Rwanda, I would like to apply for the ${title} position.` : 'Hello Elite Jobs Rwanda, I am reaching out about job opportunities.';
const WA_ICON = '<svg viewBox="0 0 24 24" fill="#1C9B5F" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z"/></svg>';
const PH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 7 7L16 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>';
let lastFocus = null;
function openSheet(title, items) {
  const sh = $('#sheet'); if (!sh) return;
  lastFocus = document.activeElement;
  $('#sheet-t').textContent = title;
  $('#sheet-list').innerHTML = items.map(i => i.href ? `<a class="opt" href="${esc(i.href)}" ${i.ext ? 'target="_blank" rel="noopener"' : ''}><span>${esc(i.label)}</span>${i.icon}</a>` : `<div class="opt"><span>${esc(i.label)}</span></div>`).join('');
  sh.classList.add('on'); sh.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = $('a.opt', sh) || $('.close', sh); f && f.focus() }, 30);
}
function closeSheet() {
  const sh = $('#sheet'); if (!sh || !sh.classList.contains('on')) return;
  sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  lastFocus && lastFocus.focus && lastFocus.focus();
}
function whatsapp(text) {
  const items = S.whatsapp.map(n => ({ label: n.display, href: `https://wa.me/${n.raw}?text=${encodeURIComponent(text)}`, ext: true, icon: WA_ICON }));
  items.length === 1 ? window.open(items[0].href, '_blank', 'noopener') : openSheet(t('sheet.wa'), items);
}
function call() { openSheet(t('sheet.call'), S.phones.map(n => ({ label: n.display, href: `tel:${n.raw}`, icon: PH_ICON }))) }

// ---------------- jobs: filter and search ----------------
function initJobs(root) {
  const grid = $('[data-grid]', root); if (!grid || !$('[data-search]', root)) return;
  let cat = 'all', q = '';
  const run = () => {
    let n = 0;
    $$('.job', grid).forEach(c => { const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || c.dataset.text.includes(q)); c.hidden = !ok; if (ok) n++ });
    const e = $('[data-empty]', root); if (e) e.hidden = n > 0;
  };
  $$('[data-filter]', root).forEach(b => b.addEventListener('click', () => {
    buzz(); cat = b.dataset.filter;
    $$('[data-filter]', root).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    document.startViewTransition && !reduce ? document.startViewTransition(run) : run();
  }));
  $('[data-search]', root).addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); run() });
}

// ---------------- match finder ----------------
function initMatch(root) {
  const res = $('[data-result]', root); if (!res) return;
  const titles = Object.fromEntries($$('.job', root).map(c => { const a = $('h3 a', c); return [a.getAttribute('href').split('/')[2], a.textContent] }));
  $$('[data-pick]', root).forEach(b => b.addEventListener('click', () => {
    buzz(10);
    $$('[data-pick]', root).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const ids = b.dataset.pick.split(',').filter(id => titles[id]);
    res.innerHTML = `<span style="font-weight:600;margin-right:4px">${esc(t('match.r'))}</span>` + ids.map(id => `<a class="role" href="/jobs/${id}/">${esc(titles[id])}</a>`).join('');
    res.classList.remove('on'); void res.offsetWidth; res.classList.add('on');
  }));
}

// ---------------- how it works: steps light up as you scroll ----------------
function initSteps(root) {
  const steps = $$('[data-step]', root); if (!steps.length) return;
  const msgs = $$('.msg', root);
  const show = i => { steps.forEach((s, k) => s.classList.toggle('on', k <= i)); msgs.forEach(m => m.classList.toggle('show', +m.dataset.m <= i)) };
  if (reduce || !('IntersectionObserver' in window)) return show(2);
  show(0);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(+e.target.dataset.step) }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => io.observe(s));
}

function initPage(root = document) { initJobs(root); initMatch(root); initSteps(root); applyLang(root); markNav() }
function markNav() {
  const p = location.pathname;
  $$('.nav-links a').forEach(a => { const h = a.getAttribute('href'); (h !== '/' && p.startsWith(h)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current') });
}

// ---------------- app-like navigation (SPA) with magic move ----------------
const cache = new Map();
const same = a => a && a.origin === location.origin && !a.hasAttribute('download') && a.target !== '_blank' && !/\.(xml|txt|png|jpg|svg|pdf|webmanifest)$/.test(a.pathname);
async function fetchPage(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url, { credentials: 'same-origin' }).then(r => { if (!r.ok && r.status !== 404) throw new Error(r.status); return r.text() });
  cache.set(url, p); p.catch(() => cache.delete(url)); return p;
}
async function go(url, push = true) {
  let html;
  try { html = await fetchPage(url) } catch (e) { location.href = url; return }
  const doc = new DOMParser().parseFromString(html, 'text/html'), nm = $('main', doc);
  if (!nm) { location.href = url; return }
  const swap = () => {
    document.title = doc.title;
    ['description'].forEach(n => { const a = $(`meta[name="${n}"]`), b = $(`meta[name="${n}"]`, doc); a && b && a.setAttribute('content', b.content) });
    const c1 = $('link[rel=canonical]'), c2 = $('link[rel=canonical]', doc); c1 && c2 && (c1.href = c2.href);
    $$('script[type="application/ld+json"]').forEach(s => s.remove());
    $$('script[type="application/ld+json"]', doc).forEach(s => document.head.append(s.cloneNode(true)));
    document.body.className = doc.body.className;
    $('main').replaceWith(document.adoptNode(nm));
    if (push) history.pushState({}, '', url);
    const h = new URL(url, location.href).hash;
    if (h && $(h)) $(h).scrollIntoView(); else window.scrollTo(0, 0);
    initPage($('main'));
  };
  closeDrawer();
  if (document.startViewTransition && !reduce) await document.startViewTransition(swap).finished.catch(() => {}); else swap();
  $('main').setAttribute('tabindex', '-1'); $('main').focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]');
  if (a && same(a)) {
    if (a.pathname === location.pathname && a.hash) return; // in-page jump
    e.preventDefault(); buzz(); go(a.href);
  }
});
addEventListener('popstate', () => go(location.href, false));
// prefetch on hover / first touch so pages appear instantly
const pre = e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && same(a) && a.pathname !== location.pathname) fetchPage(a.href).catch(() => {}) };
document.addEventListener('pointerover', pre, { passive: true });
document.addEventListener('touchstart', pre, { passive: true });

// ---------------- global buttons ----------------
function closeDrawer() { const d = $('#drawer'); if (d && d.classList.contains('on')) { d.classList.remove('on'); const m = $('[data-menu]'); m && m.setAttribute('aria-expanded', 'false') } }
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-close]'); if (!b) return;
  if (b.matches('[data-wa]')) { buzz(10); return whatsapp(waText(b.dataset.wa)) }
  if (b.matches('[data-wa-text]')) { buzz(10); return whatsapp(b.dataset.waText) }
  if (b.matches('[data-call]')) { buzz(); return call() }
  if (b.matches('[data-theme-btn]')) { buzz(); return toggleTheme() }
  if (b.matches('[data-lang-btn]')) { buzz(); lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]; store.set('ej-lang', lang); return applyLang() }
  if (b.matches('[data-menu]')) { const d = $('#drawer'), on = !d.classList.contains('on'); d.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); if (on) $('a', d).focus(); return }
  if (b.matches('[data-close]')) { closeSheet(); closeDrawer() }
  if (b.matches('[data-install]')) return install();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closeDrawer() } });

// ---------------- installable app (PWA) ----------------
let deferred = null;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $$('[data-install]').forEach(b => b.classList.add('on')) });
if (isIOS && !standalone) $$('[data-install]').forEach(b => b.classList.add('on'));
async function install() {
  if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; $$('[data-install]').forEach(b => b.classList.remove('on')); return }
  if (isIOS) openSheet('Install EliteJobs', [{ label: '1. Tap the Share button' }, { label: '2. Choose “Add to Home Screen”' }]);
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 3200) }
if ('serviceWorker' in navigator && window.isSecureContext) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  addEventListener('offline', () => toast(lang === 'en' ? 'You’re offline. Pages you opened still work.' : t('off.h')));
}

initPage();
})();
