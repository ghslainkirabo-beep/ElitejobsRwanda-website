// My Elite — the signed-in world of Elite Jobs Rwanda.
// Signed in = you live here: your own top bar, five tabs (Today · For me · Journey · Alerts · Me), none of the public pages.
// Uses the helpers app.js shares on window.EJ (lang, $, $$, esc, buzz, acApi, acCache, store…). Every number shown comes from real records.
/* global EJ */
const { $, $$, esc, buzz, acApi, acCache } = window.EJ;
const ME_T = {
  en: {
    today: 'Today', 'for-me': 'For me', journey: 'Journey', alerts: 'Alerts', me: 'Me',
    menu: 'Account menu', signout: 'Sign out', lang: 'Language', theme: 'Light or dark', bell: 'Alerts', unread: '{n} new',
    loading: 'Getting your space ready…', offline: 'You are offline. This is what we last saw; it refreshes when you are back.',
    brand: 'My Elite', since: 'Member since {d}'
  },
  rw: {
    today: 'Uyu munsi', 'for-me': 'Ibinkwiye', journey: 'Urugendo', alerts: 'Imenyesha', me: 'Njye',
    menu: 'Ibikubiyemo bya konti', signout: 'Sohoka', lang: 'Ururimi', theme: 'Urumuri cyangwa umwijima', bell: 'Imenyesha', unread: '{n} bishya',
    loading: 'Turimo gutegura umwanya wawe…', offline: 'Nta murandasi ufite. Ibi ni ibyo twabonye ubushize; biravugururwa nugaruka.',
    brand: 'My Elite', since: 'Umunyamuryango kuva {d}'
  },
  fr: {
    today: 'Aujourd’hui', 'for-me': 'Pour moi', journey: 'Parcours', alerts: 'Alertes', me: 'Moi',
    menu: 'Menu du compte', signout: 'Se déconnecter', lang: 'Langue', theme: 'Clair ou sombre', bell: 'Alertes', unread: '{n} nouvelles',
    loading: 'Nous préparons votre espace…', offline: 'Vous êtes hors ligne. Voici ce que nous avons vu en dernier ; tout se met à jour à votre retour.',
    brand: 'My Elite', since: 'Membre depuis {d}'
  }
};
const meT = (k, o) => { let v = (ME_T[EJ.lang] || ME_T.en)[k]; if (v === undefined) v = ME_T.en[k]; if (typeof v === 'string') for (const [a, b] of Object.entries(o || {})) v = v.replace('{' + a + '}', b); return v };
const ME_TABS = ['today', 'for-me', 'journey', 'alerts', 'me'];
const ME_IC = {
  today: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
  'for-me': '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8.5 7V5.6A1.6 1.6 0 0 1 10.1 4h3.8a1.6 1.6 0 0 1 1.6 1.6V7"/><path d="m9.2 13.4 1.9 1.9 3.8-4"/></svg>',
  journey: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="5.5" r="2"/><path d="M7.5 18.5h6a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7h6"/></svg>',
  alerts: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  me: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>'
};

const ME = {
  D: null, tab: 'today', q: new URLSearchParams(location.search), root: null, offline: false, panels: {},
  // panels register here (later sections of this file); each returns HTML for its tab
  draw: {},
  init(root = document) {
    const box = $('[data-me-root]', root); if (!box || box.dataset.on) return; box.dataset.on = 1; ME.root = box;
    const qt = ME.q.get('tab'); const h = location.hash.slice(1);
    ME.tab = ME_TABS.includes(h) ? h : ME_TABS.includes(qt) ? qt : 'today';
    if (location.search) try { history.replaceState(null, '', location.pathname + '#' + ME.tab) } catch (e) {}
    ME.frame(); ME.load();
    addEventListener('hashchange', () => { const t = location.hash.slice(1); if (ME_TABS.includes(t) && t !== ME.tab) ME.show(t, false) });
    new MutationObserver(() => ME.frame()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    addEventListener('online', () => { ME.offline = false; ME.load() }); addEventListener('offline', () => { ME.offline = true; ME.paint() });
    box.addEventListener('click', ME.click);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') ME.menu(false) });
  },
  async load() {
    try { ME.D = await acApi('me'); ME.offline = false; try { localStorage.setItem('ej-me', JSON.stringify(ME.D)) } catch (e) {} }
    catch (e) {
      if (e.status === 401) { acCache(null); return location.replace((EJ.lang === 'en' ? '' : '/' + EJ.lang) + '/account/') }
      ME.offline = true; try { ME.D = ME.D || JSON.parse(localStorage.getItem('ej-me') || 'null') } catch (x) {}
    }
    ME.frame();
  },
  // the shell: top bar, tabs, panels
  frame() {
    const box = ME.root; if (!box) return;
    const u = ME.D && ME.D.user, first = u ? u.name.split(' ')[0] : '', ini = u ? (u.name.match(/\b\p{L}/gu) || ['?']).slice(0, 2).join('').toUpperCase() : '';
    const n = ME.unread ? ME.unread() : 0, i = ME_TABS.indexOf(ME.tab);
    box.innerHTML = `
    <header class="me-bar">
      <a class="me-brand" href="#today" data-tab-go="today"><img src="/img/logo.svg?v=g1" alt="" width="30" height="30"><span>${meT('brand')}</span></a>
      <div class="me-acts">
        <button class="me-ib me-bell" type="button" data-tab-go="alerts" aria-label="${esc(meT('bell'))}${n ? ' · ' + esc(meT('unread', { n })) : ''}">${ME_IC.alerts}${n ? `<b class="me-dot">${n > 9 ? '9+' : n}</b>` : ''}</button>
        <button class="me-av" type="button" data-me-avatar aria-haspopup="menu" aria-expanded="false" aria-label="${esc(meT('menu'))}"><span>${esc(ini || '·')}</span></button>
        <div class="me-menu" role="menu" data-me-menu hidden>
          <div class="me-menu-h"><b>${esc(u ? u.name : '')}</b><small>${esc(u ? u.phone : '')}</small></div>
          <button role="menuitem" type="button" data-lang-btn>${esc(meT('lang'))} <span class="me-k">${EJ.lang.toUpperCase()}</span></button>
          <button role="menuitem" type="button" data-theme-btn>${esc(meT('theme'))}</button>
          <button role="menuitem" type="button" class="me-out" data-me-signout>${esc(meT('signout'))}</button>
        </div>
      </div>
    </header>
    ${ME.offline ? `<p class="me-off" role="status">${esc(meT('offline'))}</p>` : ''}
    <nav class="me-tabs" data-me-tabs aria-label="${esc(meT('brand'))}" style="--i:${i}"><i class="me-drop" aria-hidden="true"></i>
      ${ME_TABS.map(t => `<button type="button" data-tab="${t}" ${t === ME.tab ? 'aria-current="page"' : ''}>${ME_IC[t]}<span>${esc(meT(t))}</span>${t === 'alerts' && n ? `<b class="me-dot">${n > 9 ? '9+' : n}</b>` : ''}</button>`).join('')}
    </nav>
    <div class="me-main">${ME_TABS.map(t => `<section class="me-panel" data-me-panel="${t}" aria-label="${esc(meT(t))}" ${t === ME.tab ? '' : 'hidden'}></section>`).join('')}</div>`;
    ME.paint();
  },
  paint() {
    const p = ME.root && $(`[data-me-panel="${ME.tab}"]`, ME.root); if (!p) return;
    const f = ME.draw[ME.tab];
    p.innerHTML = !ME.D ? `<div class="me-wait" role="status"><i></i><i></i><i></i><span>${esc(meT('loading'))}</span></div>` : f ? f(ME.D) : `<h1 class="me-h1">${esc(meT(ME.tab))}</h1>`;
    if (ME.after && ME.after[ME.tab]) ME.after[ME.tab](p);
  },
  show(t, push = true) {
    if (!ME_TABS.includes(t)) return;
    ME.tab = t; ME.menu(false);
    $$('[data-me-panel]', ME.root).forEach(s => { s.hidden = s.dataset.mePanel !== t });
    const nav = $('[data-me-tabs]', ME.root); nav.style.setProperty('--i', ME_TABS.indexOf(t));
    $$('[data-tab]', nav).forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (push && location.hash !== '#' + t) try { history.pushState(null, '', '#' + t) } catch (e) { location.hash = t }
    ME.paint(); scrollTo({ top: 0 }); buzz(6);
  },
  menu(open) {
    const m = ME.root && $('[data-me-menu]', ME.root), b = ME.root && $('[data-me-avatar]', ME.root); if (!m || !b) return;
    const on = open === undefined ? m.hidden : open; m.hidden = !on; b.setAttribute('aria-expanded', on);
    if (on) { const f = $('[role=menuitem]', m); f && f.focus() }
  },
  async signout() {
    buzz(8); try { await acApi('logout', {}) } catch (e) {}
    acCache(null); try { localStorage.removeItem('ej-me') } catch (e) {}
    location.replace(EJ.lang === 'en' ? '/' : '/' + EJ.lang + '/');
  },
  click(e) {
    const t = e.target.closest('[data-tab]'); if (t && t.closest('[data-me-tabs]')) return ME.show(t.dataset.tab);
    const g = e.target.closest('[data-tab-go]'); if (g) { e.preventDefault(); return ME.show(g.dataset.tabGo) }
    if (e.target.closest('[data-me-avatar]')) return ME.menu();
    if (e.target.closest('[data-me-signout]')) return ME.signout();
    if (!e.target.closest('[data-me-menu]')) ME.menu(false);
  }
};
window.ME = ME;
ME.init(document);
