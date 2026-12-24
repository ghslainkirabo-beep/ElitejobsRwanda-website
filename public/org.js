// Elite Jobs Rwanda — Employer & Partner Frontend (Phase 2)
// Handles registration, login, password reset, dashboards for employers and partners
/* global EJ */
(() => {
'use strict';
const { $, $$, esc, buzz, acApi, store } = window.EJ;

// Translations
const ORG_T = {
  en: {
    // Navigation
    org_dash: 'Dashboard', org_posts: 'My Vacancies', org_apps: 'Applicants', org_profile: 'Profile', org_out: 'Sign out',
    // Status screens
    pending_h: 'Application Received', pending_p: 'Your account is under review. Our team will approve it within 24 hours.',
    rejected_h: 'Application Not Approved', rejected_p: 'Your application was not approved. Please contact support for details.',
    suspended_h: 'Account Suspended', suspended_p: 'Your account has been suspended. Please contact support.',
    // Login/Signup
    login_h: 'Sign in to your employer account', signup_h: 'Create your employer account',
    partner_login_h: 'Sign in to your partner account', partner_signup_h: 'Create your partner account',
    email: 'Email', password: 'Password', remember: 'Keep me signed in', forgot: 'Forgot password?',
    name: 'Full name', company: 'Company name', contact: 'Contact person', phone: 'Phone number',
    org_name: 'Organization name', org_contact: 'Contact person',
    go_in: 'Sign in', go_up: 'Create account', back: 'Back',
    // Password reset
    reset_h: 'Reset your password', reset_p: 'Enter the 6-digit code sent to your email.',
    code: '6-digit code', new_pass: 'New password (8+ chars)', confirm_pass: 'Confirm new password',
    go_reset: 'Reset password', resent: 'New code sent.',
    // Dashboard
    dash_welcome: 'Welcome back, {n}', dash_stats: 'Statistics', total_posts: 'Total vacancies',
    active_posts: 'Active', paused_posts: 'Paused', total_apps: 'Total applications',
    new_apps: 'New this week', quick_actions: 'Quick actions',
    create_post: 'Create vacancy', view_posts: 'Manage vacancies', view_apps: 'Review applicants',
    edit_profile: 'Edit profile',
    // Posts management
    posts_h: 'My Vacancies', posts_empty: 'No vacancies yet. Create your first one.',
    create_post_h: 'Create new vacancy', edit_post_h: 'Edit vacancy',
    title: 'Job title', role: 'Role/position', text: 'Description', place: 'Location',
    expires: 'Expires on', kind: 'Type', kind_flyer: 'Flyer', kind_urgent: 'Urgent',
    cap: 'Max applications', positions: 'Positions', country: 'Country',
    create: 'Create', save: 'Save changes', pause: 'Pause', reopen: 'Reopen', close: 'Close',
    confirm_pause: 'Pause this vacancy? It will stop accepting applications.',
    confirm_reopen: 'Reopen this vacancy?', confirm_close: 'Close this vacancy permanently?',
    // Applicants
    apps_h: 'Applicants', apps_empty: 'No applications yet.',
    app_name: 'Name', app_phone: 'Phone', app_email: 'Email', app_created: 'Applied',
    app_status: 'Status', app_actions: 'Actions',
    status_pending: 'Pending', status_review: 'Under review', status_interview: 'Interview',
    status_offered: 'Offered', status_hired: 'Hired', status_rejected: 'Rejected',
    view_cv: 'View CV', update_status: 'Update status', note: 'Note (optional)',
    // CV View
    cv_h: 'Applicant CV', cv_back: 'Back to applicants',
    // Profile
    profile_h: 'My Profile', profile_saved: 'Profile saved.',
    // Errors
    err_signin: 'Please sign in first.', err_not_approved: 'Account not approved.',
    err_network: 'Network error. Try again.',
    // Partner dashboard
    partner_dash_h: 'Partner Dashboard', partner_desc: 'Partner tools and resources.',
    partner_perms: 'Permissions: view jobs, refer candidates, access reports.'
  },
  rw: {
    org_dash: 'Urwego rw\'ibanze', org_posts: 'Imyanya yanjye', org_apps: 'Abasaba', org_profile: 'Umwirondoro', org_out: 'Sohoka',
    pending_h: 'Ubusabe Bwoherejwe', pending_p: 'Konti yawe iri mu suzuma. Ikipe yacu izayemeza mu masaha 24.',
    rejected_h: 'Ubusabe Ntibwemezwe', rejected_p: 'Ubusabe bwawe ntabwo bwemezwe. Andikira ikipe y\'ibanga kugira ngo ubone ibisobanuro.',
    suspended_h: 'Konti Yasuzugurwe', suspended_p: 'Konti yawe yasuzuguriwe. Andikira ikipe y\'ibanga.',
    login_h: 'Injira muri konti yawe ya umukoresha', signup_h: 'Fungura konti ya umukoresha',
    partner_login_h: 'Injira muri konti yawe ya umufatanyabikorwa', partner_signup_h: 'Fungura konti ya umufatanyabikorwa',
    email: 'Email', password: 'Ijambo ry\'ibanga', remember: 'Ndane muri konti', forgot: 'Wibagiwe ijambo ry\'ibanga?',
    name: 'Amazina yombi', company: 'Izina ry\'ikigo', contact: 'Umuhagaritse', phone: 'Nimero ya telefoni',
    org_name: 'Izina ry\'ikigo', org_contact: 'Umuhagaritse',
    go_in: 'Injira', go_up: 'Fungura konti', back: 'Subira inyuma',
    reset_h: 'Hindura ijambo ry\'ibanga', reset_p: 'Andika kode y\'imibare 6 yoherejwe kuri email yawe.',
    code: 'Kode y\'imibare 6', new_pass: 'Ijambo ry\'ibanga rishya (inyuguti 8+)', confirm_pass: 'Emeza ijambo ry\'ibanga rishya',
    go_reset: 'Hindura ijambo ry\'ibanga', resent: 'Indi kode yoherejwe.',
    dash_welcome: 'Murakaza neza ongera, {n}', dash_stats: 'Ibipimo', total_posts: 'Imyanya yose',
    active_posts: 'Birakomeza', paused_posts: 'Bihagaritswe', total_apps: 'Ubusabe bwose',
    new_apps: 'Gushya iki cyumweru', quick_actions: 'Ibikorwa byihutirwa',
    create_post: 'Dufasha umwanya', view_posts: 'Genziura imyanya', view_apps: 'Reba abasaba',
    edit_profile: 'Hindura umwirondoro',
    posts_h: 'Imyanya Yanjye', posts_empty: 'Nta myanya ufite ubu. Dufasha uwamushya.',
    create_post_h: 'Dufasha umwanya moshya', edit_post_h: 'Hindura umwanya',
    title: 'Izina ry\'akazi', role: 'Umwanya/ikiganiro', text: 'Isobanuro', place: 'Aho hari',
    expires: 'Gira kugeza', kind: 'Ubwoko', kind_flyer: 'Iflyer', kind_urgent: 'Byihutirwa',
    cap: 'Ubusabe bwihutirwa', positions: 'Imyanya', country: 'Igihugu',
    create: 'Dufasha', save: 'Bika ibyerekeye', pause: 'Hagarika', reopen: 'Fungura ongera', close: 'Funga burundu',
    confirm_pause: 'Uhagarika uwu mwanya? ntibuzakwira abasaba.',
    confirm_reopen: 'Ufungura ongera uwu mwanya?', confirm_close: 'Ufunga burundu uwu mwanya?',
    apps_h: 'Abasaba', apps_empty: 'Nta busabe ufite ubu.',
    app_name: 'Izina', app_phone: 'Telefoni', app_email: 'Email', app_created: 'Wasabye',
    app_status: 'Aho bigeze', app_actions: 'Ibikorwa',
    status_pending: 'Birategereje', status_review: 'Birasuzumwa', status_interview: 'Ikizamini',
    status_offered: 'Wahawe akazi', status_hired: 'Yakoreshejwe', status_rejected: 'Ntiyemezwe',
    view_cv: 'Reba CV', update_status: 'Hindura aho bigeze', note: 'Icyongeza (si ngombwa)',
    cv_h: 'CV ya Musaba', cv_back: 'Subira ku basaba',
    profile_h: 'Umwirondoro Wanjye', profile_saved: 'Umwirondoro wabitswe.',
    err_signin: 'Injira muri konti mbere.', err_not_approved: 'Konti ntiyemezwe.',
    err_network: 'Ikosa ry\'intararo. Gerageza ongera.',
    partner_dash_h: 'Urwego rw\'Umufatanyabikorwa', partner_desc: 'Ibikoresho n\'ibisobanuro by\'umufatanyabikorwa.',
    partner_perms: 'Uburenganzira: kureba imyanya, kugirisha abakandida, kureba amara poro.'
  },
  fr: {
    org_dash: 'Tableau de bord', org_posts: 'Mes postes', org_apps: 'Candidats', org_profile: 'Profil', org_out: 'Se déconnecter',
    pending_h: 'Demande reçue', pending_p: 'Votre compte est en cours de vérification. Notre équipe l\'approuvera sous 24h.',
    rejected_h: 'Demande non approuvée', rejected_p: 'Votre demande n\'a pas été approuvée. Contactez le support pour plus de détails.',
    suspended_h: 'Compte suspendu', suspended_p: 'Votre compte a été suspendu. Contactez le support.',
    login_h: 'Connectez-vous à votre compte employeur', signup_h: 'Créez votre compte employeur',
    partner_login_h: 'Connectez-vous à votre compte partenaire', partner_signup_h: 'Créez votre compte partenaire',
    email: 'E-mail', password: 'Mot de passe', remember: 'Rester connecté', forgot: 'Mot de passe oublié ?',
    name: 'Nom complet', company: 'Nom de l\'entreprise', contact: 'Personne de contact', phone: 'Numéro de téléphone',
    org_name: 'Nom de l\'organisation', org_contact: 'Personne de contact',
    go_in: 'Se connecter', go_up: 'Créer le compte', back: 'Retour',
    reset_h: 'Réinitialiser le mot de passe', reset_p: 'Entrez le code à 6 chiffres envoyé à votre e-mail.',
    code: 'Code à 6 chiffres', new_pass: 'Nouveau mot de passe (8+ car.)', confirm_pass: 'Confirmer le nouveau mot de passe',
    go_reset: 'Réinitialiser', resent: 'Nouveau code envoyé.',
    dash_welcome: 'Bon retour, {n}', dash_stats: 'Statistiques', total_posts: 'Total postes',
    active_posts: 'Actifs', paused_posts: 'En pause', total_apps: 'Total candidatures',
    new_apps: 'Nouvelles cette semaine', quick_actions: 'Actions rapides',
    create_post: 'Créer un poste', view_posts: 'Gérer les postes', view_apps: 'Voir les candidats',
    edit_profile: 'Modifier le profil',
    posts_h: 'Mes Postes', posts_empty: 'Aucun poste pour l\'instant. Créez le premier.',
    create_post_h: 'Créer un nouveau poste', edit_post_h: 'Modifier le poste',
    title: 'Titre du poste', role: 'Rôle/position', text: 'Description', place: 'Lieu',
    expires: 'Expire le', kind: 'Type', kind_flyer: 'Flyer', kind_urgent: 'Urgent',
    cap: 'Max candidatures', positions: 'Postes', country: 'Pays',
    create: 'Créer', save: 'Enregistrer', pause: 'Mettre en pause', reopen: 'Rouvrir', close: 'Fermer',
    confirm_pause: 'Mettre ce poste en pause ? Il n\'acceptera plus de candidatures.',
    confirm_reopen: 'Rouvrir ce poste ?', confirm_close: 'Fermer ce poste définitivement ?',
    apps_h: 'Candidats', apps_empty: 'Aucune candidature pour l\'instant.',
    app_name: 'Nom', app_phone: 'Téléphone', app_email: 'E-mail', app_created: 'Postulé le',
    app_status: 'Statut', app_actions: 'Actions',
    status_pending: 'En attente', status_review: 'En examen', status_interview: 'Entretien',
    status_offered: 'Offre faite', status_hired: 'Embauché', status_rejected: 'Refusé',
    view_cv: 'Voir CV', update_status: 'Mettre à jour le statut', note: 'Note (optionnel)',
    cv_h: 'CV du candidat', cv_back: 'Retour aux candidats',
    profile_h: 'Mon Profil', profile_saved: 'Profil enregistré.',
    err_signin: 'Veuillez vous connecter d\'abord.', err_not_approved: 'Compte non approuvé.',
    err_network: 'Erreur réseau. Réessayez.',
    partner_dash_h: 'Tableau de bord Partenaire', partner_desc: 'Outils et ressources pour partenaires.',
    partner_perms: 'Permissions: voir les offres, recommander des candidats, accéder aux rapports.'
  }
};

const t = (k, o) => { let v = (ORG_T[EJ.lang] || ORG_T.en)[k]; if (v === undefined) v = ORG_T.en[k]; if (typeof v === 'string') for (const [a, b] of Object.entries(o || {})) v = v.replace('{' + a + '}', b); return v };

const STATUSES = ['pending', 'review', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'];

const ORG = {
  mode: null, // 'employer' | 'partner'
  user: null,
  view: 'login', // login, signup, forgot, reset, pending, rejected, suspended, dash, posts, post-form, apps, cv, profile
  postId: null,
  appId: null,
  err: '',
  ok: '',
  busy: false,
  until: 0,
  tick: null,

  init() {
    const box = $('[data-org-root]'); if (!box || box.dataset.on) return; box.dataset.on = 1;
    this.root = box;
    this.mode = box.dataset.mode || 'employer';
    this.bind();
    this.checkAuth();
  },

  bind() {
    this.root.addEventListener('click', e => this.click(e));
    this.root.addEventListener('submit', e => this.submit(e));
    this.root.addEventListener('input', e => this.input(e));
    this.root.addEventListener('change', e => this.change(e));
  },

  checkAuth() {
    const c = document.cookie || '';
    const match = c.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/);
    if (!match) { this.view = 'login'; return this.paint(); }
    // Verify session via API
    acApi('me', null, 'GET').then(r => {
      this.user = r.employer || r.partner;
      if (!this.user || this.user.status !== 'approved') {
        this.view = this.user?.status || 'login';
        this.paint();
      } else {
        this.view = 'dash';
        this.paint();
      }
    }).catch(() => { this.view = 'login'; this.paint(); });
  },

  async click(e) {
    const btn = e.target.closest('[data-org]');
    if (!btn) return;
    const a = btn.dataset.org;
    buzz(5);
    if (a === 'tab') { this.view = btn.dataset.view; this.postId = null; this.appId = null; this.paint(); return; }
    if (a === 'logout') { await this.logout(); return; }
    if (a === 'create-post') { this.view = 'post-form'; this.postId = null; this.paint(); return; }
    if (a === 'edit-post') { this.postId = btn.dataset.id; this.view = 'post-form'; this.paint(); return; }
    if (a === 'pause-post') { await this.togglePost(btn.dataset.id, 'pause'); return; }
    if (a === 'reopen-post') { await this.togglePost(btn.dataset.id, 'reopen'); return; }
    if (a === 'close-post') { if (confirm(t('confirm_close'))) await this.togglePost(btn.dataset.id, 'close'); return; }
    if (a === 'view-apps') { this.postId = btn.dataset.id; this.view = 'apps'; this.paint(); return; }
    if (a === 'view-cv') { this.appId = btn.dataset.id; this.view = 'cv'; this.paint(); return; }
    if (a === 'update-status') { this.appId = btn.dataset.id; await this.updateStatus(); return; }
    if (a === 'back') { this.view = 'dash'; this.postId = null; this.appId = null; this.paint(); return; }
    if (a === 'back-apps') { this.view = 'posts'; this.postId = null; this.paint(); return; }
    if (a === 'switch-mode') { this.mode = btn.dataset.mode; this.checkAuth(); return; }
    if (a === 'forgot') { this.view = 'forgot'; this.paint(); return; }
    if (a === 'back-login') { this.view = 'login'; this.paint(); return; }
    if (a === 'signup') { this.view = 'signup'; this.paint(); return; }
  },

  async submit(e) {
    const form = e.target.closest('form[data-org-form]'); if (!form) return;
    e.preventDefault();
    const k = form.dataset.orgForm;
    this.err = ''; this.ok = ''; this.busy = k; this.paint();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    try {
      if (k === 'login') await this.login(data);
      else if (k === 'signup') await this.signup(data);
      else if (k === 'forgot') await this.forgot(data);
      else if (k === 'reset') await this.reset(data);
      else if (k === 'post') await this.savePost(data);
      else if (k === 'profile') await this.saveProfile(data);
      else if (k === 'status') await this.updateStatus(data);
    } catch (x) {
      this.err = x.message || t('err_network');
      buzz([30, 40, 30]);
    }
    this.busy = false; this.paint();
  },

  input(e) {
    // Clear error on input
    if (e.target.closest('form') && this.err) {
      const form = e.target.closest('form');
      if (form.querySelector('.is-bad')) {
        form.querySelectorAll('.is-bad').forEach(el => el.classList.remove('is-bad'));
        this.err = ''; this.paint();
      }
    }
  },

  change(e) {
    // Handle status select
  },

  async login(data) {
    const ep = this.mode === 'partner' ? 'partner/login' : 'employer/login';
    const r = await acApi(ep, { email: data.email.toLowerCase(), password: data.password, remember: data.remember === 'on' }, 'POST');
    this.user = r.employer || r.partner;
    this.view = 'dash';
    buzz([8, 40, 8]);
  },

  async signup(data) {
    const ep = this.mode === 'partner' ? 'partner/signup' : 'employer/signup';
    const payload = this.mode === 'partner' ? {
      email: data.email.toLowerCase(), name: data.name, org: data.org, contact: data.contact,
      phone: data.phone, password: data.password
    } : {
      email: data.email.toLowerCase(), name: data.name, company: data.company, contact: data.contact,
      phone: data.phone, password: data.password
    };
    await acApi(ep, payload, 'POST');
    this.view = 'pending';
    buzz([8, 40, 8]);
  },

  async forgot(data) {
    const ep = this.mode === 'partner' ? 'partner/forgot' : 'employer/forgot';
    await acApi(ep, { email: data.email.toLowerCase() }, 'POST');
    this.ok = t('resent');
    this.view = 'reset';
    this.resetEmail = data.email.toLowerCase();
  },

  async reset(data) {
    if (data.password !== data.confirm) throw new Error('Passwords do not match.');
    const ep = this.mode === 'partner' ? 'partner/reset' : 'employer/reset';
    await acApi(ep, { email: this.resetEmail, code: data.code, password: data.password }, 'POST');
    this.ok = 'Password reset successful.';
    this.view = 'login';
  },

  async logout() {
    const ep = this.mode === 'partner' ? 'partner/logout' : 'employer/logout';
    await acApi(ep, {}, 'POST');
    this.user = null;
    this.view = 'login';
    this.paint();
  },

  async loadPosts() {
    const ep = this.mode === 'partner' ? 'partner/posts' : 'employer/posts';
    const r = await acApi(ep, null, 'GET');
    return r.posts || [];
  },

  async loadApplicants(postId) {
    const ep = this.mode === 'partner' ? 'partner/applicants' : 'employer/applicants';
    const r = await acApi(ep + '?post=' + postId, null, 'GET');
    return r.applicants || [];
  },

  async loadCV(appId) {
    const ep = this.mode === 'partner' ? 'partner/cv' : 'employer/cv';
    const r = await acApi(ep + '?id=' + appId, null, 'GET');
    return r;
  },

  async savePost(data) {
    const ep = this.mode === 'partner' ? 'partner/posts' : 'employer/posts';
    const payload = {
      title: data.title, role: data.role, text: data.text, place: data.place,
      expires: Number(data.expires), kind: data.kind || 'flyer',
      cap: Number(data.cap) || 0, positions: data.positions, country: data.country || 'RW'
    };
    let url = ep;
    let method = 'POST';
    if (this.postId) { url = ep + '/' + this.postId; method = 'POST'; payload._method = 'PUT'; }
    const r = await acApi(url, payload, method);
    if (r.id) this.postId = r.id;
    this.ok = this.postId ? t('save') : t('create');
    this.view = 'posts';
  },

  async togglePost(id, action) {
    const ep = this.mode === 'partner' ? 'partner/posts' : 'employer/posts';
    const body = action === 'reopen' ? { expires: Date.now() + 30 * 864e5 } : {};
    await acApi(ep + '/' + id + '/' + action, body, 'POST');
    this.ok = action === 'pause' ? 'Paused' : action === 'reopen' ? 'Reopened' : 'Closed';
    this.paint();
  },

  async saveProfile(data) {
    const ep = this.mode === 'partner' ? 'partner/profile' : 'employer/profile';
    const payload = { name: data.name, contact: data.contact, phone: data.phone };
    if (this.mode === 'partner') payload.org = data.org; else payload.company = data.company;
    const r = await acApi(ep, payload, 'POST');
    this.user = r.employer || r.partner;
    this.ok = t('profile_saved');
    this.view = 'profile';
  },

  async updateStatus(data) {
    const ep = this.mode === 'partner' ? 'partner/status' : 'employer/status';
    const appId = data.appId || this.appId;
    await acApi(ep + '/' + appId, { status: data.status, note: data.note }, 'POST');
    this.ok = 'Status updated.';
    this.view = 'apps';
  },

  paint() {
    const box = this.root; if (!box) return;
    const viewFn = this['view_' + this.view];
    box.innerHTML = viewFn ? viewFn.call(this) : this.view_login();
  },

  // -------- Views --------

  view_login() {
    const isPartner = this.mode === 'partner';
    return `
<div class="org-auth">
  <div class="org-auth-card">
    <div class="org-auth-head">
      <img src="/img/logo.svg?v=b2" alt="" width="48" height="48">
      <h1>${esc(t(isPartner ? 'partner_login_h' : 'login_h'))}</h1>
      <p class="muted">${isPartner ? 'Partner access' : 'Employer access'}</p>
    </div>
    ${this.err ? `<p class="org-err" role="alert">${esc(this.err)}</p>` : ''}
    <form data-org-form="login" novalidate>
      <label class="org-f"><span>${esc(t('email'))}</span><input name="email" type="email" autocomplete="email" required></label>
      <div class="org-pwbox"><label class="org-f org-pw"><input name="password" type="password" autocomplete="current-password" required><span>${esc(t('password'))}</span><button type="button" class="org-eye" data-org-eye aria-label="${esc(t('show'))}"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button></label></div>
      <label class="org-keep"><input type="checkbox" name="remember"><span>${esc(t('remember'))}</span></label>
      <button class="btn btn-p org-go ${this.busy === 'login' ? 'is-busy' : ''}" ${this.busy ? 'disabled' : ''}><span>${this.busy === 'login' ? '…' : esc(t('go_in'))}</span></button>
    </form>
    <p class="org-link"><button type="button" data-org="forgot">${esc(t('forgot'))}</button></p>
    <p class="org-link">${esc(t(isPartner ? 'partner_signup_h' : 'signup_h').replace('Create', '').replace('Créez', '').replace('Fungura', ''))} <button type="button" data-org="signup">${esc(t('go_up'))}</button></p>
    <hr class="org-sep">
    <p class="muted" style="font-size:13px">${esc(isPartner ? t('partner_perms') : 'Employer dashboard: post vacancies, review applicants, manage your team.')}</p>
    <p class="org-switch"><button type="button" data-org="switch-mode" data-mode="${isPartner ? 'employer' : 'partner'}">${isPartner ? 'Employer access' : 'Partner access'}</button></p>
  </div>
</div>`;
  },

  view_signup() {
    const isPartner = this.mode === 'partner';
    return `
<div class="org-auth">
  <div class="org-auth-card">
    <div class="org-auth-head">
      <img src="/img/logo.svg?v=b2" alt="" width="48" height="48">
      <h1>${esc(t(isPartner ? 'partner_signup_h' : 'signup_h'))}</h1>
    </div>
    ${this.err ? `<p class="org-err" role="alert">${esc(this.err)}</p>` : ''}
    <form data-org-form="signup" novalidate>
      <label class="org-f"><span>${esc(t('name'))}</span><input name="name" autocomplete="name" maxlength="60" required></label>
      ${isPartner ? `
      <label class="org-f"><span>${esc(t('org_name'))}</span><input name="org" maxlength="100" required></label>
      ` : `
      <label class="org-f"><span>${esc(t('company'))}</span><input name="company" maxlength="100" required></label>
      `}
      <label class="org-f"><span>${esc(t('contact'))}</span><input name="contact" maxlength="60" required></label>
      <label class="org-f"><span>${esc(t('email'))}</span><input name="email" type="email" autocomplete="email" maxlength="120" required></label>
      <label class="org-f"><span>${esc(t('phone'))}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0788 123 456" required></label>
      <div class="org-pwbox"><label class="org-f org-pw"><input name="password" type="password" autocomplete="new-password" minlength="8" required><span>${esc(t('password'))}</span><button type="button" class="org-eye" data-org-eye aria-label="${esc(t('show'))}"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button></label></div>
      <button class="btn btn-p org-go ${this.busy === 'signup' ? 'is-busy' : ''}" ${this.busy ? 'disabled' : ''}><span>${this.busy === 'signup' ? '…' : esc(t('go_up'))}</span></button>
    </form>
    <p class="org-link"><button type="button" data-org="back-login">${esc(t('back'))} ${esc(t('go_in'))}</button></p>
  </div>
</div>`;
  },

  view_forgot() {
    return `
<div class="org-auth">
  <div class="org-auth-card">
    <div class="org-auth-head">
      <img src="/img/logo.svg?v=b2" alt="" width="48" height="48">
      <h1>${esc(t('reset_h'))}</h1>
      <p class="muted">${esc(t('reset_p'))}</p>
    </div>
    ${this.err ? `<p class="org-err" role="alert">${esc(this.err)}</p>` : ''}
    ${this.ok ? `<p class="org-ok">${esc(this.ok)}</p>` : ''}
    <form data-org-form="forgot" novalidate>
      <label class="org-f"><span>${esc(t('email'))}</span><input name="email" type="email" autocomplete="email" required></label>
      <button class="btn btn-p org-go ${this.busy === 'forgot' ? 'is-busy' : ''}" ${this.busy ? 'disabled' : ''}><span>${this.busy === 'forgot' ? '…' : esc(t('go_fg') || 'Send code')}</span></button>
    </form>
    <p class="org-link"><button type="button" data-org="back-login">${esc(t('back'))} ${esc(t('go_in'))}</button></p>
  </div>
</div>`;
  },

  view_reset() {
    return `
<div class="org-auth">
  <div class="org-auth-card">
    <div class="org-auth-head">
      <img src="/img/logo.svg?v=b2" alt="" width="48" height="48">
      <h1>${esc(t('reset_h'))}</h1>
      <p class="muted">${esc(t('reset_p').replace('Enter', 'Enter the'))}</p>
    </div>
    ${this.err ? `<p class="org-err" role="alert">${esc(this.err)}</p>` : ''}
    ${this.ok ? `<p class="org-ok">${esc(this.ok)}</p>` : ''}
    <form data-org-form="reset" novalidate>
      <label class="org-f"><span>${esc(t('code'))}</span><input name="code" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="one-time-code"></label>
      <div class="org-pwbox"><label class="org-f org-pw"><input name="password" type="password" autocomplete="new-password" minlength="8" required><span>${esc(t('new_pass'))}</span><button type="button" class="org-eye" data-org-eye aria-label="${esc(t('show'))}"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button></label></div>
      <div class="org-pwbox"><label class="org-f org-pw"><input name="confirm" type="password" autocomplete="new-password" minlength="8" required><span>${esc(t('confirm_pass'))}</span><button type="button" class="org-eye" data-org-eye aria-label="${esc(t('show'))}"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button></label></div>
      <button class="btn btn-p org-go ${this.busy === 'reset' ? 'is-busy' : ''}" ${this.busy ? 'disabled' : ''}><span>${this.busy === 'reset' ? '…' : esc(t('go_reset'))}</span></button>
    </form>
    <p class="org-link"><button type="button" data-org="back-login">${esc(t('back'))} ${esc(t('go_in'))}</button></p>
  </div>
</div>`;
  },

  view_pending() {
    return `
<div class="org-status">
  <div class="org-status-card">
    <div class="org-status-icon pending"></div>
    <h1>${esc(t('pending_h'))}</h1>
    <p>${esc(t('pending_p'))}</p>
    <p class="muted" style="margin-top:16px">You will receive an email once your account is approved.</p>
    <button class="btn btn-g" type="button" data-org="logout">${esc(t('org_out'))}</button>
  </div>
</div>`;
  },

  view_rejected() {
    return `
<div class="org-status">
  <div class="org-status-card rejected">
    <div class="org-status-icon rejected"></div>
    <h1>${esc(t('rejected_h'))}</h1>
    <p>${esc(t('rejected_p'))}</p>
    <button class="btn btn-g" type="button" data-org="logout">${esc(t('org_out'))}</button>
  </div>
</div>`;
  },

  view_suspended() {
    return `
<div class="org-status">
  <div class="org-status-card suspended">
    <div class="org-status-icon suspended"></div>
    <h1>${esc(t('suspended_h'))}</h1>
    <p>${esc(t('suspended_p'))}</p>
    <button class="btn btn-g" type="button" data-org="logout">${esc(t('org_out'))}</button>
  </div>
</div>`;
  },

  view_dash() {
    const u = this.user;
    const firstName = u?.name?.split(' ')[0] || '';
    return `
<div class="org-dash">
  <header class="org-dash-head">
    <div>
      <h1>${esc(t('org_dash'))}</h1>
      <p class="muted">${esc(t('dash_welcome', { n: firstName }))}</p>
    </div>
    <div class="org-dash-actions">
      <button class="btn btn-p" data-org="create-post">${esc(t('create_post'))}</button>
      <button class="btn btn-g" data-org="logout">${esc(t('org_out'))}</button>
    </div>
  </header>
  <section class="org-stats" aria-labelledby="stats-h">
    <h2 id="stats-h" class="sr">${esc(t('dash_stats'))}</h2>
    <div class="org-stat"><b data-stat="total">–</b><span>${esc(t('total_posts'))}</span></div>
    <div class="org-stat"><b data-stat="active">–</b><span>${esc(t('active_posts'))}</span></div>
    <div class="org-stat"><b data-stat="paused">–</b><span>${esc(t('paused_posts'))}</span></div>
    <div class="org-stat"><b data-stat="apps">–</b><span>${esc(t('total_apps'))}</span></div>
  </section>
  <section class="org-quick" aria-labelledby="quick-h">
    <h2 id="quick-h" class="sr">${esc(t('quick_actions'))}</h2>
    <button class="btn btn-p" data-org="create-post">${esc(t('create_post'))}</button>
    <button class="btn btn-g" data-org="tab" data-view="posts">${esc(t('view_posts'))}</button>
    <button class="btn btn-g" data-org="tab" data-view="apps">${esc(t('view_apps'))}</button>
    <button class="btn btn-g" data-org="tab" data-view="profile">${esc(t('edit_profile'))}</button>
  </section>
</div>`;
  },

  async view_posts() {
    const posts = await this.loadPosts();
    return `
<div class="org-posts">
  <header class="org-section-head">
    <h1>${esc(t('posts_h'))}</h1>
    <button class="btn btn-p" data-org="create-post">${esc(t('create_post'))}</button>
  </header>
  ${this.ok ? `<p class="org-ok">${esc(this.ok)}</p>` : ''}
  ${posts.length === 0 ? `<p class="org-empty">${esc(t('posts_empty'))}</p>` : `
  <div class="org-posts-list">
    ${posts.map(p => `
    <article class="org-post-card ${p.removed ? 'closed' : (p.expires && p.expires > Date.now() ? 'active' : 'paused')}" data-id="${p.id}">
      <div class="org-post-main">
        <h3>${esc(p.title)}</h3>
        <div class="org-post-meta">
          <span class="org-badge ${p.removed ? 'closed' : (p.expires && p.expires > Date.now() ? 'active' : 'paused')}">${p.removed ? 'Closed' : (p.expires && p.expires > Date.now() ? 'Active' : 'Paused')}</span>
          <span>${esc(p.place || '')}</span>
          <span>${p.expires ? new Date(p.expires).toLocaleDateString() : 'No expiry'}</span>
          <span>${p.napps || 0} ${esc(t('total_apps'))}</span>
        </div>
      </div>
      <div class="org-post-actions">
        <button class="btn btn-g btn-s" data-org="view-apps" data-id="${p.id}">${esc(t('view_apps'))}</button>
        <button class="btn btn-g btn-s" data-org="edit-post" data-id="${p.id}">${esc(t('edit_post_h').replace('Edit', '').replace('Modifier', '').replace('Hindura', ''))}</button>
        ${p.removed ? '' : p.expires && p.expires > Date.now() ? `<button class="btn btn-g btn-s" data-org="pause-post" data-id="${p.id}">${esc(t('pause'))}</button>` : `<button class="btn btn-p btn-s" data-org="reopen-post" data-id="${p.id}">${esc(t('reopen'))}</button>`}
        ${p.removed ? '' : `<button class="btn btn-g btn-s" data-org="close-post" data-id="${p.id}">${esc(t('close'))}</button>`}
      </div>
    </article>
    `).join('')}
  </div>
  `}
</div>`;
  },

  view_post_form() {
    const isEdit = !!this.postId;
    return `
<div class="org-post-form">
  <header class="org-section-head">
    <button class="btn btn-g" data-org="back">${esc(t('back'))}</button>
    <h1>${esc(isEdit ? t('edit_post_h') : t('create_post_h'))}</h1>
  </header>
  ${this.err ? `<p class="org-err" role="alert">${esc(this.err)}</p>` : ''}
  ${this.ok ? `<p class="org-ok">${esc(this.ok)}</p>` : ''}
  <form data-org-form="post" novalidate>
    <label class="org-f"><span>${esc(t('title'))} *</span><input name="title" maxlength="80" required></label>
    <label class="org-f"><span>${esc(t('role'))}</span><input name="role" maxlength="60"></label>
    <label class="org-f"><span>${esc(t('text'))}</span><textarea name="text" rows="5" maxlength="600"></textarea></label>
    <label class="org-f"><span>${esc(t('place'))}</span><input name="place" maxlength="80" placeholder="Kigali, Kimihurura"></label>
    <div class="org-row">
      <label class="org-f"><span>${esc(t('expires'))} *</span><input name="expires" type="date" required></label>
      <label class="org-f"><span>${esc(t('kind'))}</span><select name="kind"><option value="flyer">${esc(t('kind_flyer'))}</option><option value="urgent">${esc(t('kind_urgent'))}</option></select></label>
    </div>
    <div class="org-row">
      <label class="org-f"><span>${esc(t('cap'))}</span><input name="cap" type="number" min="0" value="0"></label>
      <label class="org-f"><span>${esc(t('country'))}</span><input name="country" value="RW" maxlength="2"></label>
    </div>
    <label class="org-f"><span>${esc(t('positions'))}</span><input name="positions" maxlength="200" placeholder="e.g., Waiter, Bartender, Cashier"></label>
    <button class="btn btn-p org-go ${this.busy === 'post' ? 'is-busy' : ''}" ${this.busy ? 'disabled' : ''}><span>${this.busy === 'post' ? '…' : esc(isEdit ? t('save') : t('create'))}</span></button>
  </form>
</div>`;
  },

  async view_apps() {
    if (!this.postId) return this.view_posts();
    const post = (await this.loadPosts()).find(p => p.id === this.postId);
    const apps = await this.loadApplicants(this.postId);
    return `
<div class="org-apps">
  <header class="org-section-head">
    <button class="btn btn-g" data-org="back-apps">${esc(t('back'))}</button>
    <h1>${esc(t('apps_h'))}: ${esc(post?.title || '')}</h1>
  </header>
  ${apps.length === 0 ? `<p class="org-empty">${esc(t('apps_empty'))}</p>` : `
  <table class="org-apps-table">
    <thead><tr><th>${esc(t('app_name'))}</th><th>${esc(t('app_phone'))}</th><th>${esc(t('app_email'))}</th><th>${esc(t('app_created'))}</th><th>${esc(t('app_status'))}</th><th>${esc(t('app_actions'))}</th></tr></thead>
    <tbody>
      ${apps.map(a => {
        const d = JSON.parse(a.data || '{}');
        return `<tr>
          <td>${esc(d.name || '')}</td>
          <td>${esc(d.phone || '')}</td>
          <td>${esc(d.email || '')}</td>
          <td>${new Date(a.created).toLocaleDateString()}</td>
          <td><span class="org-status-badge ${a.status || 'pending'}">${esc(t('status_' + (a.status || 'pending')) || (a.status || 'pending'))}</span></td>
          <td>
            <button class="btn btn-g btn-s" data-org="view-cv" data-id="${a.id}">${esc(t('view_cv'))}</button>
            <select data-org-status data-id="${a.id}" onchange="event.target.closest('table').dispatchEvent(new CustomEvent('org-status-change', {detail: {id: this.value, status: this.value}}))">
              ${STATUSES.map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${esc(t('status_' + s) || s)}</option>`).join('')}
            </select>
          </td>
        </tr>`;
      }).join('')}
    </tbody>
  </table>
  `}
</div>`;
  },

  async view_cv() {
    if (!this.appId) return this.view_apps();
    const cv = await this.loadCV(this.appId);
    const app = cv.application;
    const d = JSON.parse(app?.data || '{}');
    const photos = cv.photos || [];
    return `
<div class="org-cv">
  <header class="org-section-head">
    <button class="btn btn-g" data-org="back-apps">${esc(t('cv_back'))}</button>
    <h1>${esc(t('cv_h'))}</h1>
  </header>
  <div class="org-cv-grid">
    <div class="org-cv-main">
      <h2>${esc(d.name || '')}</h2>
      <div class="org-cv-meta">
        <p><strong>${esc(t('app_phone'))}:</strong> ${esc(d.phone || '')}</p>
        <p><strong>${esc(t('app_email'))}:</strong> ${esc(d.email || '')}</p>
        <p><strong>${esc(t('app_created'))}:</strong> ${new Date(app.created).toLocaleDateString()}</p>
      </div>
      <section><h3>Experience</h3><p>${esc(d.experience || '')}</p></section>
      <section><h3>Education</h3><p>${esc(d.education || '')}</p></section>
      <section><h3>Languages</h3><p>${esc(d.languages || '')}</p></section>
      <section><h3>About</h3><p>${esc(d.about || '')}</p></section>
    </div>
    <div class="org-cv-side">
      ${photos.length ? `
      <div class="org-cv-photos">
        ${photos.map(p => `<img src="data:${p.mime};base64,${btoa(String.fromCharCode(...new Uint8Array(p.data)))}" alt="Document ${p.n}">`).join('')}
      </div>` : `<p class="muted">No documents uploaded.</p>`}
      <form data-org-form="status" novalidate>
        <input type="hidden" name="appId" value="${this.appId}">
        <label class="org-f"><span>${esc(t('update_status'))}</span><select name="status">${STATUSES.map(s => `<option value="${s}">${esc(t('status_' + s) || s)}</option>`).join('')}</select></label>
        <label class="org-f"><span>${esc(t('note'))}</span><textarea name="note" rows="2" maxlength="200" placeholder="Optional note for the applicant"></textarea></label>
        <button class="btn btn-p org-go" type="submit">${esc(t('update_status'))}</button>
      </form>
    </div>
  </div>
</div>`;
  },

  view_profile() {
    const u = this.user;
    return `
<div class="org-profile">
  <header class="org-section-head">
    <button class="btn btn-g" data-org="back">${esc(t('back'))}</button>
    <h1>${esc(t('profile_h'))}</h1>
  </header>
  ${this.err ? `<p class="org-err" role="alert">${esc(this.err)}</p>` : ''}
  ${this.ok ? `<p class="org-ok">${esc(this.ok)}</p>` : ''}
  <form data-org-form="profile" novalidate>
    <label class="org-f"><span>${esc(t('name'))} *</span><input name="name" value="${esc(u.name || '')}" required></label>
    ${this.mode === 'partner' ? `
    <label class="org-f"><span>${esc(t('org_name'))} *</span><input name="org" value="${esc(u.org || '')}" required></label>
    ` : `
    <label class="org-f"><span>${esc(t('company'))} *</span><input name="company" value="${esc(u.company || '')}" required></label>
    `}
    <label class="org-f"><span>${esc(t('contact'))}</span><input name="contact" value="${esc(u.contact || '')}"></label>
    <label class="org-f"><span>${esc(t('phone'))}</span><input name="phone" type="tel" value="${esc(u.phone || '')}"></label>
    <label class="org-f"><span>${esc(t('email'))}</span><input name="email" type="email" value="${esc(u.email || '')}" disabled></label>
    <button class="btn btn-p org-go ${this.busy === 'profile' ? 'is-busy' : ''}" ${this.busy ? 'disabled' : ''}><span>${this.busy === 'profile' ? '…' : esc(t('save'))}</span></button>
  </form>
</div>`;
  }
};

// Initialize when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => ORG.init());
} else {
  ORG.init();
}

// Export for debugging
window.ORG = ORG;
})();