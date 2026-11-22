// My Elite — the signed-in world of Elite Jobs Rwanda.
// Signed in = you live here: your own top bar, five tabs (Today · For me · Journey · Alerts · Me), none of the public pages.
// Uses the helpers app.js shares on window.EJ (lang, $, $$, esc, buzz, acApi, acCache, store…). Every number shown comes from real records.
/* global EJ */
const { $, $$, esc, buzz, acApi, acCache } = window.EJ, EJ = window.EJ;
const ME_T = {
  en: {
    today: 'Today', 'for-me': 'For me', journey: 'Journey', alerts: 'Alerts', me: 'Me',
    menu: 'Account menu', signout: 'Sign out', lang: 'Language', theme: 'Light or dark', bell: 'Alerts', unread: '{n} new',
    loading: 'Getting your space ready…', offline: 'You are offline. This is what we last saw; it refreshes when you are back.',
    brand: 'My Elite', since: 'Member since {d}',
    hello_m: 'Good morning, {n}', hello_a: 'Good afternoon, {n}', hello_e: 'Good evening, {n}',
    new_1: '1 new job fits you since your last visit', new_n: '{n} new jobs fit you since your last visit', new_0: 'No new jobs since your last visit. They appear here the moment they open.', new_first: 'Welcome. Jobs that fit you will be counted here each time you come back.',
    see_jobs: 'See jobs for me', work_h: 'Tell us the work you want', work_p: 'Choose your work once. From then on only jobs that fit you appear here, in Rwanda and abroad.', work_go: 'Choose my work',
    ready: 'Your profile is {n}% ready', ready_done: 'Your profile is complete', next_go: 'Do it now',
    nx_phone: 'Add your phone number', nx_fields: 'Choose your work', nx_district: 'Say where you live', nx_shift: 'Say when you can work', nx_start: 'Say when you can start', nx_exp: 'Add your experience', nx_edu: 'Add your education', nx_langs: 'Add the languages you speak', nx_email: 'Add your email, for password help', nx_cv: 'Add your CV — employers ask for it first',
    latest: 'Your latest application', no_apps: 'No application yet. When you apply, you follow it here.', s0: 'Sent', s1: 'Call', s2: 'Interview', s3: 'Result', s4: 'Placed', closed: 'Closed',
    abroad_h: 'Your Abroad plan', abroad_go: 'See jobs abroad',
    fm_h: 'Jobs that fit you', fm_p: 'Open now, chosen from the work you picked.', fm_none: 'Nothing fits right now. New jobs appear here first.',
    f_all: 'All', f_rw: 'In Rwanda', f_ab: 'Abroad', f_saved: 'Saved', saved_none: 'No saved jobs yet. Tap the heart on a job to keep it here.',
    why_role: 'Your work: {r}', why_field: 'In your field', why_near: 'Near you', chk_cv: 'Add your CV', urgent: 'Urgent', open: 'See and apply',
    j_h: 'Your journey', j_p: 'Every application you sent, and where it is now. Our team updates each step.', j_none: 'Nothing sent yet. Applications you send appear here, and move as our team works on them.', j_find: 'Find jobs for me',
    j_sent: 'Sent {d}', j_upd: 'Our team updated it {d}', j_win: 'You got the job. Congratulations!', k_urgent: 'Urgent job', k_abroad: 'Job abroad', k_open: 'Open job', k_ask: 'Abroad request',
    a_h: 'Alerts', a_p: 'Only what changed for you. Nothing else.', a_none: 'All caught up. New jobs that fit you and news on your applications appear here.', a_read: 'Mark all as read',
    a_job: 'New job for you: {t}', a_step: '{t}: {s}', a_plan: 'Your plan ends {d}', a_set: 'What to tell me', al_new: 'New jobs that fit me', al_step: 'News on my applications', al_plan: 'My plan ending', al_mail: 'Also by email', soon: 'Coming soon'
  },
  rw: {
    today: 'Uyu munsi', 'for-me': 'Ibinkwiye', journey: 'Urugendo', alerts: 'Imenyesha', me: 'Njye',
    menu: 'Ibikubiyemo bya konti', signout: 'Sohoka', lang: 'Ururimi', theme: 'Urumuri cyangwa umwijima', bell: 'Imenyesha', unread: '{n} bishya',
    loading: 'Turimo gutegura umwanya wawe…', offline: 'Nta murandasi ufite. Ibi ni ibyo twabonye ubushize; biravugururwa nugaruka.',
    brand: 'My Elite', since: 'Umunyamuryango kuva {d}',
    hello_m: 'Mwaramutse, {n}', hello_a: 'Mwiriwe, {n}', hello_e: 'Mwiriwe, {n}',
    new_1: 'Akazi 1 gashya kagukwiye kuva uheruka hano', new_n: 'Akazi {n} gashya kagukwiye kuva uheruka hano', new_0: 'Nta kazi gashya kuva uheruka hano. Kazagaragara hano kakimara gufungura.', new_first: 'Murakaza neza. Buri uko ugarutse, tuzabara hano akazi gashya kagukwiye.',
    see_jobs: 'Reba akazi kanjye', work_h: 'Tubwire akazi ushaka', work_p: 'Hitamo akazi rimwe. Kuva ubwo, akazi kagukwiye gusa ni ko kazagaragara hano, mu Rwanda no mu mahanga.', work_go: 'Hitamo akazi kanjye',
    ready: 'Umwirondoro wawe wuzuye ku {n}%', ready_done: 'Umwirondoro wawe wuzuye', next_go: 'Bikore ubu',
    nx_phone: 'Ongeraho nimero ya telefoni', nx_fields: 'Hitamo akazi kawe', nx_district: 'Vuga aho utuye', nx_shift: 'Vuga igihe ushobora gukora', nx_start: 'Vuga igihe ushobora gutangira', nx_exp: 'Ongeraho uburambe bwawe', nx_edu: 'Ongeraho amashuri wize', nx_langs: 'Ongeraho indimi uvuga', nx_email: 'Ongeraho email yawe, igufasha ku ijambo ry’ibanga', nx_cv: 'Ongeraho CV yawe — abakoresha bayibanza kuyibaza',
    latest: 'Ubusabe bwawe buheruka', no_apps: 'Nta busabe uratanga. Nusaba akazi, uzabukurikirana hano.', s0: 'Byoherejwe', s1: 'Guhamagarwa', s2: 'Ikiganiro', s3: 'Igisubizo', s4: 'Wabonye akazi', closed: 'Byarangiye',
    abroad_h: 'Gahunda yawe yo mu mahanga', abroad_go: 'Reba akazi ko mu mahanga',
    fm_h: 'Akazi kagukwiye', fm_p: 'Kafunguye ubu, gahuye n’akazi wahisemo.', fm_none: 'Nta kazi kagukwiye ubu. Akazi gashya kagaragara hano mbere.',
    f_all: 'Byose', f_rw: 'Mu Rwanda', f_ab: 'Mu mahanga', f_saved: 'Byabitswe', saved_none: 'Nta kazi urabika. Kanda umutima ku kazi kugira ngo kagume hano.',
    why_role: 'Akazi kawe: {r}', why_field: 'Mu cyiciro cyawe', why_near: 'Hafi yawe', chk_cv: 'Ongeraho CV', urgent: 'Byihutirwa', open: 'Reba kandi usabe',
    j_h: 'Urugendo rwawe', j_p: 'Ubusabe bwose wohereje, n’aho bugeze ubu. Ikipe yacu ivugurura buri ntambwe.', j_none: 'Nta cyo uroherereza. Ubusabe wohereje buzagaragara hano, bugende uko ikipe yacu ibukoraho.', j_find: 'Shaka akazi kanjye',
    j_sent: 'Byoherejwe {d}', j_upd: 'Ikipe yacu yabuvuguruye {d}', j_win: 'Wabonye akazi. Turakwishimiye!', k_urgent: 'Akazi kihutirwa', k_abroad: 'Akazi ko mu mahanga', k_open: 'Akazi gafunguye', k_ask: 'Icyifuzo cyo mu mahanga',
    a_h: 'Imenyesha', a_p: 'Ibyakuvuguruye gusa. Nta kindi.', a_none: 'Nta gishya. Akazi gashya kagukwiye n’amakuru ku busabe bwawe bizagaragara hano.', a_read: 'Byose byasomwe',
    a_job: 'Akazi gashya kagukwiye: {t}', a_step: '{t}: {s}', a_plan: 'Gahunda yawe irangira {d}', a_set: 'Icyo nshaka kumenyeshwa', al_new: 'Akazi gashya kankwiye', al_step: 'Amakuru ku busabe bwanjye', al_plan: 'Irangira rya gahunda yanjye', al_mail: 'No kuri email', soon: 'Biraje vuba'
  },
  fr: {
    today: 'Aujourd’hui', 'for-me': 'Pour moi', journey: 'Parcours', alerts: 'Alertes', me: 'Moi',
    menu: 'Menu du compte', signout: 'Se déconnecter', lang: 'Langue', theme: 'Clair ou sombre', bell: 'Alertes', unread: '{n} nouvelles',
    loading: 'Nous préparons votre espace…', offline: 'Vous êtes hors ligne. Voici ce que nous avons vu en dernier ; tout se met à jour à votre retour.',
    brand: 'My Elite', since: 'Membre depuis {d}',
    hello_m: 'Bonjour, {n}', hello_a: 'Bonjour, {n}', hello_e: 'Bonsoir, {n}',
    new_1: '1 nouvelle offre pour vous depuis votre dernière visite', new_n: '{n} nouvelles offres pour vous depuis votre dernière visite', new_0: 'Aucune nouvelle offre depuis votre dernière visite. Elles apparaissent ici dès leur ouverture.', new_first: 'Bienvenue. À chaque retour, nous compterons ici les nouvelles offres qui vous conviennent.',
    see_jobs: 'Voir mes offres', work_h: 'Dites-nous le travail que vous voulez', work_p: 'Choisissez votre travail une fois. Ensuite, seules les offres qui vous conviennent apparaissent ici, au Rwanda et à l’étranger.', work_go: 'Choisir mon travail',
    ready: 'Votre profil est prêt à {n} %', ready_done: 'Votre profil est complet', next_go: 'Le faire maintenant',
    nx_phone: 'Ajoutez votre numéro', nx_fields: 'Choisissez votre travail', nx_district: 'Dites où vous habitez', nx_shift: 'Dites quand vous pouvez travailler', nx_start: 'Dites quand vous pouvez commencer', nx_exp: 'Ajoutez votre expérience', nx_edu: 'Ajoutez vos études', nx_langs: 'Ajoutez les langues que vous parlez', nx_email: 'Ajoutez votre e-mail, pour l’aide au mot de passe', nx_cv: 'Ajoutez votre CV — les employeurs le demandent en premier',
    latest: 'Votre dernière candidature', no_apps: 'Aucune candidature pour l’instant. Quand vous postulez, vous la suivez ici.', s0: 'Envoyée', s1: 'Appel', s2: 'Entretien', s3: 'Résultat', s4: 'Embauché(e)', closed: 'Terminée',
    abroad_h: 'Votre projet à l’étranger', abroad_go: 'Voir les offres à l’étranger',
    fm_h: 'Les offres pour vous', fm_p: 'Ouvertes maintenant, selon le travail choisi.', fm_none: 'Rien ne correspond pour l’instant. Les nouvelles offres apparaissent ici en premier.',
    f_all: 'Toutes', f_rw: 'Au Rwanda', f_ab: 'À l’étranger', f_saved: 'Enregistrées', saved_none: 'Aucune offre enregistrée. Touchez le cœur d’une offre pour la garder ici.',
    why_role: 'Votre travail : {r}', why_field: 'Dans votre domaine', why_near: 'Près de chez vous', chk_cv: 'Ajoutez votre CV', urgent: 'Urgent', open: 'Voir et postuler',
    j_h: 'Votre parcours', j_p: 'Chaque candidature envoyée, et où elle en est. Notre équipe met à jour chaque étape.', j_none: 'Rien d’envoyé pour l’instant. Vos candidatures apparaîtront ici et avanceront avec le travail de notre équipe.', j_find: 'Trouver mes offres',
    j_sent: 'Envoyée {d}', j_upd: 'Mise à jour par notre équipe {d}', j_win: 'Vous avez le poste. Félicitations !', k_urgent: 'Offre urgente', k_abroad: 'Offre à l’étranger', k_open: 'Offre ouverte', k_ask: 'Demande à l’étranger',
    a_h: 'Alertes', a_p: 'Seulement ce qui a changé pour vous.', a_none: 'Vous êtes à jour. Les nouvelles offres pour vous et les nouvelles de vos candidatures apparaîtront ici.', a_read: 'Tout marquer comme lu',
    a_job: 'Nouvelle offre pour vous : {t}', a_step: '{t} : {s}', a_plan: 'Votre forfait se termine {d}', a_set: 'Ce que je veux savoir', al_new: 'Nouvelles offres pour moi', al_step: 'Nouvelles de mes candidatures', al_plan: 'Fin de mon forfait', al_mail: 'Aussi par e-mail', soon: 'Bientôt'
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
  D: null, J: null, ready: false, where: '', tab: 'today', q: new URLSearchParams(location.search), root: null, offline: false, panels: {},
  // panels register here (later sections of this file); each returns HTML for its tab
  draw: {},
  init(root = document) {
    const box = $('[data-me-root]', root); if (!box || box.dataset.on) return; box.dataset.on = 1; ME.root = box;
    const qt = ME.q.get('tab'); const h = location.hash.slice(1); ME.where = ME.q.get('saved') ? 'saved' : ME.q.get('where') === 'abroad' ? 'abroad' : '';
    ME.tab = ME_TABS.includes(h) ? h : ME_TABS.includes(qt) ? qt : 'today';
    if (location.search) try { history.replaceState(null, '', location.pathname + '#' + ME.tab) } catch (e) {}
    ME.frame(); ME.load();
    addEventListener('hashchange', () => { const t = location.hash.slice(1); if (ME_TABS.includes(t) && t !== ME.tab) ME.show(t, false) });
    new MutationObserver(() => ME.frame()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    addEventListener('online', () => { ME.offline = false; ME.load() }); addEventListener('offline', () => { ME.offline = true; ME.frame() });
    box.addEventListener('click', ME.click);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') ME.menu(false) });
  },
  async load() {
    try { ME.D = await acApi('me'); ME.offline = false; try { localStorage.setItem('ej-me', JSON.stringify(ME.D)) } catch (e) {}
      if (ME.prevSeen === undefined) { ME.prevSeen = Number((ME.D.profile || {}).seen) || 0; acApi('profile', { seen: String(Date.now()) }).catch(() => {}) }
      ME.frame();
      const [m, , j] = await Promise.all([EJ.matchData().catch(() => null), EJ.loadUrgent().catch(() => null), acApi('journey').catch(() => null)]);
      if (m) window.__EJMATCH = m; if (j) ME.J = j.items; ME.ready = true; try { localStorage.setItem('ej-me-j', JSON.stringify(ME.J || [])) } catch (e) {}
    }
    catch (e) {
      if (e.status === 401) { acCache(null); return location.replace((EJ.lang === 'en' ? '' : '/' + EJ.lang) + '/account/') }
      ME.offline = true; try { ME.D = ME.D || JSON.parse(localStorage.getItem('ej-me') || 'null'); ME.J = ME.J || JSON.parse(localStorage.getItem('ej-me-j') || 'null') } catch (x) {} ME.ready = true;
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
    if (ME.more && ME.more(e)) return;
    if (ME.more2 && (e.target.closest('[data-me-readall]') || e.target.closest('[data-me-al]'))) return ME.more2(e);
    const t = e.target.closest('[data-tab]'); if (t && t.closest('[data-me-tabs]')) return ME.show(t.dataset.tab);
    const g = e.target.closest('[data-tab-go]'); if (g) { e.preventDefault(); return ME.show(g.dataset.tabGo) }
    if (e.target.closest('[data-me-avatar]')) return ME.menu();
    if (e.target.closest('[data-me-signout]')) return ME.signout();
    if (!e.target.closest('[data-me-menu]')) ME.menu(false);
  }
};
// ---------------- matching: only jobs that fit the work this person chose ----------------
const meList = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
const meNorm = s => String(s || '').toLowerCase();
function meJobs(D) {
  const P = D.profile || {}, fs = meList(P.fields), rs = meList(P.roles), M = window.__EJMATCH || { fields: [] };
  if (!fs.length && !rs.length) return null;
  const myFields = M.fields.filter(f => fs.includes(f.s));
  const words = [...new Set(rs.map(meNorm).concat(myFields.flatMap(f => (f.r || []).concat(f.j.map(j => j.t))).map(meNorm)))].filter(w => w.length > 2);
  const roleOf = t => rs.find(r => meNorm(t).includes(meNorm(r)) || meNorm(r).includes(meNorm(t)));
  const fits = hay => words.some(w => hay.includes(w) || w.split(' ').some(x => x.length > 3 && hay.includes(x)));
  const near = place => P.district && meNorm(place).includes(meNorm(P.district));
  const out = [], u = D.user || {}, gender = P.gender;
  const U = EJ.urgent;
  for (const [kind, list] of [['urgent', U.rw], ['abroad', U.abroad]]) for (const p of list) {
    const titles = [p.title, ...(p.positions || []).map(x => typeof x === 'string' ? x : (x.t || x.title || ''))], hay = meNorm(titles.join(' '));
    if (!fits(hay)) continue;
    const rules = p.rules || {}; if (gender && rules.gender && rules.gender !== 'any' && rules.gender !== gender) continue;
    const place = (p.meta && p.meta.loc) || p.place || (kind === 'abroad' ? '' : 'Kigali'), role = titles.map(roleOf).find(Boolean);
    const why = [role ? meT('why_role', { r: role }) : meT('why_field')]; if (kind === 'urgent' && near(place)) why.push(meT('why_near'));
    if (kind === 'abroad') why.push(EJ.ctryName(p.country));
    out.push({ kind, id: p.id, title: p.title, place: kind === 'abroad' ? [place, EJ.ctryName(p.country)].filter(Boolean).join(', ') : place, created: p.created || 0, why, check: rules.cv && !u.cv ? [meT('chk_cv')] : [] });
  }
  const inField = new Set(myFields.flatMap(f => f.j.map(j => j.id)));
  for (const j of window.JOBS || []) {
    const role = roleOf(j.t); if (!inField.has(j.id) && !role) continue;
    if (gender && j.g && j.g !== gender) continue;
    out.push({ kind: 'open', id: j.id, title: j.t, place: j.l || 'Kigali', created: 0, why: [role ? meT('why_role', { r: role }) : meT('why_field')].concat(near(j.l) ? [meT('why_near')] : []), check: [] });
  }
  return out;
}
const meIc = k => ({ pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>', arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>', plane: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.5 3.5 6l2.7 6.5-2.7 6.5z"/><path d="M6.2 12.5H13"/></svg>' }[k]);
function meJobCard(x) {
  const act = x.kind === 'open' ? `data-inq="${esc(x.title)}"` : `data-me-urgent="${esc(x.id)}"`;
  return `<article class="me-job" data-me-job data-kind="${x.kind}"><button type="button" class="me-job-in" ${act}>
    <div class="me-job-top">${x.kind !== 'open' ? `<span class="me-tag ${x.kind === 'abroad' ? 'is-ab' : ''}">${x.kind === 'abroad' ? meIc('plane') + esc(meT('f_ab')) : esc(meT('urgent'))}</span>` : ''}<h3>${esc(x.title)}</h3><p class="me-place">${meIc('pin')}<span>${esc(x.place)}</span></p></div>
    <div class="me-why">${x.why.map(w => `<span class="me-chip is-ok">${esc(w)}</span>`).join('')}${x.check.map(w => `<span class="me-chip is-chk">${esc(w)}</span>`).join('')}</div>
    <span class="me-go">${esc(meT('open'))}${meIc('arrow')}</span></button></article>`;
}
const meEmptyWork = () => `<div class="me-card me-empty" data-me-empty="work"><div class="me-empty-art" aria-hidden="true">${ME_IC['for-me']}</div><h2>${esc(meT('work_h'))}</h2><p>${esc(meT('work_p'))}</p><button class="btn btn-p" type="button" data-me-setup>${esc(meT('work_go'))}</button></div>`;
// ---------------- Today ----------------
const meNext = D => { const u = D.user || {}, P = D.profile || {}; return [['phone', !!u.phone], ['fields', !!P.fields], ['district', !!P.district], ['shift', !!P.shift], ['start', !!P.start], ['exp', !!P.exp], ['edu', !!P.edu], ['langs', !!P.langs], ['cv', !!u.cv], ['email', !!P.email]].find(x => !x[1]) };
function meStep(it) { return it.end && it.step < 4 ? meT('closed') : meT('s' + Math.max(0, Math.min(4, it.step || 0))) }
ME.draw.today = D => {
  const u = D.user || {}, h = new Date().getHours(), first = (u.name || '').split(' ')[0];
  const hello = meT(h >= 5 && h < 12 ? 'hello_m' : h >= 12 && h < 18 ? 'hello_a' : 'hello_e', { n: first });
  const day = new Date().toLocaleDateString(EJ.lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const jobs = ME.ready ? meJobs(D) : [], n = jobs ? jobs.filter(x => x.created && ME.prevSeen && x.created > ME.prevSeen).length : 0;
  const newCard = jobs === null ? meEmptyWork() : !ME.ready ? `<div class="me-card me-new is-wait" aria-busy="true"><b class="me-big">·</b><p>${esc(meT('loading'))}</p></div>`
    : `<div class="me-card me-new" data-me-new data-n="${n}"><b class="me-big">${n}</b><p>${esc(!ME.prevSeen ? meT('new_first') : n === 1 ? meT('new_1') : n ? meT('new_n', { n }) : meT('new_0'))}</p><button class="btn btn-p" type="button" data-tab-go="for-me">${esc(meT('see_jobs'))}</button></div>`;
  const pc = EJ.onComplete(D), nx = meNext(D);
  const ring = `<div class="me-card me-ready"><div class="me-ring" style="--p:${pc}" role="img" aria-label="${pc}%"><b>${pc}%</b></div><div><h2>${esc(pc >= 100 ? meT('ready_done') : meT('ready', { n: pc }))}</h2>${nx ? `<p>${esc(meT('nx_' + nx[0]))}</p><button class="btn btn-g" type="button" data-me-setup="${nx[0]}">${esc(meT('next_go'))}</button>` : ''}</div></div>`;
  const last = (ME.J || [])[0];
  const latest = `<div class="me-card me-latest"><h2>${esc(meT('latest'))}</h2>${last ? `<button type="button" class="me-latest-in" data-tab-go="journey"><b>${esc(last.title)}</b><span class="me-pill s${last.step || 0} ${last.end ? 'is-end' : ''}">${esc(meStep(last))}</span></button>` : `<p class="me-muted">${esc(meT('no_apps'))}</p>`}</div>`;
  const ab = meList((D.profile || {}).abroad);
  const abroad = ab.length ? `<div class="me-card me-abroad"><h2>${esc(meT('abroad_h'))}</h2><div class="me-why">${ab.map(c => `<span class="me-chip">${esc(EJ.ctryName(c))}</span>`).join('')}</div><button class="btn btn-g" type="button" data-me-where="abroad">${esc(meT('abroad_go'))}</button></div>` : '';
  return `<header class="me-hello"><h1 class="me-h1" data-me-hello>${esc(hello)}</h1><p class="me-muted">${esc(day)}</p></header><div class="me-bento">${newCard}${ring}${latest}${abroad}</div>`;
};
// ---------------- For me ----------------
ME.draw['for-me'] = D => {
  const all = ME.ready ? meJobs(D) : [], w = ME.where;
  if (all === null) return `<h1 class="me-h1">${esc(meT('fm_h'))}</h1>${meEmptyWork()}`;
  const saved = new Set(EJ.getSaved());
  const list = w === 'abroad' ? all.filter(x => x.kind === 'abroad') : w === 'rw' ? all.filter(x => x.kind !== 'abroad') : w === 'saved' ? (window.JOBS || []).filter(j => saved.has(j.id)).map(j => ({ kind: 'open', id: j.id, title: j.t, place: j.l || 'Kigali', why: [j.c], check: [] })) : all;
  list.sort((a, b) => (b.created || 0) - (a.created || 0));
  const chip = (k, l) => `<button type="button" class="me-filter" data-me-where="${k}" aria-pressed="${w === k}">${esc(meT(l))}</button>`;
  return `<h1 class="me-h1">${esc(meT('fm_h'))}</h1><p class="me-muted me-lead">${esc(meT('fm_p'))}</p>
    <div class="me-filters" role="group">${chip('', 'f_all')}${chip('rw', 'f_rw')}${chip('abroad', 'f_ab')}${chip('saved', 'f_saved')}</div>
    ${!ME.ready ? `<div class="me-wait"><i></i><i></i></div>` : list.length ? `<div class="me-jobs">${list.map(meJobCard).join('')}</div>` : `<p class="me-card me-muted">${esc(meT(w === 'saved' ? 'saved_none' : 'fm_none'))}</p>`}`;
};
ME.more = e => {
  const u = e.target.closest('[data-me-urgent]'); if (u) { buzz(10); EJ.openUrgent(u.dataset.meUrgent); return true }
  const w = e.target.closest('[data-me-where]'); if (w) { ME.where = w.dataset.meWhere; buzz(6); if (ME.tab !== 'for-me') ME.show('for-me'); else ME.paint(); return true }
  const s = e.target.closest('[data-me-setup]'); if (s) { ME.q.set('setup', s.dataset.meSetup || 'fields'); ME.show('me'); return true }
  return false;
};
// ---------------- Journey ----------------
const meDay = t => new Date(t).toLocaleDateString(EJ.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' });
function meWon(ref) { let w = []; try { w = JSON.parse(localStorage.getItem('ej-me-won') || '[]') } catch (e) {} if (w.includes(ref)) return false; w.push(ref); try { localStorage.setItem('ej-me-won', JSON.stringify(w.slice(-50))) } catch (e) {} return true }
ME.draw.journey = () => {
  const J = ME.J || [];
  if (!ME.ready) return `<h1 class="me-h1">${esc(meT('j_h'))}</h1><div class="me-wait"><i></i><i></i></div>`;
  if (!J.length) return `<h1 class="me-h1">${esc(meT('j_h'))}</h1><div class="me-card me-empty" data-me-empty="journey"><div class="me-empty-art" aria-hidden="true">${ME_IC.journey}</div><p>${esc(meT('j_none'))}</p><button class="btn btn-p" type="button" data-tab-go="for-me">${esc(meT('j_find'))}</button></div>`;
  const steps = [0, 1, 2, 3, 4].map(i => meT('s' + i));
  return `<h1 class="me-h1">${esc(meT('j_h'))}</h1><p class="me-muted me-lead">${esc(meT('j_p'))}</p><div class="me-apps">${J.map(it => {
    const st = Math.max(0, Math.min(4, it.step || 0)), won = st === 4 && !it.end, ended = it.end && st < 4;
    return `<article class="me-card me-app ${won ? 'is-win' : ''} ${ended ? 'is-end' : ''}" data-me-app data-step="${st}" data-ref="${esc(it.ref)}">
      <header><span class="me-kind">${esc(meT('k_' + (it.kind || 'open')))}</span><h2>${esc(it.title)}</h2><p class="me-muted">${esc(meT('j_sent', { d: meDay(it.t) }))}${it.ref ? ` · <span class="me-ref">${esc(it.ref)}</span>` : ''}</p></header>
      <ol class="me-track" style="--s:${st}" aria-label="${esc(meStep(it))}">${steps.map((l, i) => `<li class="${i < st ? 'is-done' : i === st ? (ended ? 'is-end' : 'is-now') : ''}"><i aria-hidden="true"></i><span>${esc(i === st && ended ? meT('closed') : l)}</span></li>`).join('')}</ol>
      ${won ? `<p class="me-win">${esc(meT('j_win'))}</p>` : ''}${it.upd ? `<p class="me-muted me-upd" data-me-upd>${esc(meT('j_upd', { d: meDay(it.upd) }))}</p>` : ''}</article>`;
  }).join('')}</div>`;
};
ME.after = ME.after || {};
ME.after.journey = p => {
  const w = $('.me-app.is-win', p); if (!w || !meWon(w.dataset.ref)) return;
  buzz([12, 50, 12, 50, 40]); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'me-confetti'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 2 - 1).toFixed(2)};--d:${(Math.random() * .4).toFixed(2)}s;--h:${[262, 152, 42, 340][i % 4]}"></i>`).join('');
  w.append(c); setTimeout(() => c.remove(), 2200);
};
// ---------------- Alerts: built only from real events ----------------
const meOn = (P, k) => P[k] !== 'off';
function meAlerts(D) {
  const P = D.profile || {}, alr = Number(P.alr) || 0, out = [];
  if (meOn(P, 'al_new')) for (const x of meJobs(D) || []) if (x.created) out.push({ k: 'job', t: x.created, txt: meT('a_job', { t: x.title }), go: 'for-me' });
  if (meOn(P, 'al_step')) for (const it of ME.J || []) if (it.upd && (it.step > 0 || it.end)) out.push({ k: 'step', t: it.upd, txt: meT('a_step', { t: it.title, s: meStep(it) }), go: 'journey' });
  const q = D.quota; if (meOn(P, 'al_plan') && q && q.plan && q.plan.e && q.plan.e - Date.now() < 7 * 864e5 && q.plan.e > Date.now()) out.push({ k: 'plan', t: q.plan.e - 7 * 864e5, txt: meT('a_plan', { d: meDay(q.plan.e) }), go: 'me' });
  return out.sort((a, b) => b.t - a.t).map(a => ({ ...a, isNew: a.t > alr }));
}
ME.unread = () => ME.D && ME.ready ? meAlerts(ME.D).filter(a => a.isNew).length : 0;
ME.draw.alerts = D => {
  const P = D.profile || {}, A = ME.ready ? meAlerts(D) : [], n = A.filter(a => a.isNew).length;
  const sw = (k, on, dis) => `<button type="button" class="me-sw" role="switch" aria-checked="${on}" ${dis ? 'disabled' : `data-me-al="${k}"`}><span>${esc(meT(k))}${dis ? ` <small>${esc(meT('soon'))}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
  return `<div class="me-head"><div><h1 class="me-h1">${esc(meT('a_h'))}</h1><p class="me-muted me-lead">${esc(meT('a_p'))}</p></div>${n ? `<button class="btn btn-g" type="button" data-me-readall>${esc(meT('a_read'))}</button>` : ''}</div>
    ${!ME.ready ? `<div class="me-wait"><i></i></div>` : A.length ? `<ul class="me-alerts">${A.map(a => `<li><button type="button" class="me-alert ${a.isNew ? 'is-new' : ''}" data-me-alert data-tab-go="${a.go}"><i class="me-ak me-ak-${a.k}" aria-hidden="true">${a.k === 'job' ? ME_IC['for-me'] : a.k === 'step' ? ME_IC.journey : ME_IC.me}</i><span>${esc(a.txt)}</span><small>${esc(meDay(a.t))}</small></button></li>`).join('')}</ul>` : `<p class="me-card me-muted">${esc(meT('a_none'))}</p>`}
    <section class="me-card me-set"><h2>${esc(meT('a_set'))}</h2>${sw('al_new', meOn(P, 'al_new'))}${sw('al_step', meOn(P, 'al_step'))}${sw('al_plan', meOn(P, 'al_plan'))}${sw('al_mail', false, true)}</section>`;
};
ME.more2 = async e => {
  if (e.target.closest('[data-me-readall]')) { const t = String(Date.now()); ME.D.profile = { ...(ME.D.profile || {}), alr: t }; buzz([6, 30, 6]); ME.frame(); acApi('profile', { alr: t }).catch(() => {}); return true }
  const s = e.target.closest('[data-me-al]'); if (s) { const k = s.dataset.meAl, on = s.getAttribute('aria-checked') !== 'true'; ME.D.profile = { ...(ME.D.profile || {}), [k]: on ? 'on' : 'off' }; buzz(6); ME.frame(); acApi('profile', { [k]: on ? 'on' : 'off' }).catch(() => {}); return true }
  return false;
};
window.ME = ME;
EJ.matchData().then(m => { window.__EJMATCH = m; if (ME.root) ME.paint() }).catch(() => {});
ME.init(document);
