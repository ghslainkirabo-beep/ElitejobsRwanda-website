// Elite Jobs Rwanda — website back-end (Cloudflare Pages Functions + D1 database).
//
// Public (the website):
//   GET  /api/urgent              urgent jobs that are live now
//   GET  /api/urgent/img/:id      a flyer image
//   POST /api/urgent/apply        a 3-chapter application with 3 photos
// Hub only (needs the secret HUB_TOKEN, set in Cloudflare):
//   GET  /api/hub/posts           all posts, live and ended
//   POST /api/hub/posts           publish an urgent job (flyer + lifetime)
//   POST /api/hub/posts/:id/remove
//   GET  /api/hub/apps            applications the Hub hasn't collected yet
//   GET  /api/hub/apps/:id/photo/:n
//   POST /api/hub/apps/:id/ack    the Hub has them: delete them here (photos included)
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
    db.prepare(`CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER, t INTEGER)`)
  ]);
  ready = true;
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
        const r = await db.prepare(`SELECT id,title,role,text,place,expires,w,h FROM posts WHERE removed=0 AND expires>? ORDER BY created DESC LIMIT 20`).bind(now()).all();
        return json({ posts: r.results.map(p => ({ ...p, img: `/api/urgent/img/${p.id}` })) }, 200, { 'Cache-Control': 'public, max-age=20' });
      }
      if (parts[1] === 'img' && parts[2] && m === 'GET') {
        const p = await db.prepare(`SELECT mime,img FROM posts WHERE id=?`).bind(parts[2]).first();
        if (!p || !p.img) return bad('Not found', 404);
        return new Response(new Uint8Array(p.img), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'public, max-age=86400, immutable' } });
      }
      if (parts[1] === 'apply' && m === 'POST') return apply(req, db);
    }
    // ---------------- Hub only ----------------
    if (parts[0] === 'hub') {
      const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!env.HUB_TOKEN || !sameSecret(tok, env.HUB_TOKEN)) return bad('Not allowed', 401);
      if (parts[1] === 'posts' && parts.length === 2 && m === 'GET') {
        const r = await db.prepare(`SELECT id,title,role,text,place,created,expires,removed,by FROM posts ORDER BY created DESC LIMIT 200`).all();
        const counts = await db.prepare(`SELECT post_id, COUNT(*) n FROM apps GROUP BY post_id`).all();
        return json({ posts: r.results, waiting: Object.fromEntries(counts.results.map(c => [c.post_id, c.n])) });
      }
      if (parts[1] === 'posts' && parts.length === 2 && m === 'POST') {
        const b = await req.json();
        const title = clean(b.title, 80), img = b.image || {};
        if (title.length < 2) return bad('Give the job a title.');
        if (!IMG.test(img.mime || '') || !img.b64) return bad('Add the flyer photo (JPG, PNG or WebP).');
        const bytes = b64(img.b64); if (bytes.length > 2.5e6) return bad('The flyer is too large (2.5 MB at most).');
        const expires = Math.min(Number(b.expires) || 0, now() + 90 * 864e5);
        if (expires <= now()) return bad('Choose when this post ends.');
        const id = clean(b.id, 40) || rid('UJ');
        await db.prepare(`INSERT OR REPLACE INTO posts (id,title,role,text,place,created,expires,removed,mime,img,w,h,by) VALUES (?,?,?,?,?,?,?,0,?,?,?,?,?)`)
          .bind(id, title, clean(b.role, 60), clean(b.text, 600), clean(b.place, 80), now(), expires, img.mime, bytes, Number(img.w) || null, Number(img.h) || null, clean(b.by, 60)).run();
        return json({ ok: true, id });
      }
      if (parts[1] === 'posts' && parts[3] === 'remove' && m === 'POST') {
        await db.prepare(`UPDATE posts SET removed=1 WHERE id=?`).bind(parts[2]).run();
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
async function apply(req, db) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local', hour = Math.floor(now() / 36e5), k = `${ip}:${hour}`;
  const h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= 6) return bad('Too many applications from this connection. Please try again in an hour.', 429);
  let form; try { form = await req.formData(); } catch (e) { return bad('The form didn’t arrive. Please try again.'); }
  if (clean(form.get('website'))) return json({ ok: true, ref: 'U-OK' }); // a bot filled the hidden field
  const postId = clean(form.get('post'), 40);
  const post = await db.prepare(`SELECT id,title FROM posts WHERE id=? AND removed=0 AND expires>?`).bind(postId, now()).first();
  if (!post) return bad('This urgent job has just closed. Look at the other jobs on the site.', 410);
  const f = n => clean(form.get(n), n === 'about' ? 600 : 120);
  const data = {
    name: f('name'), phone: f('phone'), whatsapp: f('whatsapp'), idno: f('idno'), born: f('born'), lives: f('lives'),
    experience: f('experience'), lastJob: f('lastJob'), education: f('education'), languages: f('languages'), start: f('start'), about: f('about'),
    consent: form.get('consent') === 'yes'
  };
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
  const id = rid('UA');
  await db.batch([
    db.prepare(`INSERT INTO apps (id,post_id,created,data) VALUES (?,?,?,?)`).bind(id, post.id, now(), JSON.stringify(data)),
    ...photos.map((p, n) => db.prepare(`INSERT INTO photos (app_id,n,mime,data) VALUES (?,?,?,?)`).bind(id, n, p.mime, p.data)),
    db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()),
    db.prepare(`DELETE FROM hits WHERE t<?`).bind(now() - 864e5)
  ]);
  return json({ ok: true, ref: id.replace('UA-', 'U-').slice(0, 8) });
}
