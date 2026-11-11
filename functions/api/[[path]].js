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
// Public: POST /api/inquire       a job seeker leaves their name and phone about an open job (replaces WhatsApp)
//
// The office Hub is never exposed to the internet: it calls this API, never the other way round.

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
    db.prepare(`CREATE TABLE IF NOT EXISTS photos (app_id TEXT, n INTEGER, mime TEXT, data BLOB, PRIMARY KEY (app_id, n))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER, t INTEGER)`),
    // one row per person per job: a one-way fingerprint of the phone / ID number, never the number itself
    db.prepare(`CREATE TABLE IF NOT EXISTS applied (k TEXT PRIMARY KEY, post_id TEXT, t INTEGER)`),
    // "Message us" on open jobs: kept only until the Hub collects them
    db.prepare(`CREATE TABLE IF NOT EXISTS inquiries (id TEXT PRIMARY KEY, created INTEGER, data TEXT)`),
    // one message per phone per job for 14 days: a one-way fingerprint, never the number itself
    db.prepare(`CREATE TABLE IF NOT EXISTS inq_seen (k TEXT PRIMARY KEY, t INTEGER)`)
  ]);
  // posts made before “Endover” cards existed get the new columns added in place
  const cols = (await db.prepare(`PRAGMA table_info(posts)`).all()).results.map(c => c.name);
  const add = [['kind', `TEXT DEFAULT 'flyer'`], ['tpl', 'TEXT'], ['meta', 'TEXT'], ['positions', 'TEXT']].filter(c => !cols.includes(c[0]));
  for (const [n, t] of add) { try { await db.prepare(`ALTER TABLE posts ADD COLUMN ${n} ${t}`).run(); } catch (e) { /* another request added it first */ } }
  ready = true;
}
const SAL = new Set(['month', 'week', 'day', 'hour', 'job']);
const TPLS = new Set(['hosp', 'clean', 'secur', 'drive', 'tech', 'fin', 'sales', 'health', 'build', 'edu', 'office', 'gen']);
function cleanMeta(m) {
  m = m || {}; const n = v => { v = Math.round(Number(v)); return v > 0 && v < 1e9 ? v : 0 };
  const list = (a, max, len) => (Array.isArray(a) ? a : []).map(x => clean(x, len)).filter(Boolean).slice(0, max);
  return { cat: TPLS.has(m.cat) ? m.cat : 'gen', type: clean(m.type, 30), salMin: n(m.salMin), salMax: n(m.salMax), per: SAL.has(m.per) ? m.per : 'month', neg: !!m.neg,
    loc: clean(m.loc, 80), openings: Math.min(n(m.openings), 999) || 1, exp: clean(m.exp, 40), edu: clean(m.edu, 40), req: list(m.req, 8, 70), ben: list(m.ben, 6, 30), desc: clean(m.desc, 600),
    photos: (Array.isArray(m.photos) ? m.photos : []).map(String).filter(u => u.length < 500 && /^https:\/\/images\.unsplash\.com\/[A-Za-z0-9._~\/?&=%:+-]+$/.test(u)).slice(0, 2),
    credit: list(m.credit, 2, 60) };
}
function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function onRequest(ctx) {
  const { request: req, env, params } = ctx;
  const parts = [].concat(params.path || []).filter(Boolean), m = req.method;
  if (!env.DB) return bad('The website database isn’t connected yet.', 503);
  const db = env.DB; await setup(db);
  try {
    // ---------------- public ----------------
    if (parts[0] === 'urgent') {
      if (parts.length === 1 && m === 'GET') {
        await purge(db);
        const r = await db.prepare(`SELECT id,title,role,text,place,expires,w,h,kind,tpl,meta,positions,(img IS NOT NULL) AS hasimg FROM posts WHERE removed=0 AND expires>? ORDER BY created DESC LIMIT 40`).bind(now()).all();
        return json({ posts: r.results.map(({ hasimg, meta, kind, positions, ...p }) => {
          let m = null; try { m = meta ? JSON.parse(meta) : null } catch (e) {}
          let ps = []; try { ps = positions ? JSON.parse(positions) : [] } catch (e) {}
          return { ...p, kind: kind || 'flyer', meta: m, positions: ps, img: hasimg ? `/api/urgent/img/${p.id}` : null };
        }) }, 200, { 'Cache-Control': 'public, max-age=20' });
      }
      if (parts[1] === 'img' && parts[2] && m === 'GET') {
        const p = await db.prepare(`SELECT mime,img FROM posts WHERE id=?`).bind(parts[2]).first();
        if (!p || !p.img) return bad('Not found', 404);
        return new Response(new Uint8Array(p.img), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'public, max-age=86400, immutable' } });
      }
      if (parts[1] === 'apply' && m === 'POST') return apply(req, db);
    }
    if (parts[0] === 'inquire' && parts.length === 1 && m === 'POST') return inquire(req, db);
    // ---------------- Hub only ----------------
    if (parts[0] === 'hub') {
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.HUB_TOKEN || !sameSecret(tok, env.HUB_TOKEN)) return bad('Not allowed', 401);
      if (parts[1] === 'posts' && parts.length === 2 && m === 'GET') {
        await purge(db);
        const r = await db.prepare(`SELECT id,title,role,text,place,created,expires,removed,by,kind,tpl FROM posts ORDER BY created DESC LIMIT 200`).all();
        const counts = await db.prepare(`SELECT post_id, COUNT(*) n FROM apps GROUP BY post_id`).all();
        return json({ posts: r.results, waiting: Object.fromEntries(counts.results.map(c => [c.post_id, c.n])) });
      }
      if (parts[1] === 'posts' && parts.length === 2 && m === 'POST') {
        const b = await req.json();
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
        await db.prepare(`INSERT OR REPLACE INTO posts (id,title,role,text,place,created,expires,removed,mime,img,w,h,by,kind,tpl,meta,positions) VALUES (?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?,?)`)
          .bind(id, title, clean(b.role, 60), card ? meta.desc : clean(b.text, 600), card ? meta.loc : clean(b.place, 80), now(), expires, card ? null : img.mime, bytes, card ? null : Number(img.w) || null, card ? null : Number(img.h) || null, clean(b.by, 60), card ? 'card' : 'flyer', tpl, meta ? JSON.stringify(meta) : null, card ? null : JSON.stringify((Array.isArray(b.positions) ? b.positions : []).map(x => clean(x, 60)).filter(Boolean).slice(0, 12))).run();
        return json({ ok: true, id });
      }
      if (parts[1] === 'posts' && parts[3] === 'remove' && m === 'POST') {
        await db.prepare(`DELETE FROM posts WHERE id=?`).bind(parts[2]).run();
        return json({ ok: true });
      }
      if (parts[1] === 'apps' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT a.id,a.post_id,a.created,a.data,p.title FROM apps a LEFT JOIN posts p ON p.id=a.post_id ORDER BY a.created ASC LIMIT 50`).all();
        return json({ apps: r.results.map(a => ({ id: a.id, post: a.post_id, title: a.title, created: a.created, data: JSON.parse(a.data || '{}') })) });
      }
      if (parts[1] === 'apps' && parts[3] === 'photo' && m === 'GET') {
        const p = await db.prepare(`SELECT mime,data FROM photos WHERE app_id=? AND n=?`).bind(parts[2], Number(parts[4])).first();
        if (!p) return bad('Not found', 404);
        return new Response(new Uint8Array(p.data), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'no-store' } });
      }
      if (parts[1] === 'inquiries' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT id,created,data FROM inquiries ORDER BY created ASC LIMIT 200`).all();
        return json({ inquiries: r.results.map(x => ({ id: x.id, created: x.created, ...JSON.parse(x.data || '{}') })) });
      }
      if (parts[1] === 'inquiries' && parts[2] === 'ack' && m === 'POST') {
        const b = await req.json().catch(() => ({})), ids = (Array.isArray(b.ids) ? b.ids : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 200);
        if (ids.length) await db.batch(ids.map(id => db.prepare(`DELETE FROM inquiries WHERE id=?`).bind(id)));
        return json({ ok: true, n: ids.length });
      }
      if (parts[1] === 'apps' && parts[3] === 'ack' && m === 'POST') {
        await db.batch([db.prepare(`DELETE FROM photos WHERE app_id=?`).bind(parts[2]), db.prepare(`DELETE FROM apps WHERE id=?`).bind(parts[2])]);
        return json({ ok: true });
      }
    }
    return bad('Not found', 404);
  } catch (e) {
    return bad('Something went wrong on our side. Please try again in a minute.', 500);
  }
}

// ---------------- an application from the website ----------------
// posts that ended or were taken down are deleted for good (their flyer image too) — nothing is kept
async function purge(db) {
  const t = now();
  await db.prepare(`DELETE FROM posts WHERE removed=1 OR expires<=?`).bind(t).run();
  // applications the Hub never collected are not kept forever: gone after 30 days, photos with them
  const old = t - 30 * 864e5;
  await db.batch([db.prepare(`DELETE FROM photos WHERE app_id IN (SELECT id FROM apps WHERE created<?)`).bind(old), db.prepare(`DELETE FROM apps WHERE created<?`).bind(old),
    db.prepare(`DELETE FROM applied WHERE post_id NOT IN (SELECT id FROM posts)`)]);   // the job ended: its fingerprints go too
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
async function inquire(req, db) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local', hour = Math.floor(now() / 36e5), k = `inq:${ip}:${hour}`;
  const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= 12) return bad('Too many messages from this connection. Please try again in an hour.', 429);
  const b = await req.json().catch(() => null); if (!b) return bad('The message didn’t arrive. Please try again.');
  if (clean(b.website)) return json({ ok: true });                     // a bot filled the hidden field
  const name = clean(b.name, 60), phone = rwPhone(b.phone);
  if (name.length < 2) return bad('Write your name.');
  if (!phone) return bad('Write a Rwandan phone number, like 0788 123 456.');
  const kind = ['job', 'position', 'general'].includes(b.kind) ? b.kind : 'general';
  const title = clean(b.title, 80) || 'General message';
  const img = /^https:\/\/images\.unsplash\.com\/[\w\-./?=&%]+$/.test(String(b.img || '')) ? String(b.img).slice(0, 300) : '';
  const fp = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(title.toLowerCase() + '|' + phone)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const seen = await db.prepare(`SELECT t FROM inq_seen WHERE k=? AND t>?`).bind(fp, now() - 14 * 864e5).first();
  if (seen) return json({ ok: true, again: true });                    // already have it: don't flood the Hub
  const id = rid('IQ');
  await db.batch([
    db.prepare(`INSERT INTO inquiries (id,created,data) VALUES (?,?,?)`).bind(id, now(), JSON.stringify({ kind, job: clean(b.job, 60), title, cat: clean(b.cat, 60), loc: clean(b.loc, 60), img, name, phone, member: b.member === true, lang: ['en', 'rw', 'fr'].includes(b.lang) ? b.lang : 'en' })),
    db.prepare(`INSERT OR REPLACE INTO inq_seen (k,t) VALUES (?,?)`).bind(fp, now()),
    db.prepare(`DELETE FROM inq_seen WHERE t<?`).bind(now() - 14 * 864e5),
    db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now())
  ]);
  return json({ ok: true, id });
}
async function apply(req, db) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local', hour = Math.floor(now() / 36e5), k = `${ip}:${hour}`;
  const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= 6) return bad('Too many applications from this connection. Please try again in an hour.', 429);
  let form; try { form = await req.formData(); } catch (e) { return bad('The form didn’t arrive. Please try again.'); }
  if (clean(form.get('website'))) return json({ ok: true, ref: 'U-OK' }); // a bot filled the hidden field
  const postId = clean(form.get('post'), 40);
  const post = await db.prepare(`SELECT id,title,kind,positions FROM posts WHERE id=? AND removed=0 AND expires>?`).bind(postId, now()).first();
  if (!post) return bad('This urgent job has just closed. Look at the other jobs on the site.', 410);
  const f = n => clean(form.get(n), n === 'about' ? 600 : 120);
  const data = {
    name: f('name'), phone: f('phone'), whatsapp: f('whatsapp'), idno: f('idno'), born: f('born'), lives: f('lives'),
    experience: f('experience'), lastJob: f('lastJob'), education: f('education'), languages: f('languages'), start: f('start'), about: f('about'),
    consent: form.get('consent') === 'yes', position: clean(form.get('position'), 60),
    member: form.get('member') === 'yes', memberNo: form.get('member') === 'yes' ? clean(form.get('memberNo'), 30) : ''
  };
  if (!data.position && post.kind === 'card') data.position = post.title;
  data.job = post.title;                                            // kept so the Hub still knows the post after it is deleted
  if (!data.position || data.position.length < 2) return bad('Please choose the position you are applying for.');
  const need = { name: 'your full name', phone: 'your phone number', lives: 'where you live', experience: 'your experience', start: 'when you can start' };
  for (const [kk, label] of Object.entries(need)) if (!data[kk] || data[kk].length < 2) return bad(`Please add ${label}.`);
  if (!/^[+0-9 ()-]{9,16}$/.test(data.phone)) return bad('Check your phone number (for example 0788 123 456).');
  if (!data.consent) return bad('Please agree that we can use your details for this job.');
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
  const id = rid('UA');
  await db.batch([
    ...fp.map(k => db.prepare(`INSERT OR IGNORE INTO applied (k,post_id,t) VALUES (?,?,?)`).bind(k, post.id, now())),
    db.prepare(`INSERT INTO apps (id,post_id,created,data) VALUES (?,?,?,?)`).bind(id, post.id, now(), JSON.stringify(data)),
    ...photos.map((p, n) => db.prepare(`INSERT INTO photos (app_id,n,mime,data) VALUES (?,?,?,?)`).bind(id, n, p.mime, p.data)),
    db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()),
    db.prepare(`DELETE FROM hits WHERE t<?`).bind(now() - 864e5)
  ]);
  return json({ ok: true, ref: id.replace('UA-', 'U-').slice(0, 8) });
}
