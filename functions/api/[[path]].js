// Elite Jobs Rwanda — website back-end (Cloudflare Pages Functions + D1 database).
//
// Public (the website):
//   GET  /api/urgent              urgent jobs that are live now
//   GET  /api/urgent/img/:id      a flyer image
//   POST /api/urgent/apply        a 3-chapter application with 3 photos
// Hub only (needs the secret HUB_TOKEN, set in Cloudflare):
//   GET  /api/hub/posts           the live posts (ended or taken-down posts are deleted, no copy kept)
//   POST /api/hub/posts           publish an urgent job (flyer + lifetime)
//   POST /api/hub/posts/:id/remove   takes a post down for good (deleted)
//   GET  /api/hub/apps            applications the Hub hasn't collected yet
//   GET  /api/hub/apps/:id/photo/:n
//   POST /api/hub/apps/:id/ack    the Hub has them: delete them here (photos included)
//   GET  /api/hub/inquiries       "Message us" requests (name + phone) the Hub hasn't collected yet
//   POST /api/hub/inquiries/ack   the Hub has them: delete them here
//   GET  /api/hub/applications (+ /:id/file/:k, /ack)   the full open-job applications, for Hub 1.7.6 and later
//   POST /api/hub/status          application steps for "Where is my application?" (one-way codes, only what changed)
//   POST /api/hub/quota           the application limit: on/off, free count, and how many each person has left (one-way phone codes)
// Public: /api/account/*          job seeker accounts: signup, verify (SMS code), login, logout, forgot, me, profile, cv, delete
//         POST /api/inquire       the 4-chapter application for an open job (replaces WhatsApp): you, where & when, background, documents
//         POST /api/status        "Where is my application?": phone + last 4 ID digits (or birth year) → the steps
//         GET  /api/email-check   is this email address real enough to write to? (format, domain can receive mail, not disposable)
//
// The office Hub is never exposed to the internet: it calls this API, never the other way round.

import JOBS from '../../data/jobs.json';
import RW from '../../public/rw.json';
import CTRY from '../../public/countries.js';
import { mergeJourney } from '../../lib/journey.js';
import { employerAccount, partnerAccount, hubApi } from './orgs.js';

const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
const bad = (msg, s = 400) => json({ error: msg }, s);
const IMG = /^image\/(jpeg|png|webp)$/;
const now = () => Date.now();
const rid = p => p + '-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();
const clean = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, title TEXT, role TEXT, text TEXT, place TEXT, created INTEGER, expires INTEGER, removed INTEGER DEFAULT 0, mime TEXT, img BLOB, w INTEGER, h INTEGER, by TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS apps (id TEXT PRIMARY KEY, post_id TEXT, created INTEGER, data TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS abroadask (id TEXT PRIMARY KEY, created INTEGER, data TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS photos (app_id TEXT, n INTEGER, mime TEXT, data BLOB, PRIMARY KEY (app_id, n))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER, t INTEGER)`),
    // one row per person per job: a one-way fingerprint of the phone / ID number, never the number itself
    db.prepare(`CREATE TABLE IF NOT EXISTS applied (k TEXT PRIMARY KEY, post_id TEXT, t INTEGER)`),
    // "Message us" on open jobs: kept only until the Hub collects them
    db.prepare(`CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, created INTEGER, data TEXT)`),
    // one message per phone per job for 14 days: a one-way fingerprint, never the number itself
    db.prepare(`CREATE TABLE IF NOT EXISTS inq_seen (k TEXT PRIMARY KEY, t INTEGER)`),
    // the application limit (job seeker plans): the Hub sends how many applications each person has left, by a one-way code of the phone
    // "Where is my application?": the step each application has reached, under a one-way code of phone + ID digits or birth year
    // job seeker accounts: phone + password (PBKDF2), a session cookie, and SMS codes the Hub sends from the office
    db.prepare('CREATE TABLE IF NOT EXISTS email_identity (email TEXT PRIMARY KEY, uid TEXT UNIQUE NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS email_challenge (address TEXT PRIMARY KEY,purpose TEXT,uid TEXT,digest TEXT,issued INTEGER,tries INTEGER)'),
    db.prepare('CREATE INDEX IF NOT EXISTS email_issued ON email_challenge(issued)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, phone TEXT UNIQUE, name TEXT, pass TEXT, salt TEXT, ok INTEGER DEFAULT 0, created INTEGER, profile TEXT, cv BLOB, cv_mime TEXT, cv_name TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (k TEXT PRIMARY KEY, uid TEXT, exp INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS saved_jobs (uid TEXT NOT NULL, ref TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, ref))`),
    // every application sent from an account, merged on that account (My Elite → Journey): only what it was, never the answers, photos or ID
    db.prepare(`CREATE TABLE IF NOT EXISTS myapps (id TEXT PRIMARY KEY, uid TEXT, kind TEXT, job TEXT, title TEXT, ref TEXT, t INTEGER)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS myapps_uid ON myapps (uid, t)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS crsstat (id TEXT PRIMARY KEY, status TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS appst (ref TEXT PRIMARY KEY, uid TEXT, data TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS appact (id TEXT PRIMARY KEY, uid TEXT, ref TEXT, act TEXT, text TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS smscodes (phone TEXT PRIMARY KEY, code TEXT, why TEXT, t INTEGER, tries INTEGER DEFAULT 0, plain TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS st (h TEXT PRIMARY KEY, data TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS quota (id INTEGER PRIMARY KEY, data TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS qused (id TEXT PRIMARY KEY, h TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS inq_files (inq_id TEXT, k TEXT, mime TEXT, name TEXT, size INTEGER, data BLOB, PRIMARY KEY (inq_id, k))`),
    // CV plans: one row per payment. A plan opens only when its row is 'paid' (mobile money said so, or Admin confirmed it in the Hub).
    db.prepare(`CREATE TABLE IF NOT EXISTS cvpay (id TEXT PRIMARY KEY, uid TEXT, phone TEXT, plan TEXT, usd REAL, rwf INTEGER, rate REAL, via TEXT, net TEXT, ref TEXT, xref TEXT, status TEXT, created INTEGER, done INTEGER, by TEXT, note TEXT)`),
    db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS cvpay_ref ON cvpay(ref)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT, t INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS coursereg (id TEXT PRIMARY KEY, created INTEGER, data TEXT)`),
    // job photos chosen from Pixabay in the Hub: Pixabay doesn't allow showing its photos from its own address, so we keep our copy
    db.prepare(`CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, mime TEXT, data BLOB, size INTEGER, src TEXT, page TEXT, by TEXT, tags TEXT, t INTEGER)`),
    // Phase 2: Employer / Partner accounts and Hub decisions
    db.prepare(`CREATE TABLE IF NOT EXISTS employer_accounts (id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, pass TEXT, salt TEXT, company TEXT, contact TEXT, phone TEXT, status TEXT DEFAULT 'pending', created INTEGER, approved INTEGER, approved_by TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS partner_accounts (id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, pass TEXT, salt TEXT, org TEXT, contact TEXT, phone TEXT, status TEXT DEFAULT 'pending', created INTEGER, approved INTEGER, approved_by TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS audit_decisions (id TEXT PRIMARY KEY, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, nonce TEXT NOT NULL, action TEXT NOT NULL, by TEXT, note TEXT, created INTEGER, UNIQUE(entity_type, entity_id, nonce))`)
  ]);
  // posts made before “Endover” cards existed get the new columns added in place
  const cols = (await db.prepare(`PRAGMA table_info(posts)`).all()).results.map(c => c.name);
  const postAdd = [['tpl', 'TEXT'], ['meta', 'TEXT'], ['positions', 'TEXT'], ['rules', 'TEXT'], ['employer_id', 'TEXT'], ['kind', `TEXT DEFAULT 'flyer'`], ['tmime', 'TEXT'], ['thumb', 'BLOB'], ['country', `TEXT DEFAULT 'RW'`], ['cap', 'INTEGER DEFAULT 0'], ['napps', 'INTEGER DEFAULT 0']].filter(c => !cols.includes(c[0]));
  for (const [n, t] of postAdd) { try { await db.prepare(`ALTER TABLE posts ADD COLUMN ${n} ${t}`).run(); } catch (e) { /* another request added it first */ } }
  // users table: add account_type, badges, and other columns
  const ucols = (await db.prepare(`PRAGMA table_info(users)`).all()).results.map(c => c.name);
  if (!ucols.includes('account_type')) { try { await db.prepare(`ALTER TABLE users ADD COLUMN account_type TEXT`).run(); } catch (e) {} }
  if (!ucols.includes('badges')) { try { await db.prepare(`ALTER TABLE users ADD COLUMN badges TEXT`).run(); } catch (e) {} }
  if (!ucols.includes('gsub')) { try { await db.prepare(`ALTER TABLE users ADD COLUMN gsub TEXT`).run(); } catch (e) {} }
  if (!ucols.includes('vf')) { try { await db.prepare(`ALTER TABLE users ADD COLUMN vf INTEGER DEFAULT 0`).run(); await db.prepare(`UPDATE users SET vf=1 WHERE ok=1`).run(); } catch (e) {} }
  ready = true;
}
const SAL = new Set(['month', 'week', 'day', 'hour', 'job']);
// our own stored photos (from Pixabay, via the Hub) — the only photo addresses the website accepts
const MEDIA = /^\/api\/media\/[A-Za-z0-9_-]{6,40}$/;
// photos for posts made without their own: the Hub fills these groups from Pixabay (tpl:hosp, job:waiter, field:hospitality …)
// ---- Training & courses: the Hub keeps the list (Admin, IT, the Training coach); the website shows it and takes registrations ----
const CRS_ID = /^[a-z0-9][a-z0-9-]{2,39}$/;
function cleanCourse(c) {
  c = c || {}; const id = String(c.id || ''); if (!CRS_ID.test(id)) return null;
  const list = (v, n, max) => (Array.isArray(v) ? v : []).map(x => clean(x, max)).filter(Boolean).slice(0, n);
  const num = (v, lo, hi) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : null; };
  const title = clean(c.title, 80); if (title.length < 3) return null;
  const starts = /^\d{4}-\d{2}-\d{2}$/.test(c.starts || '') ? c.starts : '';
  const seats = num(c.seats, 0, 500), left = num(c.left, 0, 500);
  return { id, title, field: /^[a-z-]{2,40}$/.test(c.field || '') ? c.field : 'other', summary: clean(c.summary, 300), learn: list(c.learn, 8, 100), who: clean(c.who, 160),
    duration: clean(c.duration, 40), schedule: clean(c.schedule, 80), place: clean(c.place, 60), starts, sessions: list(c.sessions, 4, 30), seats, left: left == null ? seats : left,
    fee: clean(c.fee, 40), cert: clean(c.cert, 80), status: ['open', 'full', 'soon'].includes(c.status) ? c.status : 'open', photo: MEDIA.test(c.photo || '') ? c.photo : '' };
}
async function courseList(db) { try { const r = await db.prepare(`SELECT v FROM kv WHERE k='courses'`).first(); return r ? JSON.parse(r.v) : []; } catch (e) { return []; } }
async function fieldPics(db) { try { const r = await db.prepare(`SELECT v FROM kv WHERE k='fieldpics'`).first(); return r ? JSON.parse(r.v) : {}; } catch (e) { return {}; } }
const JOBW = ['data entry', 'waitress', 'waiter', 'bartender', 'barman', 'cashier', 'accountant', 'receptionist', 'supervisor', 'manager', 'driver', 'salesperson', 'sales', 'counter', 'nurse', 'chef', 'cook', 'cleaner', 'teacher', 'mason', 'electrician', 'plumber', 'mechanic', 'tailor', 'hairdresser', 'barber', 'farmer', 'housekeeper', 'nanny', 'guard', 'welder', 'carpenter', 'pharmacist', 'doctor', 'baker', 'storekeeper', 'dishwasher', 'gardener', 'secretary'];
function defaultPics(FP, tpl, title) { const t = String(title || '').toLowerCase(), w = JOBW.find(x => t.includes(x)); const L = [...((w && FP['job:' + w.replace(/ /g, '-')]) || []), ...(FP['tpl:' + tpl] || []), ...(FP['tpl:gen'] || [])]; return [...new Set(L)].slice(0, 2); }
const QP = (req, k) => new URL(req.url).searchParams.get(k) === '1';   // ?closed=1 / ?archive=1
const TPLS = new Set(['hosp', 'clean', 'secur', 'drive', 'tech', 'fin', 'sales', 'health', 'build', 'edu', 'office', 'gen']);
function cleanMeta(m) {
  m = m || {}; const n = v => { v = Math.round(Number(v)); return v > 0 && v < 1e9 ? v : 0 };
  const list = (a, max, len) => (Array.isArray(a) ? a : []).map(x => clean(x, len)).filter(Boolean).slice(0, max);
  return { cat: TPLS.has(m.cat) ? m.cat : 'gen', type: clean(m.type, 30), salMin: n(m.salMin), salMax: n(m.salMax), per: SAL.has(m.per) ? m.per : 'month', neg: !!m.neg,
    loc: clean(m.loc, 80), openings: Math.min(n(m.openings), 999) || 1, exp: clean(m.exp, 40), edu: clean(m.edu, 40), req: list(m.req, 8, 70), duties: list(m.duties, 8, 100), ben: list(m.ben, 6, 30), desc: clean(m.desc, 600),
    photos: (Array.isArray(m.photos) ? m.photos : []).map(String).filter(u => MEDIA.test(u)).slice(0, 2),
    job: /^[a-z0-9][a-z0-9-]{1,79}$/.test(String(m.job || '')) ? String(m.job) : '',   // the open position this urgent post boosts (one position, not a copy)
    credit: list(m.credit, 2, 60), country: CTRY.code(m.country) || 'RW', cur: CTRY.CURS.includes(String(m.cur || '').toUpperCase()) ? String(m.cur).toUpperCase() : CTRY.cur(m.country) };
}
// what an urgent post asks of applicants — set when posting in the Hub: CV, diploma, and who the employer is looking for
function cleanRules(r) { r = r || {}; return { cv: !!r.cv, dip: !!r.dip, gender: ['f', 'm'].includes(r.gender) ? r.gender : 'any' }; }
const readRules = t => { try { return cleanRules(JSON.parse(t || '{}')) } catch (e) { return cleanRules({}) } };
function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// ---- the application limit ----
// The Hub (the office) decides who has how many applications left and sends it here every minute. Applications made since
// the Hub last collected them are counted here too (qused), so nobody gets past the limit between two collections.
const nine = ph => { const d = String(ph || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
const qhash = async k => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ejq:' + k)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 24);
async function quotaLeft(db, phone) {
  const q = await db.prepare(`SELECT data FROM quota WHERE id=1`).first(); let Q = null; try { Q = q ? JSON.parse(q.data) : null } catch (e) {}
  const k = nine(phone); if (!Q || !Q.on || !k) return { on: false };
  const h = await qhash(k), base = Q.people && Q.people[h] !== undefined ? Number(Q.people[h]) : Number(Q.free) || 0;
  const u = await db.prepare(`SELECT COUNT(*) n FROM qused WHERE h=?`).bind(h).first();
  return { on: true, h, left: base - ((u && u.n) || 0), free: Number(Q.free) || 0, plan: (Q.plans && Q.plans[h]) || null };
}
const LIMIT_MSG = q => `You have no applications left on your Elitejobs account${q.free ? ` (everyone gets ${q.free} free)` : ''}. To keep applying, get an Elitejobs plan: visit our office in Kigali or call +250 782 091 442.`;

export async function onRequest(ctx) {
  const { request: req, env, params } = ctx;
  const parts = [].concat(params.path || []).filter(Boolean), m = req.method;
  if (parts[0] === 'ping') return new Response('ok', { headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' } });   // the app checks it has real internet
  if (!env.DB) return bad('The website database isn’t connected yet.', 503);
  const db = env.DB; await setup(db);
  try {
    // ---------------- public ----------------
    if (parts[0] === 'pay' && parts[1] === 'paypack') {
      if (m === 'HEAD' || m === 'GET') return new Response(null, { status: 200 });
      if (m !== 'POST' || !env.PAYPACK_WEBHOOK_SECRET) return bad('Not found', 404);
      const raw = await req.text(), sig = req.headers.get('X-Paypack-Signature') || '';
      if (!sameSecret(sig, await b64hmac(env.PAYPACK_WEBHOOK_SECRET, raw))) return bad('Not allowed', 401);
      let ev = {}; try { ev = JSON.parse(raw) } catch (e) {} const d = ev.data || {};
      const row = d.ref && await db.prepare(`SELECT * FROM cvpay WHERE xref=? AND via='paypack'`).bind(String(d.ref)).first();
      if (row) await paySettle(db, row, String(d.status).toLowerCase() === 'successful', d.amount, d.ref, 'Not approved');
      return json({ ok: true });
    }
    if (parts[0] === 'urgent') {
      if (parts.length === 1 && m === 'GET') {
        await purge(db);
        const offset = Number(new URL(req.url).searchParams.get('offset') || 0);
        if (!Number.isSafeInteger(offset) || offset < 0) return bad('Invalid offset');
        const r = await db.prepare(`SELECT id,title,role,text,place,created,expires,w,h,kind,tpl,meta,positions,rules,country,cap,napps,(img IS NOT NULL) AS hasimg,(thumb IS NOT NULL) AS hasthumb FROM posts WHERE removed=0 AND ${QP(req, 'closed') ? 'expires<=? AND expires>?' : 'expires>?'} ORDER BY ${QP(req, 'closed') ? 'expires' : 'created'} DESC, id DESC LIMIT 200 OFFSET ?`).bind(...(QP(req, 'closed') ? [now(), now() - 90 * 864e5] : [now()]), offset).all();
        const FP = await fieldPics(db);
        const tot = (await db.prepare(`SELECT COUNT(*) n FROM posts WHERE removed=0 AND ${QP(req, 'closed') ? 'expires<=? AND expires>?' : 'expires>?'}`).bind(...(QP(req, 'closed') ? [now(), now() - 90 * 864e5] : [now()])).first()).n; return json({ total: tot, posts: r.results.map(({ hasimg, hasthumb, meta, kind, positions, rules, cap, napps, ...p }) => {
          let m = null; try { m = meta ? JSON.parse(meta) : null } catch (e) {}
          if (m) { const own = (m.photos || []).filter(u => MEDIA.test(u)); if (own.length !== (m.photos || []).length) m.credit = []; m.photos = own; if (!own.length && kind === 'card') { m.photos = defaultPics(FP, p.tpl, p.title); m.credit = []; } }
          let ps = []; try { ps = positions ? JSON.parse(positions) : [] } catch (e) {}
          return { ...p, kind: kind || 'flyer', meta: m, positions: ps, rules: readRules(rules), full: !!cap && (napps || 0) >= cap, img: hasimg ? `/api/urgent/img/${p.id}` : null, thumb: hasthumb ? `/api/urgent/img/${p.id}?s=t` : (hasimg ? `/api/urgent/img/${p.id}` : null) };
        }) }, 200, { 'Cache-Control': 'public, max-age=20' });
      }
      if (parts[1] === 'img' && parts[2] && m === 'GET') {
        const small = new URL(req.url).searchParams.get('s') === 't';
        const p = await db.prepare(`SELECT mime,img,tmime,thumb FROM posts WHERE id=?`).bind(parts[2]).first();
        if (!p || !p.img) return bad('Not found', 404);
        if (small && p.thumb) return new Response(new Uint8Array(p.thumb), { headers: { 'Content-Type': p.tmime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
        if (small) return new Response(new Uint8Array(p.img), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'public, max-age=600' } });   // no small copy yet: the full flyer, kept only briefly so the small one is used once it exists
        return new Response(new Uint8Array(p.img), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
      }
      if (parts[1] === 'apply' && m === 'POST') { const u = await me(req, db); if (!u || !u.ok) return needAccount(); return apply(req, db, u); }
    }
    if (parts[0] === 'inquire' && parts.length === 1 && m === 'POST') { const u = await me(req, db); if (!u || !u.ok) return needAccount(); return inquire(req, db, u); }
    if (parts[0] === 'abroad' && parts[1] === 'ask' && m === 'POST') {   // "Tell us where you would like to work" on the Abroad page
      const u = await me(req, db); if (!u || !u.ok) return needAccount();
      if (!u.phone) return bad('Add your phone number in My Elite first.');
      const ip = req.headers.get('CF-Connecting-IP') || 'local', k = `abr:${ip}:${Math.floor(now() / 36e5)}`;
      const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first(); if (h && h.n >= 6) return bad('Too many messages from this connection. Please try again in an hour.', 429);
      const b = await req.json().catch(() => ({})); if (clean(b.website)) return json({ ok: true });
      const name = clean(b.name, 60) || u.name, phone = rwPhone(u.phone), country = CTRY.code(b.country), work = clean(b.work, 60);
      if (name.split(' ').filter(Boolean).length < 2) return bad('Write your first name and your last name.');
      if (!phone) return bad('Write a Rwandan phone number, like 0788 123 456.');
      if (!country || country === 'RW') return bad('Choose the country where you would like to work.');
      if (work.length < 2) return bad('Write the work you do.');
      const aq = rid('AQ');
      await db.batch([db.prepare(`INSERT INTO abroadask (id,created,data) VALUES (?,?,?)`).bind(aq, now(), JSON.stringify({ name, phone, country, work, lang: clean(b.lang, 2), mid: u.id })),
        db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now())]);
      await recordMine(db, u.id, { kind: 'ask', job: country, title: `${work} · ${CTRY.name ? CTRY.name(country) : country}`, ref: aq });
      return json({ ok: true });
    }
    if (parts[0] === 'account') return account(req, db, parts, env);
    if (parts[0] === 'status' && parts.length === 1 && m === 'POST') {
      const ip = req.headers.get('CF-Connecting-IP') || 'local', k = `st:${ip}:${Math.floor(now() / 36e5)}`;
      const hit = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
      if (hit && hit.n >= 20) return bad('Too many checks from this connection. Try again in an hour.', 429);
      await db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()).run();
      const b = await req.json().catch(() => ({})), ph = nine(b.phone), code = String(b.code || '').replace(/\D/g, '');
      if (!ph) return bad('Write the phone number you applied with.');
      if (code.length !== 4) return bad('Write the last 4 digits of your ID number, or your year of birth.');
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ejs:' + ph + '|' + code)))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
      const r = await db.prepare(`SELECT data,t FROM st WHERE h=?`).bind(h).first();
      let list = []; try { list = r ? JSON.parse(r.data) : [] } catch (e) {}
      return json({ ok: true, list, updated: r ? r.t : 0 });
    }
    if (parts[0] === 'email-check' && m === 'GET') {
      const ip = req.headers.get('CF-Connecting-IP') || 'local', k = `em:${ip}:${Math.floor(now() / 36e5)}`;
      const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
      if (h && h.n >= 40) return bad('Too many checks. Try again later.', 429);
      await db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()).run();
      return json(await emailCheck(new URL(req.url).searchParams.get('e')));
    }
    // ---------------- Employer shortlist: a private link the Hub makes; no contacts are shown ----------------
    if (parts[0] === 'shortlist' && /^[A-Za-z0-9_-]{24,64}$/.test(parts[1] || '')) {
      const row = await db.prepare(`SELECT v FROM kv WHERE k=?`).bind('sl:' + parts[1]).first();
      if (!row) return bad('This link has ended. Ask Elite Jobs Rwanda for a new one.', 404);
      const S = JSON.parse(row.v); if (S.until < now()) return bad('This link has ended. Ask Elite Jobs Rwanda for a new one.', 410);
      if (m === 'GET' && parts.length === 2) return json({ title: S.title, employer: S.employer, until: S.until, people: S.people.map(({ i, name, mark, points, pick }) => ({ i, name, mark, points, pick: pick || null })) });
      if (m === 'POST' && parts[2] === 'pick') {
        const k = 'slh:' + (req.headers.get('CF-Connecting-IP') || 'x'); const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
        if (h && h.n >= 120) return bad('Too many taps. Try again later.', 429);
        await db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()).run();
        const b = await req.json().catch(() => ({})), p = S.people.find(x => x.i === Number(b.i)); if (!p) return bad('Not found', 404);
        if (!['interview', 'no', null].includes(b.pick)) return bad('Choose Interview or Not this one.');
        p.pick = b.pick ? { v: b.pick, t: now(), note: String(b.note || '').replace(/[<>]/g, '').slice(0, 300) } : null;
        await db.prepare(`UPDATE kv SET v=?, t=? WHERE k=?`).bind(JSON.stringify(S), now(), 'sl:' + parts[1]).run();
        return json({ ok: true });
      }
      return bad('Not found', 404);
    }
    // ---------------- our stored job photos ----------------
    if (parts[0] === 'media' && parts[1] && m === 'GET') {
      if (!/^[A-Za-z0-9_-]{6,40}$/.test(parts[1])) return bad('Not found', 404);
      const r = await db.prepare(`SELECT mime,data FROM media WHERE id=?`).bind(parts[1]).first();
      if (!r) return bad('Not found', 404);
      return new Response(new Uint8Array(r.data), { headers: { 'Content-Type': r.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
    }
    if (parts[0] === 'courses' && parts.length === 1 && m === 'GET') return new Response(JSON.stringify({ courses: await courseList(db) }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' } });
    if (parts[0] === 'courses' && parts[1] === 'register' && m === 'POST') {   // register for a course (or ask to be told when one opens), from the person's own account
      const u = await me(req, db); if (!u || !u.ok) return needAccount();
      if (!u.phone) return bad('Add your phone number in My Elite first.');
      const ip = req.headers.get('CF-Connecting-IP') || 'local', k = `crs:${ip}:${Math.floor(now() / 36e5)}`;
      const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first(); if (h && h.n >= 8) return bad('Too many registrations from this connection. Please try again in an hour.', 429);
      const b = await req.json().catch(() => ({})); if (clean(b.website)) return json({ ok: true });
      if (b.consent !== true) return bad('Please agree that our team may call you about this course.');
      const L = await courseList(db), notify = b.course === '_notify';
      const c = notify ? null : L.find(x => x.id === b.course);
      if (!notify && !c) return bad('This course is no longer open. Choose another one.');
      if (c && c.status !== 'open') return bad(c.status === 'full' ? 'This course is full. Choose another one, or ask us to tell you when it opens again.' : 'This course is not open for registration yet.');
      if (c && c.seats && c.left === 0) return bad('This course is full. Choose another one.');
      const job = notify ? '_notify' : c.id;
      const dup = await db.prepare(`SELECT id FROM myapps WHERE uid=? AND kind='course' AND job=?`).bind(u.id, job).first();
      if (dup) return bad(notify ? 'We already have your request. We will tell you when a course opens.' : 'You are already registered for this course. Our team will call you.', 409);
      const session = c && c.sessions.includes(b.session) ? b.session : '', field = notify ? clean(b.field, 40) : c.field;
      const id = rid('CR'), data = { course: job, title: notify ? 'Tell me when a course opens' : c.title, field, session, note: clean(b.note, 200), name: u.name, phone: rwPhone(u.phone), lang: clean(b.lang, 2), mid: u.id };
      await db.batch([db.prepare(`INSERT INTO coursereg (id,created,data) VALUES (?,?,?)`).bind(id, now(), JSON.stringify(data)),
        db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now())]);
      await recordMine(db, u.id, { kind: 'course', job, title: data.title, ref: id });
      return json({ ok: true, id });
    }
    if (parts[0] === 'fieldpics' && m === 'GET') return new Response(JSON.stringify(await fieldPics(db)), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' } });
    // ---------------- Hub only ----------------
    if (parts[0] === 'hub') {
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.HUB_TOKEN || !sameSecret(tok, env.HUB_TOKEN)) return bad('Not allowed', 401);
      if (parts[1] === 'media' && m === 'POST') {                                  // a photo uploaded in the Hub's Category photos (or, before Dec 2026, chosen from Pixabay): we keep our own copy
        const b = await req.json().catch(() => ({})), mime = String(b.mime || '');
        if (!/^image\/(jpeg|png|webp)$/.test(mime) || typeof b.b64 !== 'string') return bad('A JPEG, PNG or WebP photo is needed.');
        const data = b64(b.b64); if (!data || data.length < 2000 || data.length > 1.6e6) return bad('The photo must be under 1.5 MB.');
        const sig = [...data.slice(0, 4)].map(x => x.toString(16).padStart(2, '0')).join('');
        if (!(sig.startsWith('ffd8') || sig === '89504e47' || sig === '52494646')) return bad('That file is not a photo.');
        const id = 'px' + [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 20);
        await db.prepare(`INSERT INTO media (id,mime,data,size,src,page,by,tags,t) VALUES (?,?,?,?,?,?,?,?,?)`).bind(id, mime, data, data.length, b.src === 'upload' ? 'upload' : 'pixabay',
          /^https:\/\/pixabay\.com\//.test(b.page || '') ? String(b.page).slice(0, 300) : '', clean(b.by, 60), clean(b.tags, 120), now()).run();
        return json({ ok: true, url: '/api/media/' + id });
      }
      if (parts[1] === 'mediaprune' && m === 'POST') {                             // delete stored photos nothing uses any more (older than an hour)
        const keep = new Set(Object.values(await fieldPics(db)).flat());
        const posts = (await db.prepare(`SELECT meta FROM posts WHERE meta IS NOT NULL`).all()).results || [];
        for (const r of posts) { try { (JSON.parse(r.meta).photos || []).forEach(u => keep.add(u)); } catch (e) {} }
        const all = (await db.prepare(`SELECT id FROM media WHERE t < ?`).bind(now() - 36e5).all()).results || [];
        const gone = all.map(r => r.id).filter(id => !keep.has('/api/media/' + id));
        for (let i = 0; i < gone.length; i += 50) { const part = gone.slice(i, i + 50); await db.prepare(`DELETE FROM media WHERE id IN (${part.map(() => '?').join(',')})`).bind(...part).run(); }
        return json({ ok: true, deleted: gone.map(id => '/api/media/' + id) });
      }
      if (parts[1] === 'courses' && m === 'POST') {                                // the course list, kept in the Hub
        const b = await req.json().catch(() => ({})), seen = new Set();
        const out = (Array.isArray(b.courses) ? b.courses : []).slice(0, 60).map(cleanCourse).filter(c => c && !seen.has(c.id) && seen.add(c.id));
        await db.prepare(`INSERT INTO kv (k,v,t) VALUES ('courses',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, t=excluded.t`).bind(JSON.stringify(out), now()).run();
        return json({ ok: true, n: out.length });
      }
      if (parts[1] === 'course-regs' && parts.length === 2 && m === 'GET') {        // registrations: the Hub collects them, then the website deletes its copy
        const r = await db.prepare(`SELECT id,created,data FROM coursereg ORDER BY created ASC LIMIT 200`).all();
        return json({ regs: r.results.map(x => ({ id: x.id, created: x.created, ...JSON.parse(x.data || '{}') })) });
      }
      if (parts[1] === 'app-status' && m === 'POST') {                             // the application cycle, per application made from an account (Hub → My Elite)
        const b = await req.json().catch(() => ({})), OK = ['submitted', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'];
        const L = (Array.isArray(b.items) ? b.items : []).slice(0, 500).map(x => x && ({ ref: clean(x.ref, 40), uid: clean(x.uid, 40), st: OK.includes(x.st) ? x.st : '',
          hist: (Array.isArray(x.hist) ? x.hist : []).slice(-12).map(h => ({ st: OK.includes(h && h.st) ? h.st : '', t: Number(h && h.t) || 0 })).filter(h => h.st),
          result: x.result && Number(x.result.s20) >= 0 && Number(x.result.s20) <= 20 ? { s20: Math.round(Number(x.result.s20) * 10) / 10, note: clean(x.result.note, 400) } : null,
          appeal: x.appeal && ['sent', 'accepted', 'kept'].includes(x.appeal.st) ? { st: x.appeal.st, answer: clean(x.appeal.answer, 400) } : null })).filter(x => x && x.ref && x.uid && x.st);
        for (let i = 0; i < L.length; i += 50) await db.batch(L.slice(i, i + 50).map(x => db.prepare(`INSERT INTO appst (ref,uid,data,t) VALUES (?,?,?,?) ON CONFLICT(ref) DO UPDATE SET uid=excluded.uid, data=excluded.data, t=excluded.t`).bind(x.ref, x.uid, JSON.stringify(x), now())));
        return json({ ok: true, n: L.length });
      }
      if (parts[1] === 'app-acts' && parts.length === 2 && m === 'GET') {           // withdrawals and appeals made in My Elite, for the Hub to collect
        const r = await db.prepare(`SELECT id,uid,ref,act,text,t FROM appact ORDER BY t ASC LIMIT 200`).all();
        return json({ acts: r.results || [] });
      }
      if (parts[1] === 'app-acts' && parts[2] === 'ack' && m === 'POST') {
        const b = await req.json().catch(() => ({})), ids = (Array.isArray(b.ids) ? b.ids : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 200);
        if (ids.length) await db.batch(ids.map(id => db.prepare(`DELETE FROM appact WHERE id=?`).bind(id)));
        return json({ ok: true, n: ids.length });
      }
      if (parts[1] === 'course-status' && m === 'POST') {                          // what the office did with each course registration, shown to the person in My Elite → Journey
        const b = await req.json().catch(() => ({})), ok = ['new', 'called', 'noanswer', 'enrolled', 'no'];
        const L = (Array.isArray(b.items) ? b.items : []).slice(0, 500).map(x => ({ id: clean(x && x.id, 40), status: String(x && x.status || ''), t: Math.round(Number(x && x.t)) || now() })).filter(x => x.id && ok.includes(x.status));
        for (let i = 0; i < L.length; i += 50) await db.batch(L.slice(i, i + 50).map(x => db.prepare(`INSERT INTO crsstat (id,status,t) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status, t=excluded.t`).bind(x.id, x.status, x.t)));
        return json({ ok: true, n: L.length });
      }
      if (parts[1] === 'course-regs' && parts[2] === 'ack' && m === 'POST') {
        const b = await req.json().catch(() => ({})), ids = (Array.isArray(b.ids) ? b.ids : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 200);
        if (ids.length) await db.batch(ids.map(id => db.prepare(`DELETE FROM coursereg WHERE id=?`).bind(id)));
        return json({ ok: true, n: ids.length });
      }
      if (parts[1] === 'fieldpics' && m === 'POST') {                              // default photos for each field and job, filled from Pixabay by the Hub
        const b = await req.json().catch(() => ({})), out = {};
        for (const [k, v] of Object.entries(b.map || {}).slice(0, 120)) if (/^(tpl|job|field):[a-z-]{2,40}$/.test(k)) { const L = (Array.isArray(v) ? v : []).map(String).filter(u => MEDIA.test(u)).slice(0, 8); if (L.length) out[k] = L; }
        await db.prepare(`INSERT INTO kv (k,v,t) VALUES ('fieldpics',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, t=excluded.t`).bind(JSON.stringify(out), now()).run();
        return json({ ok: true, groups: Object.keys(out).length });
      }
      if (parts[1] === 'badges' && m === 'POST') {                                 // earned badges, sent by the Hub only with the person's consent
        const b = await req.json().catch(() => ({})), ph = nine(b.phone); if (!ph) return bad('Phone needed.');
        const items = (Array.isArray(b.items) ? b.items : []).slice(0, 8).map(x => ({ k: String(x.k || '').slice(0, 20), t: Number(x.t) || 0 })).filter(x => /^[a-z]+$/.test(x.k));
        const r = await db.prepare(`UPDATE users SET badges=? WHERE phone=?`).bind(b.consent ? JSON.stringify(items) : null, ph).run();
        return json({ ok: true, member: !!(r.meta && r.meta.changes) });
      }
      if (parts[1] === 'ratings' && m === 'GET') {                                 // private ratings from placed workers, for the office only
        const r = (await db.prepare(`SELECT v FROM kv WHERE k LIKE 'rt:%' ORDER BY t DESC LIMIT 500`).all()).results || [];
        return json({ list: r.map(x => { const v = JSON.parse(x.v); return { ref: v.ref, title: v.title, stars: v.stars, note: v.note, t: v.t } }) });
      }
      if (parts[1] === 'shortlist' && m === 'POST' && parts.length === 2) {          // make a private link for an employer
        const b = await req.json().catch(() => ({})), id = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 32);
        const people = (Array.isArray(b.people) ? b.people : []).slice(0, 30).map((x, i) => ({ i, ref: String(x.ref || '').slice(0, 80), name: String(x.name || '').replace(/[<>]/g, '').slice(0, 40), mark: x.mark == null ? null : Math.max(0, Math.min(20, Number(x.mark) || 0)), points: (Array.isArray(x.points) ? x.points : []).slice(0, 5).map(t => String(t).replace(/[<>]/g, '').slice(0, 120)) }));
        if (!people.length) return bad('Add at least one person.');
        const S = { title: String(b.title || '').replace(/[<>]/g, '').slice(0, 80), employer: String(b.employer || '').replace(/[<>]/g, '').slice(0, 80), until: now() + Math.min(30, Math.max(1, Number(b.days) || 7)) * 864e5, people };
        await db.prepare(`INSERT INTO kv (k,v,t) VALUES (?,?,?)`).bind('sl:' + id, JSON.stringify(S), now()).run();
        return json({ id, url: 'https://elitejobsrwanda.com/s/#' + id });
      }
      if (parts[1] === 'shortlist' && m === 'GET' && parts[2]) {                   // read the employer's answers
        const row = await db.prepare(`SELECT v FROM kv WHERE k=?`).bind('sl:' + parts[2]).first(); if (!row) return bad('Not found', 404);
        const S = JSON.parse(row.v); return json({ until: S.until, people: S.people.map(({ i, ref, name, pick }) => ({ i, ref, name, pick: pick || null })) });
      }
      if (parts[1] === 'posts' && parts.length === 2 && m === 'GET') {
        await purge(db);
        const r = await db.prepare(`SELECT id,title,role,text,place,created,expires,removed,by,kind,tpl,meta,positions,rules,country,cap,napps,(img IS NOT NULL) AS hasimg,(thumb IS NOT NULL) AS hasthumb FROM posts WHERE removed=0 AND expires${QP(req, 'archive') ? '<=' : '>'}? ORDER BY created DESC LIMIT 1000`).bind(now()).all();   // every live job, so the Hub can edit or take down each one
        const counts = await db.prepare(`SELECT post_id, COUNT(*) n FROM apps GROUP BY post_id`).all();
        return json({ posts: r.results.map(p => { let mt = null, ps = []; try { mt = p.meta ? JSON.parse(p.meta) : null } catch (e) {} try { ps = p.positions ? JSON.parse(p.positions) : [] } catch (e) {} return { ...p, meta: mt, positions: ps, rules: readRules(p.rules) } }), waiting: Object.fromEntries(counts.results.map(c => [c.post_id, c.n])) });
      }
      if (parts[1] === 'posts' && parts.length === 2 && m === 'POST') {
        const b = await req.json();
        {   // refuse data that would be silently misread: an unknown pay period, currency or country, pay that runs backwards, experience text that would be cut
          const mm = b && typeof b.meta === 'object' && b.meta ? b.meta : {};
          if (mm.per !== undefined && mm.per !== '' && !SAL.has(mm.per)) return bad('The pay period must be month, week, day, hour or job.', 400);
          if (mm.cur && !/^[A-Za-z]{3}$/.test(String(mm.cur))) return bad('The currency must be a three-letter code.', 400);
          for (const c of [b.country, mm.country]) if (c && !CTRY.code(c)) return bad('That country is not recognised.', 400);
          if (+mm.salMin > 0 && +mm.salMax > 0 && +mm.salMin > +mm.salMax) return bad('The lowest pay is above the highest pay.', 400);
          if (mm.exp && String(mm.exp).length > 40) return bad('The experience text is too long (40 characters at most).', 400);
        }
        const title = clean(b.title, 80), img = b.image || {}, card = b.kind === 'card';
        if (title.length < 2) return bad('Give the job a title.');
        let bytes = null;
        if (!card) {
          if (!IMG.test(img.mime || '') || !img.b64) return bad('Add the flyer photo (JPG, PNG or WebP).');
          bytes = b64(img.b64); if (bytes.length > 2.5e6) return bad('The flyer is too large (2.5 MB at most).');
        }
        const meta = card ? cleanMeta(b.meta) : null, tpl = card ? (TPLS.has(b.tpl) ? b.tpl : 'gen') : null;
        if (card && !meta.loc) return bad('Add where the job is.');
        const expires = Math.min(Number(b.expires) || 0, now() + 90 * 864e5);
        if (expires <= now()) return bad('Choose when this post ends.');
        const id = clean(b.id, 40) || rid('UJ');
        const th = !card && b.thumb && IMG.test(b.thumb.mime || '') && b.thumb.b64 ? b64(b.thumb.b64) : null;
        await db.prepare(`INSERT OR REPLACE INTO posts (id,title,role,text,place,created,expires,removed,mime,img,w,h,by,kind,tpl,meta,positions,rules) VALUES (?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?,?,?)`)
          .bind(id, title, clean(b.role, 60), card ? meta.desc : clean(b.text, 600), card ? meta.loc : clean(b.place, 80), now(), expires, card ? null : img.mime, bytes, card ? null : Number(img.w) || null, card ? null : Number(img.h) || null, clean(b.by, 60), card ? 'card' : 'flyer', tpl, meta ? JSON.stringify(meta) : null, card ? null : JSON.stringify((Array.isArray(b.positions) ? b.positions : []).map(x => clean(x, 60)).filter(Boolean).slice(0, 12)), JSON.stringify(cleanRules(b.rules))).run();
        if (th && th.length < 3e5) await db.prepare(`UPDATE posts SET tmime=?,thumb=? WHERE id=?`).bind(b.thumb.mime, th, id).run();
        await db.prepare(`UPDATE posts SET country=?,cap=?,napps=0 WHERE id=?`).bind(CTRY.code(b.country) || (meta && meta.country) || 'RW', Math.max(0, Math.min(500, parseInt(b.cap, 10) || 0)), id).run();   // cap: the applicant limit (0 = no limit)   // Rwanda, or a country abroad (the Abroad page)
        return json({ ok: true, id });
      }
      // change a live post without taking it down: longer life, salary, place, text, the rules for applicants
      if (parts[1] === 'posts' && parts[3] === 'edit' && m === 'POST') {
        const p = await db.prepare(`SELECT * FROM posts WHERE id=? AND removed=0`).bind(parts[2]).first();
        if (!p) return bad('This post has ended or was taken down.', 404);
        const b = await req.json().catch(() => ({})), card = p.kind === 'card';
        const title = b.title !== undefined ? clean(b.title, 80) : p.title; if (title.length < 2) return bad('Give the job a title.');
        let expires = p.expires;
        if (b.expires !== undefined) { expires = Math.min(Number(b.expires) || 0, now() + 90 * 864e5); if (expires <= now()) return bad('Choose an end time in the future.'); }
        let meta = p.meta, text = p.text, place = p.place;
        if (card && b.meta) { let old = {}; try { old = JSON.parse(p.meta || '{}') } catch (e) {} const nm = cleanMeta({ ...old, ...b.meta }); if (!nm.loc) return bad('Add where the job is.'); meta = JSON.stringify(nm); text = nm.desc; place = nm.loc; } if (b.urgent === true) { let mm = {}; try { mm = JSON.parse(meta || '{}') } catch (e) {} mm.type = 'urgent'; meta = JSON.stringify(mm) }
        if (!card) { if (b.text !== undefined) text = clean(b.text, 600); if (b.place !== undefined) place = clean(b.place, 80); }
        const rules = b.rules ? JSON.stringify(cleanRules(b.rules)) : p.rules;
        let country = p.country || 'RW'; if (b.country !== undefined) country = CTRY.code(b.country) || 'RW'; else if (card && b.meta && b.meta.country) country = CTRY.code(b.meta.country) || country;
        if (card && meta) { let mm = {}; try { mm = JSON.parse(meta) } catch (e) {} if (mm.country !== country) { mm.country = country; if (!(b.meta && b.meta.cur)) mm.cur = CTRY.cur(country); meta = JSON.stringify(mm) } }
        let cap = p.cap || 0;
        if (b.cap !== undefined) { cap = Math.max(0, Math.min(500, parseInt(b.cap, 10) || 0)); if (cap && cap < (p.napps || 0)) return bad(`${p.napps} people already applied, so the limit can't go under ${p.napps}.`); }
        await db.prepare(`UPDATE posts SET title=?,expires=?,meta=?,text=?,place=?,rules=?,country=?,cap=? WHERE id=?`).bind(title, expires, meta, text, place, rules, country, cap, p.id).run();
        return json({ ok: true, id: p.id, expires, cap });
      }
      if (parts[1] === 'posts' && parts[3] === 'thumb' && m === 'POST') {   // a small copy of the flyer for the urgent list; the full flyer still opens when tapped
        const b = await req.json().catch(() => ({}));
        if (!IMG.test(b.mime || '') || !b.b64) return bad('Send a JPG, PNG or WebP.');
        const th = b64(b.b64); if (th.length > 3e5) return bad('The small copy is too large.');
        await db.prepare(`UPDATE posts SET tmime=?,thumb=? WHERE id=? AND img IS NOT NULL`).bind(b.mime, th, parts[2]).run();
        return json({ ok: true });
      }
      if (parts[1] === 'posts' && parts[3] === 'remove' && m === 'POST') {
        await db.prepare(`DELETE FROM posts WHERE id=?`).bind(parts[2]).run();
        return json({ ok: true });
      }
      // SMS codes for job seeker accounts: the Hub sends them from the office, then tells us; the plain code is forgotten at once
      if (parts[1] === 'sms-out' && parts.length === 2 && m === 'GET') {
        if (!smsOn(env)) return json({ sms: [], off: true });
        const r = await db.prepare(`SELECT phone,why,plain,t FROM smscodes WHERE plain IS NOT NULL AND why NOT IN ('office','email','msignup') AND t>? ORDER BY t LIMIT 50`).bind(now() - 30 * 6e4).all();
        return json({ sms: r.results.map(x => ({ phone: '0' + x.phone, why: x.why, code: x.plain, t: x.t })) });
      }
      if (parts[1] === 'sms-out' && parts[2] === 'ack' && m === 'POST') {
        const b = await req.json().catch(() => ({}));
        // Older Hubs only supply phones. A delayed receipt must never clear a newer code.
        const ops = Array.isArray(b.receipts)
          ? b.receipts.slice(0, 50).filter(x => x && nine(x.phone) && Number.isSafeInteger(x.t))
            .map(x => db.prepare('UPDATE smscodes SET plain=NULL WHERE phone=? AND t=?').bind(nine(x.phone), x.t))
          : (Array.isArray(b.phones) ? b.phones : []).map(x => nine(x)).filter(Boolean).slice(0, 50).map(ph => db.prepare(`UPDATE smscodes SET plain=NULL WHERE phone=?`).bind(ph));
        if (ops.length) await db.batch(ops); return json({ ok: true });
      }
      // a CV made by our staff in the Hub's CV studio: it appears in the person's account, if they have one with this phone
      if (parts[1] === 'account-cv' && parts.length === 2 && m === 'POST') {
        const b = await req.json().catch(() => ({})), ph = nine(b.phone); if (!ph) return bad('No phone.');
        const u = await db.prepare(`SELECT id,profile FROM users WHERE phone=? AND ok=1 AND vf=1`).bind(ph).first(); if (!u) return json({ ok: true, sent: false });
        const raw = JSON.stringify(b.d || {}); if (raw.length > 40000) return bad('Too large.');
        let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {}
        pr.hubcv = { d: JSON.parse(raw.replace(/[<>]/g, ' ')), tpl: clean(b.tpl, 20), fin: clean(b.fin, 20), t: now() };
        await db.prepare(`UPDATE users SET profile=? WHERE id=?`).bind(JSON.stringify(pr), u.id).run(); return json({ ok: true, sent: true });
      }
      if (parts[1] === 'members' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT id,phone,name,ok,vf,gsub,created,profile,cv_name,(cv IS NOT NULL) AS hascv FROM users ORDER BY created DESC LIMIT 5000`).all();
        return json({ members: r.results.map(u => { let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {} delete pr.hubcv;
          return { id: u.id, phone: u.phone ? '0' + u.phone : '', name: u.name, ok: !!u.ok, proven: !!u.vf, google: !!u.gsub, since: u.created, profile: pr, cv: u.hascv ? (u.cv_name || 'CV') : '' } }), t: now() });
      }
      if (parts[1] === 'member-cv' && parts[2] && m === 'GET') {
        const r = await db.prepare(`SELECT cv,cv_mime,cv_name FROM users WHERE id=?`).bind(parts[2]).first(); if (!r || !r.cv) return bad('No CV.', 404);
        return new Response(new Uint8Array(r.cv), { headers: { 'Content-Type': r.cv_mime, 'X-Name': encodeURIComponent(r.cv_name || 'CV'), 'Cache-Control': 'no-store' } });
      }
      if (parts[1] === 'reset-code' && m === 'POST') {
        const b = await req.json().catch(() => ({})), ph = nine(b.phone); if (!ph) return bad('Write the person’s phone number.');
        const u = await db.prepare(`SELECT id,name FROM users WHERE phone=?`).bind(ph).first(); if (!u) return bad('No website account uses this number.', 404);
        const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
        await db.prepare(`INSERT OR REPLACE INTO smscodes (phone,code,why,t,tries,plain) VALUES (?,?,?,?,0,NULL)`).bind(ph, await sha('c:' + ph + code), 'office', now()).run();
        return json({ ok: true, code, name: u.name, mins: 30 });
      }
      // CV plan payments, for the Hub's "CV payments" room. Every payment is approved by the payer's PIN on the website; nothing is confirmed by hand.
      if (parts[1] === 'cvpays' && parts.length === 2 && m === 'GET') {
        const r = (await db.prepare(`SELECT c.id,c.uid,c.plan,c.usd,c.rwf,c.rate,c.via,c.net,c.ref,c.status,c.created,c.done,c.note,c.phone,u.name,u.profile FROM cvpay c LEFT JOIN users u ON u.id=c.uid ORDER BY c.created DESC LIMIT 400`).all()).results;
        const people = {};
        for (const x of r) if (!people[x.uid]) { let pr = {}; try { pr = JSON.parse(x.profile || '{}') } catch (e) {} const paid = r.filter(y => y.uid === x.uid && y.status === 'paid' && CVP[y.plan]).sort((a, b) => a.done - b.done); people[x.uid] = cvLedger(paid, pr) }
        return json({ pays: r.map(({ profile, ...x }) => ({ ...x, phone: '0' + x.phone })), people, provider: payWith(env) || null });
      }
      if (parts[1] === 'cvpays' && parts.length === 4 && parts[3] === 'check' && m === 'POST') {
        const row = await db.prepare(`SELECT * FROM cvpay WHERE id=?`).bind(parts[2]).first(); if (!row) return bad('Not found', 404);
        const x = await payCheck(db, env, row); return json({ ok: true, status: x.status });
      }
      if (parts[1] === 'accounts' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT COUNT(*) n, SUM(vf) v FROM users`).first(); return json({ total: r.n || 0, verified: r.v || 0, sms: smsOn(env) });
      }
      if (parts[1] === 'status' && parts.length === 2 && m === 'POST') {
        const b = await req.json().catch(() => ({})), ops = [];
        for (const [h, v] of Object.entries(b.set && typeof b.set === 'object' ? b.set : {}).slice(0, 500)) {
          if (!/^[a-f0-9]{32}$/.test(h) || !Array.isArray(v)) continue;
          const list = v.slice(0, 12).map(x => ({ p: clean(x.p, 60), t: Number(x.t) || 0, s: Math.max(0, Math.min(4, Number(x.s) || 0)), c: clean(x.c, 16), end: x.end ? 1 : 0 }));
          ops.push(db.prepare(`INSERT OR REPLACE INTO st (h,data,t) VALUES (?,?,?)`).bind(h, JSON.stringify(list), now()));
        }
        for (const h of (Array.isArray(b.del) ? b.del : []).slice(0, 2000)) if (/^[a-f0-9]{32}$/.test(h)) ops.push(db.prepare(`DELETE FROM st WHERE h=?`).bind(h));
        ops.push(db.prepare(`DELETE FROM st WHERE t<?`).bind(now() - 160 * 864e5));
        for (let i = 0; i < ops.length; i += 90) await db.batch(ops.slice(i, i + 90));
        return json({ ok: true });
      }
      if (parts[1] === 'quota' && parts.length === 2 && m === 'POST') {
        const b = await req.json().catch(() => ({})), people = {};
        for (const [h, v] of Object.entries(b.people && typeof b.people === 'object' ? b.people : {}).slice(0, 200000)) if (/^[a-f0-9]{24}$/.test(h)) people[h] = Math.max(0, Math.min(100000, Math.floor(Number(v)) || 0));
        const seen = (Array.isArray(b.seen) ? b.seen : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 2000);
        const plans = {}; for (const [h, v] of Object.entries(b.plans && typeof b.plans === 'object' ? b.plans : {}).slice(0, 50000)) if (/^[a-f0-9]{24}$/.test(h) && v) plans[h] = { n: clean(v.n, 40), e: Number(v.e) || 0, a: Number(v.a) || 0 };
        await db.batch([
          db.prepare(`INSERT OR REPLACE INTO quota (id,data,t) VALUES (1,?,?)`).bind(JSON.stringify({ on: !!b.on, free: Math.max(0, Math.min(100, Number(b.free) || 0)), people, plans }), now()),
          db.prepare(`DELETE FROM qused WHERE t<?`).bind(now() - 30 * 6e4),
          ...seen.map(id => db.prepare(`DELETE FROM qused WHERE id=?`).bind(id))
        ]);
        return json({ ok: true });
      }
      if (parts[1] === 'apps' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT a.id,a.post_id,a.created,a.data,p.title,p.country FROM apps a LEFT JOIN posts p ON p.id=a.post_id ORDER BY a.created ASC LIMIT 50`).all();
        return json({ apps: r.results.map(a => { const d = JSON.parse(a.data || '{}'); return { id: a.id, post: a.post_id, title: a.title, created: a.created, country: d.country || a.country || 'RW', data: d } }) });
      }
      if (parts[1] === 'apps' && parts[3] === 'photo' && m === 'GET') {
        const p = await db.prepare(`SELECT mime,data FROM photos WHERE app_id=? AND n=?`).bind(parts[2], Number(parts[4])).first();
        if (!p) return bad('Not found', 404);
        return new Response(new Uint8Array(p.data), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'no-store' } });
      }
      // older Hubs (before 1.7.6) only knew name + phone and would drop the files: they get nothing, the applications wait for 1.7.6
      if (parts[1] === 'inquiries' && parts.length === 2 && m === 'GET') return json({ inquiries: [] });
      if (parts[1] === 'applications' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT id,created,data FROM inquiries ORDER BY created ASC LIMIT 200`).all();
        const f = await db.prepare(`SELECT inq_id,k,mime,name,size FROM inq_files`).all();
        return json({ inquiries: r.results.map(x => ({ id: x.id, created: x.created, ...JSON.parse(x.data || '{}'), files: f.results.filter(y => y.inq_id === x.id).map(({ inq_id, ...y }) => y) })) });
      }
      if (parts[1] === 'applications' && parts[3] === 'file' && m === 'GET') {
        const f = await db.prepare(`SELECT mime,data FROM inq_files WHERE inq_id=? AND k=?`).bind(parts[2], parts[4]).first();
        if (!f) return bad('Not found', 404);
        return new Response(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Cache-Control': 'no-store' } });
      }
      if (parts[1] === 'applications' && parts[2] === 'ack' && m === 'POST') {
        const b = await req.json().catch(() => ({})), ids = (Array.isArray(b.ids) ? b.ids : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 200);
        if (ids.length) await db.batch(ids.flatMap(id => [db.prepare(`DELETE FROM inq_files WHERE inq_id=?`).bind(id), db.prepare(`DELETE FROM inquiries WHERE id=?`).bind(id)]));
        return json({ ok: true, n: ids.length });
      }
      // Abroad enquiries (people who want work in a country abroad): the Hub collects them every minute, then the website deletes its copy
      if (parts[1] === 'abroad-ask' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT id,created,data FROM abroadask ORDER BY created ASC LIMIT 100`).all();
        return json({ asks: r.results.map(a => ({ id: a.id, created: a.created, data: JSON.parse(a.data || '{}') })) });
      }
      if (parts[1] === 'abroad-ask' && parts[3] === 'ack' && m === 'POST') { await db.prepare(`DELETE FROM abroadask WHERE id=?`).bind(parts[2]).run(); return json({ ok: true }); }
      if (parts[1] === 'apps' && parts[3] === 'ack' && m === 'POST') {
        await db.batch([db.prepare(`DELETE FROM photos WHERE app_id=?`).bind(parts[2]), db.prepare(`DELETE FROM apps WHERE id=?`).bind(parts[2])]);
        return json({ ok: true });
      }
      }
    // Employer and Partner API routing
    const hToken = req.headers.get('X-Hub-Token') || '';
    if (parts[0] === 'employer') {
      return employerAccount(req, db, parts, env, hToken);
    }
    if (parts[0] === 'partner') {
      return partnerAccount(req, db, parts, env, hToken);
    }
    // Hub orgs routes - delegate to hubApi with HMAC verification
    if (parts[0] === 'hub' && (parts[1] === 'orgs' || parts[2] === 'orgs' || parts[1] === 'orgs/' || parts[2] === 'orgs/decision')) {
      return hubApi(req, db, parts, env);
    }
    return bad('Not found', 404);
  } catch (e) {
    return bad('Something went wrong on our side. Please try again in a minute.', 500);
  }
}

// ================= job seeker accounts =================
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
async function pbk(pass, salt) { const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, k, 256)); }
const nicePhone = k => k ? '0' + k.slice(0, 3) + ' ' + k.slice(3, 6) + ' ' + k.slice(6) : '';
const cookie = (v, age) => `ejs=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
async function me(req, db) {
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)ejs=([a-f0-9]{64})/); if (!m) return null;
  const s = await db.prepare(`SELECT uid FROM sessions WHERE k=? AND exp>?`).bind(await sha(m[1]), now()).first(); if (!s) return null;
  return db.prepare(`SELECT id,phone,name,ok,vf,gsub,created,profile,cv_name,badges,(salt IS NOT NULL AND salt!='') AS haspw FROM users WHERE id=?`).bind(s.uid).first();
}
async function limit(db, key, max) {
  const k = `ac:${key}:${Math.floor(now() / 36e5)}`, h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= max) return false; await db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()).run(); return true;
}
async function newCode(db, phone, why) {
  const old = await db.prepare(`SELECT t FROM smscodes WHERE phone=?`).bind(phone).first();
  if (old && now() - old.t < 60e3) return false;                                    // one code a minute at most
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  await db.prepare(`INSERT OR REPLACE INTO smscodes (phone,code,why,t,tries,plain) VALUES (?,?,?,?,0,?)`).bind(phone, await sha('c:' + phone + code), why, now(), code).run();
  return true;
}
async function checkCode(db, phone, code) {
  const r = await db.prepare(`SELECT code,t,tries,why FROM smscodes WHERE phone=?`).bind(phone).first();
  if (!r || now() - r.t > 30 * 6e4) return 'The code has expired. Ask for a new one.';
  if (r.tries >= 5) return 'Too many wrong codes. Ask for a new one.';
  if (r.code !== await sha('c:' + phone + String(code || '').replace(/\D/g, ''))) { await db.prepare(`UPDATE smscodes SET tries=tries+1 WHERE phone=? AND t=? AND code=?`).bind(phone, r.t, r.code).run(); return 'That code is not right. Check the SMS and try again.'; }
  const used = await db.prepare('DELETE FROM smscodes WHERE phone=? AND code=? AND t=? AND tries<5 RETURNING why').bind(phone, r.code, r.t).first();
  return used || 'The code expired or was already used. Ask for a new one.';
}
// "Keep me signed in": 60 days. Without it the cookie ends when the browser closes, and the server forgets it after 12 hours anyway.
const keepCookie = (t, keep) => keep === false ? `ejs=${t}; Path=/; HttpOnly; Secure; SameSite=Lax` : cookie(t, 60 * 86400);
// ejin=1 only says "probably signed in" so the first paint and the middleware can go to My Elite; every real decision checks ejs
const hint = keep => keep === 0 ? 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0' : `ejin=1; Path=/; Secure; SameSite=Lax${keep === false ? '' : '; Max-Age=' + 60 * 86400}`;
const signedOut = res => { res.headers.append('Set-Cookie', hint(0)); return res };
const needAccount = () => signedOut(json({ needAccount: true, error: 'Sign in to apply.' }, 401));
async function recordMine(db, uid, { kind, job, title, ref }) {
  await db.prepare(`INSERT INTO myapps (id,uid,kind,job,title,ref,t) VALUES (?,?,?,?,?,?,?)`).bind(rid('MA'), uid, kind, clean(job, 60), clean(title, 80), clean(ref, 20), now()).run();
}
async function startSession(db, uid, extra = {}, keep = true) {
  const t = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([db.prepare(`INSERT INTO sessions (k,uid,exp) VALUES (?,?,?)`).bind(await sha(t), uid, now() + (keep === false ? 12 * 36e5 : 60 * 864e5)), db.prepare(`DELETE FROM sessions WHERE exp<?`).bind(now())]);
  const res = json({ ok: true, ...extra }, 200, { 'Set-Cookie': keepCookie(t, keep) }); res.headers.append('Set-Cookie', hint(keep)); return res;
}
const PROF = ['email', 'district', 'want', 'skills', 'about', 'gender', 'born', 'edu', 'fields', 'roles', 'shift', 'start', 'exp', 'langs', 'done', 'seen', 'abroad', 'alr', 'al_new', 'al_step', 'al_plan'];   // seen/alr: times (My Elite); abroad: country codes; al_*: alert switches
const PROF_LONG = { about: 500, skills: 300, roles: 400, fields: 200 };
// SMS codes for accounts: off until the office has SMS credit. Turn on with the Cloudflare setting SMS_CODES = on.
// While off, accounts open without a code; a number not proven by SMS (vf=0) never shows what the office holds for that number.
const smsOn = env => !!env && env.SMS_CODES === 'on';
// email codes (free): sent with Resend once the Cloudflare setting RESEND_API_KEY exists. Used to reset a password.
const mailOn = env => !!env && !!env.RESEND_API_KEY;
async function sendMail(env, to, subject, text, html) {   // env.MAIL_API is only for tests
  const r = await fetch(env.MAIL_API || 'https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Elite Jobs Rwanda <no-reply@elitejobsrwanda.com>', to: [to], subject, text, ...(html ? { html } : {}) }) }).catch(() => null);
  return !!(r && r.ok);
}
const maskMail = e => { const [a, d] = String(e).split('@'); return (a.length <= 2 ? a[0] + '•' : a.slice(0, 2) + '•'.repeat(Math.min(6, a.length - 2))) + '@' + d };
// a 6-digit code by email (one a minute at most). why: 'msignup' to open the account, 'email' to set a new password.
async function mailCode(db, env, phone, email, why) {
  const old = await db.prepare(`SELECT t FROM smscodes WHERE phone=?`).bind(phone).first();
  if (old && now() - old.t < 60e3) return { sent: false, wait: Math.max(1, Math.ceil((60e3 - (now() - old.t)) / 1e3)) };
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  await db.prepare(`INSERT OR REPLACE INTO smscodes (phone,code,why,t,tries,plain) VALUES (?,?,?,?,0,NULL)`).bind(phone, await sha('c:' + phone + code), why, now()).run();
  const what = why === 'msignup' ? 'to open your account' : 'to set a new password';
  const ok = await sendMail(env, email, `${code} is your Elite Jobs Rwanda code`,
    `Hello,\n\nYour code ${what} on elitejobsrwanda.com is ${code}. It works for 30 minutes.\n\nIf you didn’t ask for this, ignore this email. Never share this code.\n\nElite Jobs Rwanda · BK Arena, Kigali · +250 782 091 442`,
    `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1d1d1f"><p style="font-size:15px">Hello,</p><p style="font-size:15px">Your code ${what} on elitejobsrwanda.com:</p><p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:18px 0;color:#0A337A">${code}</p><p style="font-size:14px;color:#555">It works for 30 minutes. If you didn’t ask for this, ignore this email. Never share this code.</p><p style="font-size:13px;color:#888;margin-top:28px">Elite Jobs Rwanda · BK Arena, Kigali · +250 782 091 442</p></div>`);
  if (!ok) await db.prepare(`DELETE FROM smscodes WHERE phone=?`).bind(phone).run();
  return { sent: ok, wait: 60 };
}
// An editable profile contact is never sufficient proof of sign-in identity.
async function emailAccount(db, env, ip, action, body) {
  const email = clean(body.email, 121).trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return bad('Enter a valid email address.');
  const key = await sha('email:' + email);
  const keep = body.remember !== false;
  const pass = String(body.password || '');
  const purpose = body.purpose === 'signup' ? 'signup' : 'reset';
  if (pass.length > 256) return bad('Password too long.');
  if (!await limit(db, 'email-ip:' + ip, 40) || !await limit(db, 'email-' + action + ':' + key, action === 'request' ? 6 : 12))
    return bad('Too many attempts. Please try again later.', 429);
  const user = await db.prepare('SELECT u.id,u.salt,u.pass FROM email_identity e JOIN users u ON e.uid=u.id WHERE e.email=?').bind(email).first();
  if (action === 'login') {
    const hash = await pbk(pass, user?.salt || 'unknown-email');
    if (!user || !user.salt || !sameSecret(user.pass, hash)) return bad('Check your email and password.', 401);
    return startSession(db, user.id, {}, keep);
  }
  if (action === 'request') {
    if (!mailOn(env)) return bad('Email delivery is unavailable. Use your phone or contact our team.', 503);
    const response = () => json({ ok: true, wait: 60 });
    if ((purpose === 'reset') !== !!user) return response();
    const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
    const digest = await sha(key + ':' + purpose + ':' + code);
    const t = now();
    await db.prepare('DELETE FROM email_challenge WHERE issued<?').bind(t - 600000).run();
    const claimed = await db.prepare(`INSERT INTO email_challenge (address,purpose,uid,digest,issued,tries) VALUES (?,?,?,?,?,0)
      ON CONFLICT(address) DO UPDATE SET purpose=excluded.purpose,uid=excluded.uid,digest=excluded.digest,issued=excluded.issued,tries=0
      WHERE email_challenge.issued <= excluded.issued-60000 RETURNING issued`).bind(key,purpose,user?.id || '',digest,t).first();
    if (!claimed) return response();
    const task = purpose === 'signup' ? 'create your account' : 'reset your password';
    if (!await sendMail(env,email,'Your Elite Jobs Rwanda verification code',
      'Use ' + code + ' to ' + task + '. It expires in 10 minutes. Never share this code. If you did not request it, ignore this message.')) {
      await db.prepare('DELETE FROM email_challenge WHERE address=? AND digest=? AND issued=?').bind(key,digest,t).run();
      // Preserve the same public response for unknown accounts and delivery errors.
      console.error('Account email delivery failed');
    }
    return response();
  }
  if (action !== 'verify') return bad('Unknown action.',404);
  const name = clean(body.name,60).trim();
  if (purpose === 'signup' && !/\S\s+\S/.test(name)) return bad('Enter your first and last names.');
  if (pass.length < 8) return bad('Use at least 8 characters.');
  const invalid = () => bad('Invalid or expired code. Request a new code and try again.');
  if (!/^\d{6}$/.test(String(body.code))) return invalid();
  const digest = await sha(key + ':' + purpose + ':' + body.code);
  const row = await db.prepare(`UPDATE email_challenge SET tries=tries+1 WHERE address=? AND purpose=? AND issued>? AND tries<5
    RETURNING digest,issued,uid`).bind(key,purpose,now()-600000).first();
  if (!row || !sameSecret(row.digest,digest)) return invalid();
  const used = await db.prepare('DELETE FROM email_challenge WHERE address=? AND digest=? AND issued=? RETURNING uid').bind(key,digest,row.issued).first();
  if (!used) return invalid();
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await pbk(pass,salt);
  if (purpose === 'signup') {
    if (user || used.uid) return invalid();
    const id = rid('JS');
    await db.batch([
      db.prepare('INSERT INTO users(id,phone,name,pass,salt,ok,vf,created,profile) VALUES (?,NULL,?,?,?,1,0,?,?)').bind(id,name,hash,salt,now(),JSON.stringify({email})),
      db.prepare('INSERT INTO email_identity(email,uid) VALUES (?,?)').bind(email,id)
    ]);
    return startSession(db,id,{},keep);
  }
  if (!user || used.uid !== user.id) return invalid();
  await db.batch([db.prepare('UPDATE users SET pass=?,salt=? WHERE id=?').bind(hash,salt,user.id),
    db.prepare('DELETE FROM sessions WHERE uid=?').bind(user.id)]);
  return startSession(db,user.id,{},keep);
}

async function account(req, db, parts, env) {
  const m = req.method, act = parts[1] || '', ip = req.headers.get('CF-Connecting-IP') || 'local';
  const body = m === 'POST' && act !== 'cv' ? await req.json().catch(() => ({})) : {};
  if (act === 'email' && m === 'POST') return emailAccount(db, env, ip, parts[2], body || {});
  if (act === 'cfg' && m === 'GET') return json({ google: !!(env && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), sms: smsOn(env), mail: mailOn(env), pay: !!payWith(env) });
  // Sign in with Google: works once GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set in Cloudflare. We only read the name and the email Google confirmed.
  if (act === 'google') {
    if (!env || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return Response.redirect(new URL('/account/', req.url), 302);
    const back = new URL('/api/account/google/back', req.url).href, go = (to, set) => new Response(null, { status: 302, headers: { Location: to, ...(set ? { 'Set-Cookie': set } : {}) } });
    const url0 = new URL(req.url);
    if (!parts[2]) {
      const st = hex(crypto.getRandomValues(new Uint8Array(16)));
      const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: back, response_type: 'code', scope: 'openid email profile', state: st, prompt: 'select_account' });
      return go('https://accounts.google.com/o/oauth2/v2/auth?' + q, `ejg=${st}${url0.searchParams.get('r') === '0' ? '.0' : '.1'}; Path=/api/account/google; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
    }
    const url = new URL(req.url), st = url.searchParams.get('state') || '', gk = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)ejg=([a-f0-9]{32})(?:\.([01]))?/) || [], ck = gk[1], gkeep = gk[2] !== '0';
    const clear = 'ejg=; Path=/api/account/google; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
    if (!ck || !sameSecret(st, ck) || !url.searchParams.get('code')) return go('/account/?g=fail', clear);
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: url.searchParams.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: back, grant_type: 'authorization_code' }) }).catch(() => null);
    const tj = tr && tr.ok ? await tr.json().catch(() => ({})) : {};
    // Resolve the identity with Google using the token from this server's code exchange.
    if (!tj?.access_token) return go('/account/?g=fail', clear);
    const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + tj.access_token }, redirect: 'error', signal: AbortSignal.timeout(10000)
    }).catch(() => null);
    const g = info?.ok ? await info.json().catch(() => null) : null;
    if (!g?.sub || !g.email || g.email_verified !== true) return go('/account/?g=fail', clear);
    const email = String(g.email).toLowerCase().slice(0, 120), gname = clean(g.name || email.split('@')[0], 60);
    const cur = await me(req, db).catch(() => null);
    let u = await db.prepare(`SELECT id FROM users WHERE gsub=?`).bind(g.sub).first(), next = '/account/';
    if (!u && cur) { await db.prepare(`UPDATE users SET gsub=? WHERE id=?`).bind(g.sub, cur.id).run(); return go('/account/?g=linked', clear) }   // signed in already: Google is added to this account
    if (!u) {
      const id = rid('JS'), pr = { email }; await db.prepare(`INSERT INTO users (id,phone,name,pass,salt,ok,vf,gsub,created,profile) VALUES (?,NULL,?,'','',1,0,?,?,?)`).bind(id, gname, g.sub, now(), JSON.stringify(pr)).run();
      u = { id }; next = '/account/?g=new';
    }
    const t = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.prepare(`INSERT INTO sessions (k,uid,exp) VALUES (?,?,?)`).bind(await sha(t), u.id, now() + (gkeep ? 60 * 864e5 : 12 * 36e5)).run();
    const h = new Headers({ Location: next }); h.append('Set-Cookie', keepCookie(t, gkeep)); h.append('Set-Cookie', hint(gkeep)); h.append('Set-Cookie', clear);
    return new Response(null, { status: 302, headers: h });
  }
  if (act === 'signup' && m === 'POST') {
    if (!await limit(db, 'su:' + ip, 10)) return bad('Too many tries from this connection. Try again in an hour.', 429);
    const name = clean(body.name, 60), phone = nine(body.phone), pass = String(body.password || '');
    if (name.length < 3 || !/\s/.test(name)) return bad('Write your first and last name.');
    if (!phone || !/^7[2389]\d{7}$/.test(phone)) return bad('Write a Rwandan phone number, like 0788 123 456.');
    if (pass.length < 6) return bad('Choose a password of at least 6 characters.');
    const email = clean(body.email, 120).toLowerCase(); if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return bad('Check your email address.');
    const ex = await db.prepare(`SELECT id,ok FROM users WHERE phone=?`).bind(phone).first();
    if (ex && ex.ok) return bad('This number already has an account. Sign in, or use “Forgot password”.', 409);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16))), id = ex ? ex.id : rid('JS');
    const on = smsOn(env);
    await db.prepare(`INSERT OR REPLACE INTO users (id,phone,name,pass,salt,ok,vf,created,profile) VALUES (?,?,?,?,?,?,0,?,?)`).bind(id, phone, name, await pbk(pass, salt), salt, on ? 0 : 1, now(), JSON.stringify(email ? { email } : {})).run();
    if (!on) return startSession(db, id, {}, body.remember !== false);                                              // no codes at all yet: the account opens at once
    await newCode(db, phone, 'signup');
    return json({ ok: true, verify: true, phone: nicePhone(phone) });
  }
  if (act === 'verify' && m === 'POST') {
    const phone = nine(body.phone); if (!phone) return bad('Write your phone number.');
    if (!await limit(db, 'vf:' + phone, 12)) return bad('Too many tries. Try again in an hour.', 429);
    const u = await db.prepare(`SELECT id FROM users WHERE phone=?`).bind(phone).first(); if (!u) return bad('Create your account first.', 404);
    const pass = String(body.password || '');
    if (pass && pass.length < 6) return bad('Choose a password of at least 6 characters.');
    const result = await checkCode(db, phone, body.code);
    if (typeof result === 'string') return bad(result);
    const { why } = result;
    if (pass) { const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      await db.batch([db.prepare(`UPDATE users SET pass=?,salt=? WHERE id=?`).bind(await pbk(pass, salt), salt, u.id), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(u.id)]); }
    await db.prepare(why === 'email' || why === 'msignup' ? `UPDATE users SET ok=1 WHERE id=?` : `UPDATE users SET ok=1,vf=1 WHERE id=?`).bind(u.id).run();   // SMS or a code from our office proves the phone; an email code does not
    return startSession(db, u.id, {}, body.remember !== false);
  }
  if (act === 'resend' && m === 'POST') {
    if (!smsOn(env)) {
      if (!mailOn(env)) return json({ ok: true, sent: false, wait: 60, office: true });
      const phone = nine(body.phone), u = phone && await db.prepare(`SELECT id,profile FROM users WHERE phone=?`).bind(phone).first();
      if (!await limit(db, 'rs:' + ip, 10)) return bad('Too many tries. Try again in an hour.', 429);
      let pr = {}; try { pr = JSON.parse((u && u.profile) || '{}') } catch (e) {}
      if (!u || !pr.email) return json({ ok: true, sent: true, wait: 60 });            // the same answer for every number
      const r = await mailCode(db, env, phone, pr.email, body.why === 'reset' ? 'email' : 'msignup'); return json({ ok: true, sent: r.sent, wait: r.wait });
    }
    const phone = nine(body.phone), u = phone && await db.prepare(`SELECT id FROM users WHERE phone=?`).bind(phone).first();
    if (!await limit(db, 'rs:' + ip, 10)) return bad('Too many tries. Try again in an hour.', 429);
    let wait = 60;
    if (u && !await newCode(db, phone, body.why === 'reset' ? 'reset' : 'signup')) { const o = await db.prepare(`SELECT t FROM smscodes WHERE phone=?`).bind(phone).first(); wait = o ? Math.max(1, Math.ceil((60e3 - (now() - o.t)) / 1e3)) : 60; return json({ ok: true, sent: false, wait }) }
    return json({ ok: true, sent: true, wait });                                        // a number without an account gets the same answer: nobody learns which numbers have accounts
  }
  if (act === 'forgot' && m === 'POST') {
    const phone = nine(body.phone); if (!phone) return bad('Write your phone number.');
    if (!await limit(db, 'fg:' + ip, 8)) return bad('Too many tries. Try again in an hour.', 429);
    if (!smsOn(env)) {                                                                // no SMS yet: a code by email if the account has one, otherwise our office gives it
      if (mailOn(env)) { const u = await db.prepare(`SELECT id,profile FROM users WHERE phone=?`).bind(phone).first(); let pr = {}; try { pr = JSON.parse((u && u.profile) || '{}') } catch (e) {}
        if (u && pr.email) await mailCode(db, env, phone, pr.email, 'email'); }
      return json({ ok: true, office: true, mail: mailOn(env), phone: nicePhone(phone) });   // the same answer for every number: nobody learns which have accounts or emails
    }
    const u = await db.prepare(`SELECT id FROM users WHERE phone=?`).bind(phone).first(); if (u) await newCode(db, phone, 'reset');
    return json({ ok: true, phone: nicePhone(phone) });
  }
  if (act === 'login' && m === 'POST') {
    const phone = nine(body.phone); if (!phone) return bad('Write your phone number.');
    if (!await limit(db, 'li:' + ip, 30) || !await limit(db, 'lp:' + phone, 10)) return bad('Too many tries. Try again in an hour, or use “Forgot password”.', 429);
    const u = await db.prepare(`SELECT id,pass,salt,ok FROM users WHERE phone=?`).bind(phone).first();
    if (!u || !u.salt || u.pass !== await pbk(String(body.password || ''), u.salt)) return bad('The phone number or password is not right.', 401);
    if (!u.ok && smsOn(env)) { await newCode(db, phone, 'signup'); return json({ ok: true, verify: true, phone: nicePhone(phone) }); }
    if (!u.ok) await db.prepare(`UPDATE users SET ok=1 WHERE id=?`).bind(u.id).run();
    return startSession(db, u.id, {}, body.remember !== false);
  }
  if (act === 'logout' && m === 'POST') {
    const c = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)ejs=([a-f0-9]{64})/); if (c) await db.prepare(`DELETE FROM sessions WHERE k=?`).bind(await sha(c[1])).run();
    return signedOut(json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }));
  }
  // ---- signed in ----
  const u = await me(req, db); if (!u || !u.ok) return signedOut(bad('Sign in first.', 401));
  if (act === 'saved') {   // the account's copy of the saved-jobs list. Contract: GET -> {saved:[{ref,t}]}; POST {add:[ref],remove:[ref]} -> the same. The site does not call it yet.
    const okRef = r => typeof r === 'string' && /^(v:)?[a-z0-9][a-z0-9-]{0,79}$/i.test(r);
    if (m === 'POST') {
      const b = body || {}, add = Array.isArray(b.add) ? b.add : [], rem = Array.isArray(b.remove) ? b.remove : [];
      if (add.length > 100 || rem.length > 100 || ![...add, ...rem].every(okRef)) return bad('Those jobs could not be saved.', 400);
      if ((await db.prepare(`SELECT COUNT(*) n FROM saved_jobs WHERE uid=?`).bind(u.id).first()).n + add.length > 500) return bad('Your saved list is full.', 400);
      await db.batch([db.prepare(`SELECT 1`), ...add.map(r => db.prepare(`INSERT OR IGNORE INTO saved_jobs (uid,ref,t) VALUES (?,?,?)`).bind(u.id, r, now())), ...rem.map(r => db.prepare(`DELETE FROM saved_jobs WHERE uid=? AND ref=?`).bind(u.id, r))]);
    } else if (m !== 'GET') return bad('Not allowed.', 405);
    return json({ saved: (await db.prepare(`SELECT ref,t FROM saved_jobs WHERE uid=? ORDER BY t DESC`).bind(u.id).all()).results });
  }
  if (act === 'me' && m === 'GET') {
    let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {}
    const proven = !!u.vf;                                                              // not proven: the office's records for this number stay hidden
    const st = proven ? await db.prepare(`SELECT data,t FROM st WHERE h=?`).bind(await sha('ejs:' + u.phone + '|acct').then(h => h.slice(0, 32))).first() : null;
    let apps = []; try { apps = st ? JSON.parse(st.data) : [] } catch (e) {}
    if (!proven) delete pr.hubcv;
    if (pr.cvfree === undefined) { pr.cvfree = pr.cvd ? 1 : 0; if (pr.cvd) pr.cvused = ['legacy']; await db.prepare(`UPDATE users SET profile=? WHERE id=?`).bind(JSON.stringify(pr), u.id).run() }
    const cvplan = await cvState(db, u, pr); cvplan.pay = !!payWith(env); cvplan.prices = await cvPrices(db);
    const q = await quotaLeft(db, u.phone);
    const mine = (await db.prepare(`SELECT kind,job,title,ref,t FROM myapps WHERE uid=? ORDER BY t DESC LIMIT 200`).bind(u.id).all()).results || [];
    return json({ ok: true, proven, mine, user: { name: u.name, phone: nicePhone(u.phone), since: u.created, cv: u.cv_name || '', google: !!u.gsub, pw: !!u.haspw, badges: (() => { try { return JSON.parse(u.badges || '[]') } catch (e) { return [] } })() }, profile: pr, apps: Array.isArray(apps) ? apps : [], updated: st ? st.t : 0, quota: q.on ? { left: Math.max(0, q.left), free: q.free, plan: proven ? q.plan || null : null, unlimited: q.left > 9000 } : null, cvplan });
  }
  if (act === 'export' && m === 'GET') {                                              // "Download my data" (Law 058/2021): what this account holds, nothing secret
    let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {}
    const apps = (await db.prepare(`SELECT kind,job,title,ref,t FROM myapps WHERE uid=? ORDER BY t DESC`).bind(u.id).all()).results || [];
    return json({ user: { name: u.name, phone: nicePhone(u.phone), since: u.created, cv: u.cv_name || '', google: !!u.gsub }, profile: pr, applications: apps.map(x => ({ ...x, date: new Date(x.t).toISOString() })) }, 200, { 'Content-Disposition': 'attachment; filename="elite-jobs-my-data.json"' });
  }
  if (act === 'logout-all' && m === 'POST') {                                          // "Sign out everywhere": every phone and computer signed in to this account
    await db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(u.id).run();
    return signedOut(json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }));
  }
  if (act === 'journey' && m === 'GET') {                                             // My Elite → Journey: this account's applications + the office's steps for them
    const mine = (await db.prepare(`SELECT kind,job,title,ref,t FROM myapps WHERE uid=? ORDER BY t DESC LIMIT 200`).bind(u.id).all()).results || [];
    const st = u.phone ? await db.prepare(`SELECT data,t FROM st WHERE h=?`).bind((await sha('ejs:' + u.phone + '|acct')).slice(0, 32)).first() : null;
    let hub = []; try { hub = st ? JSON.parse(st.data) : [] } catch (e) {}
    const items = mergeJourney(mine.filter(x => x.kind !== 'course'), hub, st ? st.t : null);
    for (const x of mine.filter(x => x.kind === 'course')) {                       // courses follow their own steps: Registered → Called → Enrolled
      const c = x.ref ? await db.prepare(`SELECT status,t FROM crsstat WHERE id=?`).bind(x.ref).first().catch(() => null) : null;
      items.push({ kind: 'course', job: x.job, title: x.title, ref: x.ref, t: x.t, cs: c ? c.status : 'new', upd: c ? c.t : null });
    }
    for (const it of items) if (it.ref && it.kind !== 'course') {                  // the application cycle, when the office manages it in the Hub
      const c = await db.prepare(`SELECT data,t FROM appst WHERE ref=? AND uid=?`).bind(it.ref, u.id).first().catch(() => null);
      if (c) { try { it.cy = JSON.parse(c.data); it.cyT = c.t; } catch (e) {} }
      const pend = await db.prepare(`SELECT act FROM appact WHERE ref=? AND uid=?`).bind(it.ref, u.id).first().catch(() => null); if (pend) it.pend = pend.act;
    }
    items.sort((a, b) => b.t - a.t);
    return json({ ok: true, items });
  }
  if (act === 'app-act' && m === 'POST') {                                          // My Elite → Journey: withdraw an application, or appeal a rejection once
    const b = body || {}, ref = clean(b.ref, 40), what = b.act === 'appeal' ? 'appeal' : b.act === 'withdraw' ? 'withdraw' : '';
    if (!ref || !what) return bad('Choose what to do.');
    const mine = await db.prepare(`SELECT title FROM myapps WHERE uid=? AND ref=?`).bind(u.id, ref).first(); if (!mine) return bad('Not found', 404);
    const c = await db.prepare(`SELECT data FROM appst WHERE ref=? AND uid=?`).bind(ref, u.id).first(); let cy = null; try { cy = c ? JSON.parse(c.data) : null } catch (e) {}
    const st = cy ? cy.st : 'submitted';
    if (await db.prepare(`SELECT id FROM appact WHERE ref=? AND uid=? AND act=?`).bind(ref, u.id, what).first()) return bad(what === 'appeal' ? 'Your appeal is already sent.' : 'Your request is already sent.', 409);
    if (what === 'withdraw' && ['hired', 'rejected', 'withdrawn'].includes(st)) return bad('This application is already closed.', 409);
    const text = clean(b.text, 600);
    if (what === 'appeal') { if (st !== 'rejected') return bad('You can appeal only after a rejection.', 409); if (cy && cy.appeal) return bad('You already appealed this decision.', 409); if (text.length < 15) return bad('Tell us in a sentence or two why we should look again.'); }
    await db.prepare(`INSERT INTO appact (id,uid,ref,act,text,t) VALUES (?,?,?,?,?,?)`).bind(rid('AA'), u.id, ref, what, text, now()).run();
    return json({ ok: true });
  }
  if (act === 'rate' && m === 'POST') {                                              // after a placement: a private rating of the employer, seen only by our office
    const ref = String(body.ref || '').slice(0, 40), stars = Math.round(Number(body.stars)); if (!ref || !(stars >= 1 && stars <= 5)) return bad('Choose 1 to 5 stars.');
    const mine = await db.prepare(`SELECT title FROM myapps WHERE uid=? AND ref=?`).bind(u.id, ref).first(); if (!mine) return bad('Not found', 404);
    const st = u.phone ? await db.prepare(`SELECT data FROM st WHERE h=?`).bind((await sha('ejs:' + u.phone + '|acct')).slice(0, 32)).first() : null;
    let hub = []; try { hub = st ? JSON.parse(st.data) : [] } catch (e) {}
    const it = mergeJourney([{ kind: '', job: '', title: mine.title, ref, t: 0 }], hub, null)[0]; if (!it || (it.step || 0) < 4) return bad('You can rate an employer after you are placed.', 409);
    const v = { uid: u.id, ref, title: mine.title, stars, note: String(body.note || '').replace(/[<>]/g, '').slice(0, 400), t: now() };
    await db.prepare(`INSERT INTO kv (k,v,t) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, t=excluded.t`).bind('rt:' + u.id + ':' + ref, JSON.stringify(v), now()).run();
    return json({ ok: true });
  }
  if (act === 'rate' && m === 'GET') {
    const r = (await db.prepare(`SELECT v FROM kv WHERE k LIKE ?`).bind('rt:' + u.id + ':%').all()).results || [];
    return json({ list: r.map(x => { const v = JSON.parse(x.v); return { ref: v.ref, stars: v.stars } }) });
  }
  if (act === 'phone' && m === 'POST') {                                              // a Google account adds its phone number (needed to apply and to follow applications)
    if (u.phone) return bad('This account already has a phone number.');
    const phone = nine(body.phone); if (!phone || !/^7[2389]\d{7}$/.test(phone)) return bad('Write a Rwandan phone number, like 0788 123 456.');
    const ex = await db.prepare(`SELECT id FROM users WHERE phone=?`).bind(phone).first();
    if (ex) return bad('This number already has an account. Sign out, sign in with that number and its password, then use “Continue with Google” to join them.', 409);
    await db.prepare(`UPDATE users SET phone=? WHERE id=?`).bind(phone, u.id).run(); return json({ ok: true, phone: nicePhone(phone) });
  }
  if (act === 'profile' && m === 'POST') {
    let old = {}; try { old = JSON.parse(u.profile || '{}') } catch (e) {}
    const pr = { ...old }; for (const k of PROF) if (body[k] !== undefined) pr[k] = clean(body[k], PROF_LONG[k] || 80);
    if (pr.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(pr.email)) return bad('Check your email address.');
    const name = body.name === undefined ? u.name : clean(body.name, 60); if (name.length < 3) return bad('Write your full name.');
    await db.prepare(`UPDATE users SET name=?,profile=? WHERE id=?`).bind(name, JSON.stringify(pr), u.id).run(); return json({ ok: true });
  }
  if (act === 'cv' && m === 'POST') {
    const f = await req.formData().catch(() => null), d = f && f.get('cv');
    if (!d || typeof d === 'string' || !d.size) return bad('Choose your CV file.');
    if (!DOC.test(d.type) || d.size > 1.9e6) return bad('Your CV must be a PDF, Word file or photo, up to 1.9 MB.');
    await db.prepare(`UPDATE users SET cv=?,cv_mime=?,cv_name=? WHERE id=?`).bind(new Uint8Array(await d.arrayBuffer()), d.type, clean(d.name, 80), u.id).run(); return json({ ok: true, name: clean(d.name, 80) });
  }
  if (act === 'cvdata' && m === 'POST') {
    const raw = JSON.stringify(body.d || {}); if (raw.length > 30000) return bad('Your CV is too long. Shorten some parts.');
    let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {}
    // a CV is saved only into a place the person's plan gave them (see cvslot); the "main" one goes with applications
    const id = clean(body.id || 'legacy', 24), kind = KINDS[body.kind] ? body.kind : 'std';
    if (!(pr.cvused || []).includes(id)) return bad('Choose a CV plan first.', 402);
    if (KINDS[kind] > KINDS[(pr.cvkinds || {})[id] || 'std']) return bad('This kind of CV needs another plan.', 402);
    const d = JSON.parse(raw.replace(/[<>]/g, ' ')); pr.cvs = pr.cvs || {}; pr.cvs[id] = { d, tpl: clean(body.tpl, 20), fin: clean(body.fin, 20), kind, t: now() };
    if (body.main !== false) { pr.cvd = d; pr.cvt = clean(body.tpl, 20); pr.cvf = clean(body.fin, 20); pr.cvmain = id }
    await db.prepare(`UPDATE users SET profile=? WHERE id=?`).bind(JSON.stringify(pr), u.id).run(); return json({ ok: true });
  }
  // ---- CV plans ----
  if (act === 'cvplan' && m === 'GET') { let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {} const st = await cvState(db, u, pr); st.pay = !!payWith(env); st.prices = await cvPrices(db); return json(st) }
  if (act === 'cvpay' && m === 'POST') {
    const plan = CVP[body.plan] ? body.plan : ''; if (!plan) return bad('Choose Silver, Platinum or Diamond.');
    if (!payWith(env)) return bad('Paying on the website opens soon. Try again later.', 503);
    if (!await limit(db, 'cp:' + u.id, 12)) return bad('Too many tries. Try again in an hour.', 429);
    const phone = nine(body.phone || u.phone); if (!phone || !/^7[2389]\d{7}$/.test(phone)) return bad('Write the mobile money number you pay with, like 0788 123 456.');
    const rate = await usdRate(db), rwf = rwfOf(CVP[plan].usd, rate), id = rid('CP');
    let a; try { a = await payAsk(env, id, phone, rwf, plan) } catch (e) { return bad('Mobile money didn’t answer. Check the number and try again in a minute.', 502) }
    await db.prepare(`INSERT INTO cvpay (id,uid,phone,plan,usd,rwf,rate,via,net,xref,status,created) VALUES (?,?,?,?,?,?,?,?,?,?,'pending',?)`).bind(id, u.id, phone, plan, CVP[plan].usd, rwf, rate, a.via, /^7[89]/.test(phone) ? 'mtn' : 'airtel', a.xref, now()).run();
    return json({ ok: true, id, rwf });
  }
  if (act === 'cvpay' && m === 'GET') {
    let row = await db.prepare(`SELECT * FROM cvpay WHERE id=? AND uid=?`).bind(new URL(req.url).searchParams.get('id') || '', u.id).first(); if (!row) return bad('Not found', 404);
    row = await payCheck(db, env, row); return json({ id: row.id, plan: row.plan, status: row.status, rwf: row.rwf });
  }
  // a new CV takes one place in the plan; opening, editing and downloading a CV you already have is free
  if (act === 'cvslot' && m === 'POST') {
    let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {} const st = await cvState(db, u, pr);
    const id = clean(body.id, 24), kind = KINDS[body.kind] ? body.kind : 'std'; if (!/^[\w-]{3,24}$/.test(id)) return bad('Bad CV.');
    pr.cvused = pr.cvused || [];
    pr.cvkinds = pr.cvkinds || {};
    if (pr.cvused.includes(id)) {                                                       // a CV you have: free to open again, but not to turn into a kind your plan doesn't give
      const had = KINDS[pr.cvkinds[id] || 'std'];
      if (KINDS[kind] > had) { if (KINDS[kind] > st.lv) return json({ ok: false, need: Object.keys(CVP).find(k => CVP[k].lv === KINDS[kind]) }, 402); pr.cvkinds[id] = kind; await db.prepare(`UPDATE users SET profile=? WHERE id=?`).bind(JSON.stringify(pr), u.id).run() }
      return json({ ok: true, left: st.left });
    }
    if (!st.left) return json({ ok: false, need: 'plan', ended: st.ended }, 402);
    if (KINDS[kind] > st.lv) return json({ ok: false, need: Object.keys(CVP).find(k => CVP[k].lv === KINDS[kind]) }, 402);
    pr.cvused.push(id); pr.cvkinds[id] = kind; if (st.left === 1) pr.cvepoch = now();                         // the last CV of this plan: the plan ends here
    await db.prepare(`UPDATE users SET profile=? WHERE id=?`).bind(JSON.stringify(pr), u.id).run();
    return json({ ok: true, left: st.left - 1 });
  }
  if (act === 'cvletter' && m === 'POST') {
    let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {} const st = await cvState(db, u, pr);
    if (!st.letters) return json({ ok: false, need: 'plan' }, 402);
    if (body.kind === 'global' && st.lv < 2) return json({ ok: false, need: 'platinum' }, 402);
    pr.cvlet = (pr.cvlet || 0) + 1; await db.prepare(`UPDATE users SET profile=? WHERE id=?`).bind(JSON.stringify(pr), u.id).run();
    return json({ ok: true, letters: st.letters - 1 });
  }
  if (act === 'cvget' && m === 'GET') {                                                 // one saved CV, to open it again
    let pr = {}; try { pr = JSON.parse(u.profile || '{}') } catch (e) {} const id = new URL(req.url).searchParams.get('id') || '';
    const c = (pr.cvs || {})[id] || (id === 'legacy' && pr.cvd ? { d: pr.cvd, tpl: pr.cvt, fin: pr.cvf, kind: 'std' } : null); if (!c) return bad('Not found', 404);
    return json({ id, ...c });
  }
  if (act === 'cv' && m === 'GET') {
    const r = await db.prepare(`SELECT cv,cv_mime,cv_name FROM users WHERE id=?`).bind(u.id).first(); if (!r || !r.cv) return bad('No CV yet.', 404);
    return new Response(new Uint8Array(r.cv), { headers: { 'Content-Type': r.cv_mime, 'Content-Disposition': `inline; filename="${String(r.cv_name).replace(/[^\w.\- ]/g, '_')}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  }
  if (act === 'delete' && m === 'POST') {
    const r = await db.prepare(`SELECT pass,salt FROM users WHERE id=?`).bind(u.id).first();
    if (r.salt ? r.pass !== await pbk(String(body.password || ''), r.salt) : String(body.password || '').trim().toUpperCase() !== 'DELETE') return bad(r.salt ? 'The password is not right.' : 'Type DELETE to confirm.', 401);
    await db.batch([db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(u.id), db.prepare(`DELETE FROM saved_jobs WHERE uid=?`).bind(u.id), db.prepare(`DELETE FROM myapps WHERE uid=?`).bind(u.id), db.prepare('DELETE FROM email_identity WHERE uid=?').bind(u.id), db.prepare('DELETE FROM email_challenge WHERE uid=?').bind(u.id), db.prepare(`DELETE FROM users WHERE id=?`).bind(u.id)]);
    return signedOut(json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }));
  }
  return bad('Not found', 404);
}
// ---------------- CV plans ----------------
// Silver $1.50 = 3 CVs + 3 cover letters · Platinum $5 = 5 + 5, plus the work-abroad CV and checklist · Diamond $10 = 10 + 10, plus the global standard CV and interview prep.
// Paying again adds to what is left (Silver with 2 left + Silver = 5 CVs). A plan ends when its CVs are used; its extras end with it.
// Cover letters last until their own number is used. Prices are in dollars; people pay in francs at the day's rate, worked out here.
// The only way to pay: signed in, on the website, approved with the PIN on the person's own phone (Paypack, or MTN MoMo directly).
const CVP = { silver: { usd: 1.5, cvs: 3, lv: 1, letters: 3 }, platinum: { usd: 5, cvs: 5, lv: 2, letters: 5 }, diamond: { usd: 10, cvs: 10, lv: 3, letters: 10 } };
async function usdRate(db) {
  const r = await db.prepare(`SELECT v,t FROM kv WHERE k='usdrwf'`).first().catch(() => null);
  if (r && now() - r.t < 12 * 36e5) return +r.v;
  try {
    const j = await (await fetch('https://open.er-api.com/v6/latest/USD', { cf: { cacheTtl: 3600 } })).json(), v = j && j.rates && +j.rates.RWF;
    if (v > 800 && v < 4000) { await db.prepare(`INSERT OR REPLACE INTO kv (k,v,t) VALUES ('usdrwf',?,?)`).bind(String(v), now()).run(); return v }
  } catch (e) {}
  return r ? +r.v : 1475;                                                              // the last known rate, or the rate on 17 Nov 2026
}
const rwfOf = (usd, rate) => Math.ceil(usd * rate / 10) * 10;
async function cvPrices(db) { const rate = await usdRate(db); return { rate, plans: Object.fromEntries(Object.entries(CVP).map(([k, p]) => [k, { usd: p.usd, rwf: rwfOf(p.usd, rate), cvs: p.cvs, letters: p.letters }])) } }
// what an account has: CVs left, cover letters left, the plan level that is on now, and whether the plan has ended
function cvLedger(paid, pr) {
  const epoch = pr.cvepoch || 0, total = paid.reduce((a, r) => a + CVP[r.plan].cvs, 0) + (pr.cvfree ? 1 : 0), used = (pr.cvused || []).length;
  const left = Math.max(0, total - used), cur = paid.filter(r => r.done > epoch);
  const lv = left ? cur.reduce((a, r) => Math.max(a, CVP[r.plan].lv), 0) : 0;
  return { total, used, left, lv, plan: Object.keys(CVP).find(k => CVP[k].lv === lv) || null, ended: paid.length > 0 && !left,
    last: paid.length ? paid[paid.length - 1].plan : null, letters: Math.max(0, paid.reduce((a, r) => a + CVP[r.plan].letters, 0) - (pr.cvlet || 0)), free: pr.cvfree ? 1 : 0 };
}
async function cvState(db, u, pr) {
  const rows = (await db.prepare(`SELECT id,plan,rwf,status,via,created,done FROM cvpay WHERE uid=? ORDER BY created ASC LIMIT 200`).bind(u.id).all()).results;
  const paid = rows.filter(r => r.status === 'paid' && CVP[r.plan]);
  return { ...cvLedger(paid, pr), ids: pr.cvused || [], kinds: pr.cvkinds || {}, cvs: Object.entries(pr.cvs || {}).map(([id, c]) => ({ id, kind: c.kind, tpl: c.tpl, fin: c.fin, t: c.t, title: (c.d && c.d.title) || '' })), main: pr.cvmain || (pr.cvd ? 'legacy' : ''),
    pending: rows.filter(r => r.status === 'pending').map(r => ({ id: r.id, plan: r.plan, rwf: r.rwf, t: r.created })),
    paid: paid.map(r => ({ id: r.id, plan: r.plan, rwf: r.rwf, t: r.done })).reverse().slice(0, 20) };
}
// ---- the payment provider: Paypack (MTN + Airtel) when PAYPACK_ID/PAYPACK_SECRET are set, else MTN MoMo when MOMO_* are set ----
const payWith = env => env && env.PAYPACK_ID && env.PAYPACK_SECRET ? 'paypack' : env && env.MOMO_USER && env.MOMO_KEY && env.MOMO_SUB ? 'mtn' : '';
let ppTok = null, momoTok = null;
async function paypack(env, path, opt = {}) {
  const base = (env.PAYPACK_BASE || 'https://payments.paypack.rw/api').replace(/\/$/, '');
  if (!ppTok || ppTok.exp < now()) {                                                  // access tokens last about 15 minutes; a new one is asked for after 10
    const r = await fetch(base + '/auth/agents/authorize', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ client_id: env.PAYPACK_ID, client_secret: env.PAYPACK_SECRET }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.access) throw new Error('auth');
    ppTok = { t: j.access, exp: now() + 10 * 6e4 };
  }
  return fetch(base + path, { ...opt, headers: { Authorization: 'Bearer ' + ppTok.t, Accept: 'application/json', 'Content-Type': 'application/json', ...(opt.headers || {}) } });
}
async function momo(env, path, opt = {}) {
  const base = (env.MOMO_BASE || 'https://proxy.momoapi.mtn.com').replace(/\/$/, ''), sub = env.MOMO_SUB;
  if (!momoTok || momoTok.exp < now()) {
    const r = await fetch(base + '/collection/token/', { method: 'POST', headers: { Authorization: 'Basic ' + btoa(env.MOMO_USER + ':' + env.MOMO_KEY), 'Ocp-Apim-Subscription-Key': sub } });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) throw new Error('auth');
    momoTok = { t: j.access_token, exp: now() + ((+j.expires_in || 3600) - 60) * 1000 };
  }
  return fetch(base + '/collection/v1_0/' + path, { ...opt, headers: { Authorization: 'Bearer ' + momoTok.t, 'X-Target-Environment': env.MOMO_ENV || 'mtnrwanda', 'Ocp-Apim-Subscription-Key': sub, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
}
// ask the person's phone for the PIN; returns the provider's reference
async function payAsk(env, id, phone, rwf, plan) {
  const via = payWith(env);
  if (via === 'paypack') {
    const r = await paypack(env, '/transactions/cashin', { method: 'POST', headers: { 'Idempotency-Key': id.replace(/-/g, '').slice(0, 32), 'X-Webhook-Mode': env.PAYPACK_MODE || 'production' }, body: JSON.stringify({ amount: rwf, number: '0' + phone }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.ref) throw new Error('ask'); return { via, xref: String(j.ref) };
  }
  if (via === 'mtn') {
    const xref = crypto.randomUUID();
    const r = await momo(env, 'requesttopay', { method: 'POST', headers: { 'X-Reference-Id': xref }, body: JSON.stringify({ amount: String(rwf), currency: env.MOMO_CUR || 'RWF', externalId: id, payer: { partyIdType: 'MSISDN', partyId: '250' + phone }, payerMessage: 'Elite Jobs Rwanda CV ' + plan, payeeNote: plan + ' ' + id }) });
    if (r.status !== 202) throw new Error('ask'); return { via, xref };
  }
  throw new Error('off');
}
// mark a payment paid only when the provider says it succeeded for at least the amount asked
async function paySettle(db, row, ok, amount, ref, why) {
  if (row.status !== 'pending') return row;
  if (ok && Math.round(+amount) >= row.rwf) { await db.prepare(`UPDATE cvpay SET status='paid',done=?,ref=?,by=? WHERE id=? AND status='pending'`).bind(now(), clean(ref || row.xref, 60), row.via === 'paypack' ? 'Paypack' : 'MTN MoMo', row.id).run(); return { ...row, status: 'paid' } }
  await db.prepare(`UPDATE cvpay SET status='failed',done=?,note=? WHERE id=? AND status='pending'`).bind(now(), clean(why || (ok ? 'Amount too small' : 'Not approved'), 80), row.id).run(); return { ...row, status: 'failed' };
}
async function payCheck(db, env, row) {
  if (row.status !== 'pending') return row;
  try {
    if (row.via === 'paypack' && payWith(env) === 'paypack') {
      const r = await paypack(env, '/transactions/find/' + encodeURIComponent(row.xref)), j = r.ok ? await r.json().catch(() => ({})) : {}, st = String(j.status || '').toLowerCase();
      if (st === 'successful') return paySettle(db, row, true, j.amount, j.ref);
      if (st === 'failed') return paySettle(db, row, false, 0, '', 'Not approved');
    }
    if (row.via === 'mtn' && payWith(env) === 'mtn') {
      const r = await momo(env, 'requesttopay/' + row.xref), j = r.ok ? await r.json().catch(() => ({})) : {};
      if (j.status === 'SUCCESSFUL') return paySettle(db, row, true, j.amount, j.financialTransactionId);
      if (j.status === 'FAILED' || j.status === 'REJECTED') return paySettle(db, row, false, 0, '', j.reason || 'Not approved');
    }
  } catch (e) {}
  if (now() - row.created > 15 * 6e4) return paySettle(db, row, false, 0, '', 'Not approved in 15 minutes');
  return row;
}
const KINDS = { std: 1, abroad: 2, global: 3 };   // the plan a kind of CV needs
const b64hmac = async (key, msg) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), new TextEncoder().encode(msg)))));

// a signed-in job seeker applying with their own (SMS-proven) phone: their account CV goes with the application if they didn't attach one
// a signed-in job seeker applying: the application is tagged with their account (mid), so the Hub's "Website members" shows it.
// Their own account CV goes with it when they applied with their own number and attached none. acct=1 only when that number was proven.
async function accountFor(req, db, phone) {
  const u = await me(req, db).catch(() => null); if (!u || !u.ok) return null;
  const same = !!u.phone && u.phone === nine(phone);
  const r = same ? await db.prepare(`SELECT cv,cv_mime,cv_name FROM users WHERE id=?`).bind(u.id).first() : null;
  return { id: u.id, proven: same && !!u.vf, cv: r && r.cv ? { mime: r.cv_mime, name: r.cv_name || 'CV', data: new Uint8Array(r.cv) } : null };
}
// ---------------- an application from the website ----------------
// posts taken down by staff are deleted; expired posts stay 90 days as the closed archive, then are deleted
async function purge(db) {
  const t = now();
  await db.prepare(`DELETE FROM posts WHERE removed=1 OR expires<=?`).bind(t - 90 * 864e5).run();
  // applications the Hub never collected are not kept forever: gone after 30 days, photos with them
  const old = t - 30 * 864e5;
  await db.batch([db.prepare(`DELETE FROM photos WHERE app_id IN (SELECT id FROM apps WHERE created<?)`).bind(old), db.prepare(`DELETE FROM apps WHERE created<?`).bind(old),
    db.prepare(`DELETE FROM applied WHERE post_id NOT IN (SELECT id FROM posts WHERE expires>?)`).bind(t)]);   // the job ended: its fingerprints go too
}
// the same person can apply to a job only once: matched by phone number (last 9 digits) or national ID, per job and position
async function prints(postId, position, d) {
  const keys = [], ph = String(d.phone || '').replace(/\D/g, '').slice(-9), id = String(d.idno || '').replace(/\D/g, '');
  if (ph.length === 9) keys.push('ph:' + ph);
  if (id.length >= 10) keys.push('id:' + id);
  const out = [];
  for (const k of keys) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(postId + '|' + String(position).toLowerCase().replace(/\s+/g, ' ') + '|' + k));
    out.push([...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''));
  }
  return out;
}
// ---------------- "Message us" about an open job: just a name and a phone number ----------------
// Rwandan numbers only (07x xxx xxxx, +250 7x…); the Hub answers by SMS or a call — no WhatsApp.
function rwPhone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('250')) d = d.slice(3); if (d.startsWith('0')) d = d.slice(1);
  return /^7[2389]\d{7}$/.test(d) ? '+250' + d : null;
}
// ---------------- the open-job application: 4 chapters, checked here again (the browser checks are only a convenience) ----------------
const DISPOSABLE = /(^|\.)(mailinator|guerrillamail|10minutemail|tempmail|temp-mail|yopmail|trashmail|getnada|sharklasers|dispostable|maildrop|throwawaymail|fakeinbox|mintemail|moakt|emailondeck|mohmal)\./i;
async function emailCheck(e) {
  e = String(e || '').trim().toLowerCase();
  if (!/^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e) || e.length > 120) return { ok: false, why: 'format' };
  const dom = e.split('@')[1];
  if (DISPOSABLE.test(dom + '.')) return { ok: false, why: 'disposable' };
  if (/^(gmail|yahoo|outlook|hotmail|icloud|live|proton|protonmail|aol|gmx|zoho|yandex)\.(com|fr|co\.uk|me)$/.test(dom)) return { ok: true };
  try {
    const q = t => fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dom)}&type=${t}`, { headers: { accept: 'application/dns-json' } }).then(r => r.json());
    const mx = await q('MX'); if (mx.Status === 3) return { ok: false, why: 'domain' };
    if ((mx.Answer || []).some(a => a.type === 15 && !/^0\s+\.$/.test(a.data))) return { ok: true };
    const a = await q('A'); return (a.Answer || []).length ? { ok: true } : { ok: false, why: 'domain' };
  } catch (x) { return { ok: true, unchecked: true } }   // the check itself failed: don't punish the applicant
}
const SECTORS = new Map(RW.flatMap(p => p.d.map(d => [d.n, new Set(d.s)])));
const SHIFTS = ['day', 'night', 'full', 'contract'], AVAIL = ['today', 'd2', 'w1', 'w2', 'm1', 'anytime'], CALLT = ['am', 'mid', 'pm', 'any'];
// salary ranges and the job rule (same as the form): cleaning up to 120,000, hospitality up to 250,000, managers/office all; Admin can set a job's limit
const SAL_R = [[0, 50000], [40000, 100000], [70000, 120000], [100000, 150000], [150000, 200000], [180000, 250000], [250000, 0]];
function salCap(job, title, cat) {
  if (job && job.salmax !== undefined && job.salmax !== '') return Number(job.salmax) || 0;
  const t = String(title || '').toLowerCase(), c = String(cat || '').toLowerCase();
  if (/manager|supervisor|head |chef|accountant|engineer|developer|officer|administrator|coordinator/.test(t)) return 0;
  if (/clean|housekeep|maid|laundry|gardener|nanny|house ?help|cleaning/.test(t + ' ' + c)) return 120000;
  if (/waiter|waitress|bar(man|maid|tender)?|cashier|counter|reception|cook|kitchen|server|host|hospitality/.test(t + ' ' + c)) return 250000;
  return 0;
}
// Jobs that don't need experience or a CV (same list as public/app.js). Every other opening job needs a CV.
const NO_CV = /\b(clean(er|ing)?|house ?(keeper|help|girl|boy)|housekeeping|mucoma|maid|security|guard|bouncer|data entry|kitchen (help|helper|porter)|dish ?wash(er)?|car ?wash(er)?|gardener|porter|loader|delivery|rider|usher|promoter)\b/i;
const EDU = ['none', 'primary', 'olevel', 'alevel', 'tvet', 'diploma', 'bachelor', 'master'];
const DOC = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/(jpeg|png|webp))$/;
async function inquire(req, db, u) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local', hour = Math.floor(now() / 36e5), k = `inq:${ip}:${hour}`;
  const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= 8) return bad('Too many applications from this connection. Please try again in an hour.', 429);
  let f; try { f = await req.formData(); } catch (e) { return bad('The application didn’t arrive. Please try again.'); }
  if (clean(f.get('website'))) return json({ ok: true });                 // a bot filled the hidden field
  const g = (n, max = 80) => clean(f.get(n), max);
  const first = g('first', 40), last = g('last', 40), phone = rwPhone(u.phone), waRaw = g('wa', 20), wa = waRaw ? rwPhone(waRaw) : phone;
  if (first.length < 2 || last.length < 2) return bad('Write your first name and your last name.');
  if (!phone) return bad('Add your phone number in My Elite first.');
  if (waRaw && !wa) return bad('Your WhatsApp number isn’t a Rwandan number.');
  const email = g('email', 120).toLowerCase(), em = await emailCheck(email);
  if (!em.ok) return bad(em.why === 'disposable' ? 'Use your own email address, not a temporary one.' : em.why === 'domain' ? 'That email address can’t receive mail. Check the part after @.' : 'Write a full email address, like name@gmail.com.');
  const gender = g('gender', 2); if (!['f', 'm'].includes(gender)) return bad('Choose your gender.');
  const born = g('born', 10), age = /^\d{4}-\d{2}-\d{2}$/.test(born) ? Math.floor((now() - Date.parse(born)) / 31557600000) : 0;
  if (age < 16 || age > 70) return bad('Check your date of birth — you need to be between 16 and 70.');
  const idno = g('idno', 20).replace(/\s/g, ''); if (!/^[1-3]\d{15}$/.test(idno)) return bad('Your national ID number has 16 digits.');
  const place = (d, sct, what) => { const ss = SECTORS.get(d); if (!ss) return `Choose the district where you ${what}.`; if (sct !== 'any' && !ss.has(sct)) return `Choose the sector where you ${what}.`; return ''; };
  const ld = g('live_d', 40), ls = g('live_s', 40), wd = g('work_d', 40), ws = g('work_s', 40);
  const pe = place(ld, ls === 'any' ? '' : ls, 'live') || place(wd, ws, 'want to work'); if (pe) return bad(pe);
  const shift = g('shift', 10); if (!SHIFTS.includes(shift)) return bad('Choose one shift.');
  const avail = g('avail', 80).split(',').filter(x => AVAIL.includes(x)); if (!avail.length) return bad('Tick when you are available.');
  const callt = CALLT.includes(g('callt', 4)) ? g('callt', 4) : 'any';   // the applicant's best time for our call (Mon–Sat 9–17)

  const edu = g('edu', 10); if (!EDU.includes(edu)) return bad('Choose your education level.');
  let exp = []; try { exp = JSON.parse(g('exp', 3000)) } catch (e) {}
  exp = (Array.isArray(exp) ? exp : []).slice(0, 3).map(x => ({ at: clean(x.at, 80), role: clean(x.role, 60), from: clean(x.from, 7), to: x.now ? '' : clean(x.to, 7), now: !!x.now })).filter(x => x.at);
  const noexp = f.get('noexp') === 'yes';
  if (!noexp && !exp.length) return bad('Add where you worked, or tick “No work experience yet”.');
  if (exp.some(x => !x.role || !/^\d{4}-\d{2}$/.test(x.from) || (!x.now && !/^\d{4}-\d{2}$/.test(x.to)) || (!x.now && x.to < x.from))) return bad('Check the dates and role for each job you listed.');
  // the job: the gender requirement is the employer's, set on the job in the Hub
  const kind = ['job', 'position', 'general'].includes(g('kind', 10)) ? g('kind', 10) : 'general', jobId = g('job', 60), job = kind === 'job' ? JOBS.find(j => j.id === jobId) : null;
  const si = Number(g('salary', 2)), cap = salCap(job, g('title', 80), job ? job.category : g('cat', 60)), range = SAL_R[si];
  if (!range || !Number.isInteger(si) || (cap && !(range[1] && range[1] <= cap))) return bad('Choose the salary range you expect.');
  const salary = { min: range[0], max: range[1], label: range[1] ? `${range[0].toLocaleString('en-US')} – ${range[1].toLocaleString('en-US')}` : `${range[0].toLocaleString('en-US')} and above` };
  if (job && job.gender && job.gender !== gender) return bad(`This job is for ${job.gender === 'f' ? 'women' : 'men'} only — that is the employer’s requirement. Look at the other open jobs.`, 409);
  // files: 3 photos (made smaller on the phone), CV required, certificate optional
  const files = [];
  for (const n of [0, 1, 2]) { const p = f.get('p' + n); if (!p || typeof p === 'string' || !IMG.test(p.type) || p.size < 15e3 || p.size > 1.6e6) return bad('Add 3 clear photos of yourself.'); files.push(['p' + n, p]); }
  // the CV is needed for every job except the ones that need no experience; the certificate stays optional
  for (const k of ['cv', 'cert']) { const d = f.get(k); if (d && typeof d !== 'string' && d.size && DOC.test(d.type) && d.size <= 1.9e6) files.push([k, d]); }
  const acct = await accountFor(req, db, phone);
  if (acct && acct.cv && !files.some(x => x[0] === 'cv')) { const c = acct.cv; files.push(['cv', { type: c.mime, name: c.name, size: c.data.length, arrayBuffer: async () => c.data }]); }
  if (!NO_CV.test(g('title', 80)) && !files.some(x => x[0] === 'cv')) return bad('Add your CV — a PDF, Word file or a clear photo of it, up to 1.9 MB.');
  let checks = []; try { checks = JSON.parse(g('checks', 2000)) } catch (e) {}
  const title = g('title', 80) || 'General application';
  const fp = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(title.toLowerCase() + '|' + phone)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const seen = await db.prepare(`SELECT t FROM inq_seen WHERE k=? AND t>?`).bind(fp, now() - 14 * 864e5).first();
  if (seen) return json({ ok: true, again: true });
  const qt = await quotaLeft(db, phone); if (qt.on && qt.left <= 0) return json({ ok: false, limit: true, error: LIMIT_MSG(qt) }, 402);
  const id = rid('IQ');
  const data = { kind, job: job ? job.id : jobId, title, cat: g('cat', 60), loc: g('loc', 60), img: MEDIA.test(String(f.get('img') || '')) ? String(f.get('img')) : '',
    name: first + ' ' + last, first, last, phone, wa, email, gender, born, age, idno, member: f.get('member') === 'yes', live: { d: ld, s: ls }, work: { d: wd, s: ws }, shift, avail, callt, salary, edu, school: g('school', 100), exp, noexp,
    acct: acct && acct.proven ? 1 : 0, mid: acct ? acct.id : '', checks: (Array.isArray(checks) ? checks : []).slice(0, 3).map(c => ({ camera: clean(c && c.camera, 60), taken: clean(c && c.taken, 20), flags: (c && Array.isArray(c.flags) ? c.flags : []).map(x => clean(x, 20)).slice(0, 5) })), lang: ['en', 'rw', 'fr'].includes(g('lang', 2)) ? g('lang', 2) : 'en' };
  await db.batch([
    db.prepare(`INSERT INTO inquiries (id,created,data) VALUES (?,?,?)`).bind(id, now(), JSON.stringify(data)),
    ...await Promise.all(files.map(async ([key, file]) => db.prepare(`INSERT INTO inq_files (inq_id,k,mime,name,size,data) VALUES (?,?,?,?,?,?)`).bind(id, key, file.type, clean(file.name, 80), file.size, new Uint8Array(await file.arrayBuffer())))),
    db.prepare(`INSERT OR REPLACE INTO inq_seen (k,t) VALUES (?,?)`).bind(fp, now()),
    ...(qt.on ? [db.prepare(`INSERT OR IGNORE INTO qused (id,h,t) VALUES (?,?,?)`).bind(id, qt.h, now())] : []),
    db.prepare(`DELETE FROM inq_seen WHERE t<?`).bind(now() - 14 * 864e5),
    db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now())
  ]);
  await recordMine(db, u.id, { kind: 'open', job: data.job, title, ref: id });
  return json({ ok: true, id });
}
const FULL_MSG = 'This job is full: it has all the applicants it needs. Look at the other jobs on the site.';
async function apply(req, db, u) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local', hour = Math.floor(now() / 36e5), k = `${ip}:${hour}`;
  const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= 6) return bad('Too many applications from this connection. Please try again in an hour.', 429);
  let form; try { form = await req.formData(); } catch (e) { return bad('The form didn’t arrive. Please try again.'); }
  if (clean(form.get('website'))) return json({ ok: true, ref: 'U-OK' }); // a bot filled the hidden field
  const postId = clean(form.get('post'), 40);
  const post = await db.prepare(`SELECT id,title,kind,positions,rules,country,cap,napps FROM posts WHERE id=? AND removed=0 AND expires>?`).bind(postId, now()).first();
  if (!post) return bad('This urgent job has just closed. Look at the other jobs on the site.', 410);
  if (post.cap && (post.napps || 0) >= post.cap) return json({ ok: false, full: true, error: FULL_MSG }, 410);
  const f = n => clean(form.get(n), n === 'about' ? 600 : 120);
  const data = {
    name: f('name'), phone: u.phone ? nicePhone(u.phone) : '', whatsapp: f('whatsapp'), idno: f('idno'), born: f('born'), lives: f('lives'),
    experience: f('experience'), lastJob: f('lastJob'), education: f('education'), languages: f('languages'), start: f('start'), about: f('about'),
    consent: form.get('consent') === 'yes', position: clean(form.get('position'), 60), country: post.country || 'RW',
    member: form.get('member') === 'yes', memberNo: form.get('member') === 'yes' ? clean(form.get('memberNo'), 30) : '',
    email: clean(form.get('email'), 120).toLowerCase(), gender: ['f', 'm'].includes(clean(form.get('gender'), 2)) ? clean(form.get('gender'), 2) : ''
  };
  const rules = readRules(post.rules);
  if (!data.position && post.kind === 'card') data.position = post.title;
  data.job = post.title;                                            // kept so the Hub still knows the post after it is deleted
  if (!data.position || data.position.length < 2) return bad('Please choose the position you are applying for.');
  const need = { name: 'your full name', phone: 'your phone number', lives: 'where you live', experience: 'your experience', start: 'when you can start' };
  if (!data.phone) return bad('Add your phone number in My Elite first.');
  for (const [kk, label] of Object.entries(need)) if (!data[kk] || data[kk].length < 2) return bad(`Please add ${label}.`);
  if (!/^[+0-9 ()-]{9,16}$/.test(data.phone)) return bad('Check your phone number (for example 0788 123 456).');
  if (!data.gender) return bad('Please choose your gender.');
  if (rules.gender !== 'any' && rules.gender !== data.gender) return bad(`This job is for ${rules.gender === 'f' ? 'women' : 'men'} only — that is the employer’s requirement. Look at the other jobs.`, 409);
  if (data.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(data.email)) return bad('Check your email address, or leave it empty.');
  if (!data.consent) return bad('Please agree that we can use your details for this job.');
  // documents: the CV is n=3, the diploma or certificate n=4. The post decides which are required.
  const docs = [], acct = await accountFor(req, db, data.phone); data.acct = acct && acct.proven ? 1 : 0; data.mid = acct ? acct.id : '';
  for (const [k, n, label] of [['cv', 3, 'your CV'], ['dip', 4, 'your diploma or certificate']]) {
    const d = form.get(k);
    if (d && typeof d !== 'string' && d.size) {
      if (!DOC.test(d.type)) return bad(`Send ${label} as a PDF, a Word file or a photo.`);
      if (d.size > 2e6) return bad(`The file for ${label} is too large (2 MB at most).`);
      docs.push({ n, mime: d.type, data: new Uint8Array(await d.arrayBuffer()) });
    } else if (k === 'cv' && acct && acct.cv) { docs.push({ n, mime: acct.cv.mime, data: acct.cv.data });
    } else if (rules[k]) return bad(`This job needs ${label}. Add it, then send again.`);
  }
  data.files = docs.map(d => d.n === 3 ? 'cv' : 'dip');
  const photos = [];
  for (let n = 0; n < 3; n++) {
    const p = form.get('p' + n);
    if (!p || typeof p === 'string' || !p.size) return bad('Please add all 3 photos.');
    if (!IMG.test(p.type)) return bad('Photos must be JPG, PNG or WebP pictures.');
    if (p.size > 3e6) return bad('One photo is too large. Try another picture.');
    photos.push({ mime: p.type, data: new Uint8Array(await p.arrayBuffer()) });
  }
  const fp = await prints(post.id, data.position, data);
  if (fp.length) {
    const seen = await db.prepare(`SELECT k FROM applied WHERE k IN (${fp.map(() => '?').join(',')}) LIMIT 1`).bind(...fp).first();
    if (seen) return json({ ok: false, dup: true, error: `You already applied for ${data.position} here. We have your application — please wait for our call.` }, 409);
  }
  const qt = await quotaLeft(db, data.phone); if (qt.on && qt.left <= 0) return json({ ok: false, limit: true, error: LIMIT_MSG(qt) }, 402);
  const id = rid('UA');
  // the applicant limit: take a place first, in one step, so two people can never take the last place together
  if (post.cap) { const got = await db.prepare(`UPDATE posts SET napps=COALESCE(napps,0)+1 WHERE id=? AND COALESCE(napps,0)<cap`).bind(post.id).run(); if (!got.meta || !got.meta.changes) return json({ ok: false, full: true, error: FULL_MSG }, 410); }
  else await db.prepare(`UPDATE posts SET napps=COALESCE(napps,0)+1 WHERE id=?`).bind(post.id).run();
  try { await db.batch([
    ...(qt.on ? [db.prepare(`INSERT OR IGNORE INTO qused (id,h,t) VALUES (?,?,?)`).bind(id, qt.h, now())] : []),
    ...fp.map(k => db.prepare(`INSERT OR IGNORE INTO applied (k,post_id,t) VALUES (?,?,?)`).bind(k, post.id, now())),
    db.prepare(`INSERT INTO apps (id,post_id,created,data) VALUES (?,?,?,?)`).bind(id, post.id, now(), JSON.stringify(data)),
    ...photos.map((p, n) => db.prepare(`INSERT INTO photos (app_id,n,mime,data) VALUES (?,?,?,?)`).bind(id, n, p.mime, p.data)),
    ...docs.map(d => db.prepare(`INSERT INTO photos (app_id,n,mime,data) VALUES (?,?,?,?)`).bind(id, d.n, d.mime, d.data)),
    db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()),
    db.prepare(`DELETE FROM hits WHERE t<?`).bind(now() - 864e5)
  ]); } catch (e) { await db.prepare(`UPDATE posts SET napps=MAX(0,COALESCE(napps,0)-1) WHERE id=?`).bind(post.id).run(); throw e; }   // give the place back
  const ref = id.replace('UA-', 'U-').slice(0, 8);
  await recordMine(db, u.id, { kind: post.country && post.country !== 'RW' ? 'abroad' : 'urgent', job: post.id, title: data.position || post.title, ref });
  return json({ ok: true, ref });
}
