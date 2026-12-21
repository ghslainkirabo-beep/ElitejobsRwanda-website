// Elite Jobs Rwanda - Phase 2: Employer & Partner API module
// Contains all employer and partner account logic and helper functions

// ================= helpers =================
const clean = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
const bad = (msg, s = 400) => json({ error: msg }, s);
const now = () => Date.now();
const nine = ph => { const d = String(ph || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; };
const rid = p => p + '-' + crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();

const enc = new TextEncoder();
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
async function pbk(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, k, 256))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
function sameSecret(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const cookie = (v, age) => `ejs=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
async function startSession(db, uid, extra = {}, keep = true) {
  const t = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([db.prepare(`INSERT INTO sessions (k,uid,exp) VALUES (?,?,?)`).bind(await sha(t), uid, now() + (keep === false ? 12 * 36e5 : 60 * 864e5)), db.prepare(`DELETE FROM sessions WHERE exp<?`).bind(now())]);
  const res = json({ ok: true, ...extra }, 200, { 'Set-Cookie': keep ? cookie(t, 60 * 86400) : cookie(t, 0) });
  res.headers.append('Set-Cookie', keep ? `ejin=1; Path=/; Secure; SameSite=Lax; Max-Age=${60 * 86400}` : 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0');
  return res;
}
const signedOut = res => { res.headers.append('Set-Cookie', 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0'); return res; };

async function limit(db, key, max) {
  const k = `ac:${key}:${Math.floor(now() / 36e5)}`, h = await db.prepare(`SELECT n FROM hits WHERE k=?`).bind(k).first();
  if (h && h.n >= max) return false;
  await db.prepare(`INSERT INTO hits (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1`).bind(k, now()).run(); return true;
}

// HMAC verification for Hub API
async function verifyHubSignature(req, env) {
  const signature = req.headers.get('X-Hub-Signature') || '';
  const timestamp = req.headers.get('X-Hub-Timestamp') || '';
  const bodyText = await req.text();
  
  if (!signature || !timestamp) return { ok: false, error: 'Missing signature or timestamp', status: 401 };
  
  // Check timestamp freshness (60 seconds)
  const ts = Number(timestamp);
  if (Math.abs(now() - ts) > 60000) return { ok: false, error: 'Timestamp too old', status: 403 };
  
  // Verify HMAC
  const secret = env && env.HUB_SIGNING_SECRET;
  if (!secret) return { ok: false, error: 'Hub signing secret not configured', status: 500 };
  
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const sigBytes = new Uint8Array(signature.match(/.{2}/g).map(b => parseInt(b, 16)));
  const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(timestamp + '.' + bodyText));
  
  if (!valid) return { ok: false, error: 'Invalid signature', status: 401 };
  
  // Check nonce replay protection
  const body = JSON.parse(bodyText || '{}');
  const nonce = body.nonce;
  if (!nonce || typeof nonce !== 'string' || nonce.length < 8 || nonce.length > 64) {
    return { ok: false, error: 'Invalid nonce', status: 400 };
  }
  
  return { ok: true, body, timestamp: ts };
}

// ========== EMPLOYER API ==========
export async function employerAccount(req, db, parts, env, hToken) {
  const m = req.method, act = parts[2] || '', ip = req.headers.get('CF-Connecting-IP') || 'local';
  const body = m === 'POST' && act !== 'cv' ? await req.json().catch(() => ({})) : {};

  // HUB_TOKEN protected: GET /hub/orgs - list employers
  if (act === 'orgs' && m === 'GET' && parts[1] === 'hub') {
    if (!hToken || !sameSecret(hToken, env && env.HUB_TOKEN)) return bad('Hub access denied.', 403);
    const status = clean(parts[3] || '', 20);
    let q = `SELECT id,email,name,company as org,contact,phone,status,created,approved,approved_by FROM employer_accounts`;
    const params = [];
    if (status) { q += ' WHERE status = ?'; params.push(status); }
    q += ' ORDER BY created DESC';
    const rows = await db.prepare(q).bind(...params).all(); return json({ orgs: rows.results });
  }

  // HUB_TOKEN protected: POST /hub/orgs/decision
  if (act === 'decision' && m === 'POST' && parts[1] === 'hub') {
    if (!hToken || !sameSecret(hToken, env && env.HUB_TOKEN)) return bad('Hub access denied.', 403);
    const { nonce, action, note, entity_id, entity_type } = body;
    if (!nonce || typeof nonce !== 'string' || nonce.length < 8 || nonce.length > 64) return bad('Invalid nonce.');
    if (!['approve', 'reject', 'suspend'].includes(action)) return bad('Invalid action.');
    const entityId = clean(entity_id || '', 40);
    if (!entityId) return bad('Missing entity_id.');
    const entityType = entity_type === 'partner' ? 'partner_account' : 'employer_account';
    const staffId = clean(env && env.STAFF_ID ? env.STAFF_ID : '', 40);
    if (!staffId) return bad('Staff ID not configured.', 500);
    // timestamp freshness check (must be within 60 seconds)
    const ts = Number(body.timestamp || 0);
    if (Math.abs(now() - ts) > 60000) return bad('Timestamp too old.', 403);
    try {
      await db.batch([
        db.prepare(`INSERT INTO audit_decisions (id,entity_type,entity_id,nonce,action,by,note,created) VALUES (?,?,?,?,?,?,?,?)`).bind(rid('AD'), entityType, entityId, nonce, action, staffId, clean(note, 200), now()),
        db.prepare(`UPDATE ${entityType}s SET status=?, approved=?, approved_by=? WHERE id=?`).bind(
          action === 'approve' ? 'approved' : action === 'suspend' ? 'suspended' : 'rejected',
          action === 'approve' ? 1 : 0, staffId, entityId).run()
      ]);
      return json({ ok: true });
    } catch (e) {
      if (e.message && e.message.includes('UNIQUE constraint failed')) return bad('Decision already recorded for this entity.', 409);
      throw e;
    }
  }

  // Employer signup
  if (act === 'signup' && m === 'POST') {
    if (!await limit(db, 'employersu:' + ip, 10)) return bad('Too many tries from this connection. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase(); if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return bad('Check your email address.');
    const name = clean(body.name, 60), company = clean(body.company, 100), contact = clean(body.contact, 60);
    const phone = nine(body.phone); if (!phone || !/^7[2389]\d{7}$/.test(phone)) return bad('Write a Rwandan phone number, like 0788 123 456.');
    const pass = String(body.password || ''); if (pass.length < 8) return bad('Choose a password of at least 8 characters.');
    const ex = await db.prepare(`SELECT id,ok FROM employer_accounts WHERE email=? OR phone=?`).bind(email, phone).first();
    if (ex && ex.ok) return bad('This email or phone already has an account. Sign in.', 409);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16))), id = ex ? ex.id : rid('EMP');
    await db.prepare(`INSERT OR REPLACE INTO employer_accounts (id,email,name,company,contact,phone,pass,salt,status,created,approved) VALUES (?,?,?,?,?,?,?,?,?,0,?)`).bind(id, email, name, company, contact, phone, await pbk(pass, salt), salt, 'pending', now(), 0).run();
    return json({ ok: true, verify: false, status: 'pending' });
  }

  // Employer login
  if (act === 'login' && m === 'POST') {
    if (!await limit(db, 'empll:' + ip, 30)) return bad('Too many tries. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase();
    const u = await db.prepare(`SELECT id,pass,salt,status,ok FROM employer_accounts WHERE email=?`).bind(email).first();
    if (!u || !u.salt || u.pass !== await pbk(String(body.password || ''), u.salt)) return bad('The email or password is not right.', 401);
    if (u.status !== 'approved') return bad('This account is ' + u.status + '. Contact support.', 403);
    return startSession(db, u.id, { role: 'employer' }, body.remember !== false);
  }

  // Employer logout
  if (act === 'logout' && m === 'POST') {
    const c = req.headers.get('Cookie') || '';
    const match = c.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/);
    if (match) {
      await db.prepare(`DELETE FROM sessions WHERE k=?`).bind(await sha(match[1])).run();
    }
    const res = json({ ok: true });
    res.headers.append('Set-Cookie', 'ejs=; Path=/; Secure; SameSite=Lax; Max-Age=0');
    res.headers.append('Set-Cookie', 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0');
    return res;
  }

  // Employer password recovery - request reset
  if (act === 'forgot' && m === 'POST') {
    if (!await limit(db, 'empfg:' + ip, 10)) return bad('Too many tries. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase();
    const u = await db.prepare(`SELECT id,email FROM employer_accounts WHERE email=? AND status='approved'`).bind(email).first();
    // Always return success to avoid email enumeration
    if (u) {
      // In production, send email with reset token. For now, generate a reset code stored in smscodes table
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await db.prepare(`INSERT OR REPLACE INTO smscodes (phone,code,why,t,tries,plain) VALUES (?,?,?,?,?,?)`).bind(email, await sha(code), 'emp_reset', now(), 0, code).run();
      // TODO: Send email with code
    }
    return json({ ok: true, message: 'If this email exists, a reset code has been sent.' });
  }

  // Employer password recovery - verify code and reset
  if (act === 'reset' && m === 'POST') {
    if (!await limit(db, 'emprs:' + ip, 30)) return bad('Too many tries. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase();
    const code = clean(body.code, 6);
    const newPass = String(body.password || ''); if (newPass.length < 8) return bad('Choose a password of at least 8 characters.');
    const rec = await db.prepare(`SELECT plain FROM smscodes WHERE phone=? AND why='emp_reset'`).bind(email).first();
    if (!rec || !(await sha(code)) === rec.plain) return bad('Invalid or expired code.', 400);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await db.prepare(`UPDATE employer_accounts SET pass=?, salt=? WHERE email=?`).bind(await pbk(newPass, salt), salt, email).run();
    await db.prepare(`DELETE FROM smscodes WHERE phone=? AND why='emp_reset'`).bind(email).run();
    return json({ ok: true, message: 'Password reset successful. You can now sign in.' });
  }

  // Employer me - signed in
  const c = req.headers.get('Cookie') || '';
  const match = c.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/);
  let u = null;
  if (match) {
    const s = await db.prepare(`SELECT uid FROM sessions WHERE k=? AND exp>?`).bind(await sha(match[1]), now()).first();
    if (s) u = await db.prepare(`SELECT id,email,name,company,contact,phone,status,created,approved,approved_by FROM employer_accounts WHERE id=?`).bind(s.uid).first();
  }
  if (!u || u.status !== 'approved') return signedOut(bad(u && u.status !== 'approved' ? 'Account ' + u.status + '. Contact support.' : 'Sign in first.', 401));
  if (act === 'me' && m === 'GET') return json({ ok: true, employer: u });

  // Employer profile update
  if (act === 'profile' && m === 'POST') {
    const name = clean(body.name, 60);
    const company = clean(body.company, 100);
    const contact = clean(body.contact, 60);
    const phone = nine(body.phone); if (phone && !/^7[2389]\d{7}$/.test(phone)) return bad('Write a Rwandan phone number, like 0788 123 456.');
    await db.prepare(`UPDATE employer_accounts SET name=?, company=?, contact=?, phone=? WHERE id=?`).bind(name, company, contact, phone || u.phone, u.id).run();
    const updated = await db.prepare(`SELECT id,email,name,company,contact,phone,status,created,approved,approved_by FROM employer_accounts WHERE id=?`).bind(u.id).first();
    return json({ ok: true, employer: updated });
  }

  // Vacancy CRUD for employers
  if (act === 'posts' && m === 'GET') {
    const rows = await db.prepare(`SELECT id,title,role,text,place,created,expires,removed,kind,tpl,meta,positions,rules,country,cap,napps,employer_id FROM posts WHERE employer_id=? AND removed=0 ORDER BY created DESC`).bind(u.id).all();
    return json({ posts: rows.results });
  }

  if (act === 'posts' && m === 'POST') {
    const title = clean(body.title, 80);
    if (title.length < 2) return bad('Give the job a title.');
    const id = rid('JOB');
    const expires = Math.min(Number(body.expires) || 0, now() + 90 * 864e5);
    if (expires <= now()) return bad('Choose when this post ends.');
    await db.prepare(`INSERT INTO posts (id,title,role,text,place,created,expires,removed,mime,img,w,h,by,kind,tpl,meta,positions,rules,country,cap,napps,employer_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
      id, title, clean(body.role, 60), clean(body.text, 600), clean(body.place, 80), now(), expires, 0,
      null, null, null, null, u.name, body.kind || 'flyer', null, null, null, 'RW', 0, 0, u.id
    ).run();
    return json({ ok: true, id });
  }

  if (act === 'posts' && m === 'POST' && parts[3] === 'pause' && parts[2]) {
    await db.prepare(`UPDATE posts SET expires=0 WHERE id=? AND employer_id=?`).bind(parts[2], u.id).run();
    return json({ ok: true });
  }

  if (act === 'posts' && m === 'POST' && parts[3] === 'reopen' && parts[2]) {
    const p = await db.prepare(`SELECT * FROM posts WHERE id=? AND employer_id=?`).bind(parts[2], u.id).first();
    if (!p || p.removed) return bad('Not found.', 404);
    const expires = Math.min(Number(body.expires) || 0, now() + 90 * 864e5);
    if (expires <= now()) return bad('Choose when this post ends.');
    await db.prepare(`UPDATE posts SET expires=?, removed=0 WHERE id=?`).bind(expires, parts[2]).run();
    return json({ ok: true, expires });
  }

  if (act === 'posts' && m === 'DELETE' && parts[2]) {
    await db.prepare(`UPDATE posts SET removed=1 WHERE id=? AND employer_id=?`).bind(parts[2], u.id).run();
    return json({ ok: true });
  }

  // Employer: view applicants for their posts (isolated by employer_id)
  if (act === 'applicants' && m === 'GET') {
    const postId = clean(parts[3] || '', 40);
    if (!postId) return bad('Missing post ID.', 400);
    // Verify post belongs to this employer
    const post = await db.prepare(`SELECT id FROM posts WHERE id=? AND employer_id=?`).bind(postId, u.id).first();
    if (!post) return bad('Not found.', 404);
    const apps = await db.prepare(`SELECT a.id, a.post_id, a.created, a.data FROM apps a WHERE a.post_id=? ORDER BY a.created DESC`).bind(postId).all();
    return json({ applicants: apps.results });
  }

  // Employer: view specific applicant CV
  if (act === 'cv' && m === 'GET' && parts[3]) {
    const appId = clean(parts[3], 40);
    const app = await db.prepare(`SELECT a.id, a.post_id, a.created, a.data FROM apps a JOIN posts p ON a.post_id=p.id WHERE a.id=? AND p.employer_id=?`).bind(appId, u.id).first();
    if (!app) return bad('Not found.', 404);
    // Get photos
    const photos = await db.prepare(`SELECT n, mime, data FROM photos WHERE app_id=? ORDER BY n`).bind(appId).all();
    return json({ ok: true, application: app, photos: photos.results });
  }

  // Employer: update application status
  if (act === 'status' && m === 'POST' && parts[3]) {
    const appId = clean(parts[3], 40);
    const { status, note } = body;
    const validStatuses = ['pending', 'review', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'];
    if (!validStatuses.includes(status)) return bad('Invalid status.', 400);
    const app = await db.prepare(`SELECT a.id FROM apps a JOIN posts p ON a.post_id=p.id WHERE a.id=? AND p.employer_id=?`).bind(appId, u.id).first();
    if (!app) return bad('Not found.', 404);
    await db.prepare(`INSERT INTO appact (id,uid,ref,act,text,t) VALUES (?,?,?,?,?,?)`).bind(rid('AA'), u.id, appId, status, clean(note || '', 200), now()).run();
    return json({ ok: true });
  }

  return bad('Not found.', 404);
}

// ========== PARTNER API ==========
export async function partnerAccount(req, db, parts, env, hToken) {
  const m = req.method, act = parts[3] || '', ip = req.headers.get('CF-Connecting-IP') || 'local';
  const body = m === 'POST' ? await req.json().catch(() => ({})) : {};

  // HUB_TOKEN protected: GET /hub/orgs - list partners
  if (act === 'orgs' && m === 'GET' && parts[1] === 'hub') {
    if (!hToken || !sameSecret(hToken, env && env.HUB_TOKEN)) return bad('Hub access denied.', 403);
    const status = clean(parts[3] || '', 20);
    let q = `SELECT id,email,name,org,contact,phone,status,created,approved,approved_by FROM partner_accounts`;
    const params = [];
    if (status) { q += ' WHERE status = ?'; params.push(status); }
    q += ' ORDER BY created DESC';
    const rows = await db.prepare(q).bind(...params).all(); return json({ orgs: rows.results });
  }

  // Partner signup
  if (act === 'signup' && m === 'POST') {
    if (!await limit(db, 'partnersu:' + ip, 10)) return bad('Too many tries from this connection. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase(); if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return bad('Check your email address.');
    const name = clean(body.name, 60), org = clean(body.org, 100), contact = clean(body.contact, 60);
    const phone = nine(body.phone); if (!phone || !/^7[2389]\d{7}$/.test(phone)) return bad('Write a Rwandan phone number, like 0788 123 456.');
    const pass = String(body.password || ''); if (pass.length < 8) return bad('Choose a password of at least 8 characters.');
    const ex = await db.prepare(`SELECT id,ok FROM partner_accounts WHERE email=? OR phone=?`).bind(email, phone).first();
    if (ex && ex.ok) return bad('This email or phone already has an account. Sign in.', 409);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16))), id = ex ? ex.id : rid('PART');
    await db.prepare(`INSERT OR REPLACE INTO partner_accounts (id,email,name,org,contact,phone,pass,salt,status,created,approved) VALUES (?,?,?,?,?,?,?,?,?,0,?)`).bind(id, email, name, org, contact, phone, await pbk(pass, salt), salt, 'pending', now(), 0).run();
    return json({ ok: true, verify: false, status: 'pending' });
  }

  // Partner login
  if (act === 'login' && m === 'POST') {
    if (!await limit(db, 'partl:' + ip, 30)) return bad('Too many tries. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase();
    const u = await db.prepare(`SELECT id,pass,salt,status,ok FROM partner_accounts WHERE email=?`).bind(email).first();
    if (!u || !u.salt || u.pass !== await pbk(String(body.password || ''), u.salt)) return bad('The email or password is not right.', 401);
    if (u.status !== 'approved') return bad('This account is ' + u.status + '. Contact support.', 403);
    return startSession(db, u.id, { role: 'partner' }, body.remember !== false);
  }

  // Partner logout
  if (act === 'logout' && m === 'POST') {
    const c = req.headers.get('Cookie') || '';
    const match = c.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/);
    if (match) {
      await db.prepare(`DELETE FROM sessions WHERE k=?`).bind(await sha(match[1])).run();
    }
    const res = json({ ok: true });
    res.headers.append('Set-Cookie', 'ejs=; Path=/; Secure; SameSite=Lax; Max-Age=0');
    res.headers.append('Set-Cookie', 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0');
    return res;
  }

  // Partner password recovery - request reset
  if (act === 'forgot' && m === 'POST') {
    if (!await limit(db, 'partfg:' + ip, 10)) return bad('Too many tries. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase();
    const u = await db.prepare(`SELECT id,email FROM partner_accounts WHERE email=? AND status='approved'`).bind(email).first();
    if (u) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await db.prepare(`INSERT OR REPLACE INTO smscodes (phone,code,why,t,tries,plain) VALUES (?,?,?,?,?,?)`).bind(email, await sha(code), 'part_reset', now(), 0, code).run();
    }
    return json({ ok: true, message: 'If this email exists, a reset code has been sent.' });
  }

  // Partner password recovery - verify code and reset
  if (act === 'reset' && m === 'POST') {
    if (!await limit(db, 'partrs:' + ip, 30)) return bad('Too many tries. Try again in an hour.', 429);
    const email = clean(body.email, 120).toLowerCase();
    const code = clean(body.code, 6);
    const newPass = String(body.password || ''); if (newPass.length < 8) return bad('Choose a password of at least 8 characters.');
    const rec = await db.prepare(`SELECT plain FROM smscodes WHERE phone=? AND why='part_reset'`).bind(email).first();
    if (!rec || !(await sha(code)) === rec.plain) return bad('Invalid or expired code.', 400);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await db.prepare(`UPDATE partner_accounts SET pass=?, salt=? WHERE email=?`).bind(await pbk(newPass, salt), salt, email).run();
    await db.prepare(`DELETE FROM smscodes WHERE phone=? AND why='part_reset'`).bind(email).run();
    return json({ ok: true, message: 'Password reset successful. You can now sign in.' });
  }

  // Partner me - signed in
  const c = req.headers.get('Cookie') || '';
  const match = c.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/);
  let pu = null;
  if (match) {
    const s = await db.prepare(`SELECT uid FROM sessions WHERE k=? AND exp>?`).bind(await sha(match[1]), now()).first();
    if (s) pu = await db.prepare(`SELECT id,email,name,org,contact,phone,status,created,approved,approved_by FROM partner_accounts WHERE id=?`).bind(s.uid).first();
  }
  if (!pu || pu.status !== 'approved') return signedOut(bad(pu && pu.status !== 'approved' ? 'Account ' + pu.status + '. Contact support.' : 'Sign in first.', 401));
  if (act === 'me' && m === 'GET') return json({ ok: true, partner: pu });

  // Partner profile update
  if (act === 'profile' && m === 'POST') {
    const name = clean(body.name, 60);
    const org = clean(body.org, 100);
    const contact = clean(body.contact, 60);
    const phone = nine(body.phone); if (phone && !/^7[2389]\d{7}$/.test(phone)) return bad('Write a Rwandan phone number, like 0788 123 456.');
    await db.prepare(`UPDATE partner_accounts SET name=?, org=?, contact=?, phone=? WHERE id=?`).bind(name, org, contact, phone || pu.phone, pu.id).run();
    const updated = await db.prepare(`SELECT id,email,name,org,contact,phone,status,created,approved,approved_by FROM partner_accounts WHERE id=?`).bind(pu.id).first();
    return json({ ok: true, partner: updated });
  }

  return bad('Not found.', 404);
}

// ========== HUB API (HMAC verified) ==========
export async function hubApi(req, db, parts, env) {
  const m = req.method, act = parts[1] || ''; // parts[0] = 'hub', parts[1] = 'orgs' or 'orgs/decision'
  
  // Verify HMAC signature
  const verify = await verifyHubSignature(req, env);
  if (!verify.ok) return bad(verify.error, verify.status);
  
  const body = verify.body;
  const staffId = clean(env && env.STAFF_ID ? env.STAFF_ID : '', 40);
  const staffName = clean(env && env.STAFF_NAME ? env.STAFF_NAME : '', 60);
  const staffRole = clean(env && env.STAFF_ROLE ? env.STAFF_ROLE : '', 40);
  
  if (!staffId) return bad('Staff ID not configured.', 500);

  // GET /api/hub/orgs - list all organizations (employers + partners)
  if (act === 'orgs' && m === 'GET') {
    const status = clean(parts[2] || '', 20);
    let q = `SELECT 'employer' as type, id,email,name,company as org,contact,phone,status,created,approved,approved_by FROM employer_accounts`;
    const params = [];
    if (status) { q += ' WHERE status = ?'; params.push(status); }
    q += ' UNION ALL SELECT \'partner\' as type, id,email,name,org,contact,phone,status,created,approved,approved_by FROM partner_accounts';
    if (status) params.push(status);
    q += ' ORDER BY created DESC';
    const rows = await db.prepare(q).bind(...params).all(); return json({ orgs: rows.results });
  }

  // POST /api/hub/orgs/decision - approve/reject/suspend orgs
  if (act === 'orgs' && parts[2] === 'decision' && m === 'POST') {
    const { nonce, action, note, entity_id, entity_type } = body;
    if (!nonce || typeof nonce !== 'string' || nonce.length < 8 || nonce.length > 64) return bad('Invalid nonce.');
    if (!['approve', 'reject', 'suspend'].includes(action)) return bad('Invalid action.');
    const entityId = clean(entity_id || '', 40);
    if (!entityId) return bad('Missing entity_id.');
    const entityType = entity_type === 'partner' ? 'partner_account' : 'employer_account';

    // Nonce replay protection
    const existing = await db.prepare(`SELECT id FROM audit_decisions WHERE entity_type=? AND entity_id=? AND nonce=?`).bind(entityType + 's', entityId, nonce).first();
    if (existing) return bad('Decision already recorded for this entity.', 409);

    try {
      await db.batch([
        db.prepare(`INSERT INTO audit_decisions (id,entity_type,entity_id,nonce,action,by,note,created) VALUES (?,?,?,?,?,?,?,?)`).bind(rid('AD'), entityType + 's', entityId, nonce, action, staffId, clean(note, 200), now()),
        db.prepare(`UPDATE ${entityType}s SET status=?, approved=?, approved_by=? WHERE id=?`).bind(
          action === 'approve' ? 'approved' : action === 'suspend' ? 'suspended' : 'rejected',
          action === 'approve' ? 1 : 0, staffId, entityId).run()
      ]);
      return json({ ok: true });
    } catch (e) {
      if (e.message && e.message.includes('UNIQUE constraint failed')) return bad('Decision already recorded for this entity.', 409);
      throw e;
    }
  }

  // POST /api/hub/posts/:id/urgent - move a post to urgent
  if (act === 'posts' && parts[2] === 'urgent' && m === 'POST') {
    const postId = clean(parts[3] || '', 40);
    if (!postId) return bad('Missing post ID.', 400);
    const { nonce } = body;
    if (!nonce || typeof nonce !== 'string' || nonce.length < 8 || nonce.length > 64) return bad('Invalid nonce.');
    // Nonce replay protection
    const existing = await db.prepare(`SELECT id FROM audit_decisions WHERE entity_type='posts' AND entity_id=? AND nonce=?`).bind(postId, nonce).first();
    if (existing) return bad('Action already recorded for this post.', 409);
    // Verify post exists
    const p = await db.prepare(`SELECT id, meta FROM posts WHERE id=? AND removed=0`).bind(postId).first();
    if (!p) return bad('Post not found.', 404);
    // Update meta.type to urgent
    let mm = {};
    try { mm = JSON.parse(p.meta || '{}') } catch (e) {}
    mm.type = 'urgent';
    const meta = JSON.stringify(mm);
    await db.prepare(`UPDATE posts SET meta=? WHERE id=?`).bind(meta, postId).run();
    await db.prepare(`INSERT INTO audit_decisions (id,entity_type,entity_id,nonce,action,by,note,created) VALUES (?,?,?,?,?,?,?,?)`).bind(
      rid('AD'), 'posts', postId, nonce, 'urgent', staffId, 'Promoted to urgent', now()
    ).run();
    return json({ ok: true, id: postId });
  }

  return bad('Not found.', 404);
}