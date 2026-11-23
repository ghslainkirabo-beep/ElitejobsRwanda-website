// Home page only (and its Kinyarwanda and French copies): when urgent jobs are live, show their section from the very first paint
// (it was hidden until the browser fetched them, which pushed the page down — a layout shift).
// Signed in = you live in My Elite. Public pages that have a place there send you to it; the rest stay readable.
// ejin=1 is only a hint; the session (ejs) is checked here before anything moves.
const LANGS = ['rw', 'fr'];
function meTarget(url) {
  let p = url.pathname, L = '';
  const m = p.match(/^\/(rw|fr)(\/.*)$/); if (m && LANGS.includes(m[1])) { L = '/' + m[1]; p = m[2]; }
  const q = url.searchParams, me = L + '/me/';
  if (p === '/' || p === '/index.html') return q.get('job') ? `${me}?urgent=${encodeURIComponent(q.get('job'))}` : me;
  if (p === '/account/') return me;
  if (p === '/jobs/') return q.get('pos') ? `${me}?tab=for-me&pos=${encodeURIComponent(q.get('pos'))}` : `${me}?tab=for-me`;
  let x = p.match(/^\/jobs\/([a-z0-9-]+)\/$/); if (x) return `${me}?job=${x[1]}`;
  x = p.match(/^\/urgent\/([A-Za-z0-9_-]+)\/?$/); if (x) return `${me}?urgent=${x[1]}`;
  if (p === '/abroad/') return q.get('job') ? `${me}?urgent=${encodeURIComponent(q.get('job'))}` : `${me}?tab=for-me&where=abroad`;
  if (p === '/saved/') return `${me}?tab=for-me&saved=1`;
  if (p === '/status/') return `${me}?tab=journey`;
  return null;
}
async function sessionOk(db, cookie) {
  const m = cookie.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/); if (!m || !db) return false;
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1])))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { return !!(await db.prepare('SELECT uid FROM sessions WHERE k=? AND exp>?').bind(h, Date.now()).first()) } catch (e) { return false }
}
export async function onRequest(ctx) {
  const req = ctx.request, cookie = req.headers.get('Cookie') || '';
  const meM = req.method === 'GET' && new URL(req.url).pathname.match(/^(\/(?:rw|fr))?\/me\/(?:index\.html)?$/);
  if (meM && !(await sessionOk(ctx.env.DB, cookie))) { const r = new Response(null, { status: 302, headers: { Location: (meM[1] || '') + '/account/', 'Cache-Control': 'no-store' } }); r.headers.append('Set-Cookie', 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0'); return r }
  if (req.method === 'GET' && /(?:^|;\s*)ejin=1/.test(cookie) && !req.headers.get('X-EJ-Sheet')) {
    const url = new URL(req.url), to = meTarget(url);
    if (to) {
      if (await sessionOk(ctx.env.DB, cookie)) return new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store' } });
      const res = await ctx.next(), out = new Response(res.body, res);
      out.headers.append('Set-Cookie', 'ejin=; Path=/; Secure; SameSite=Lax; Max-Age=0'); return out;
    }
  }
  return home(ctx);
}
async function home(ctx) {
  const res = await ctx.next();
  try {
    const url = new URL(ctx.request.url);
    if (ctx.request.method !== 'GET' || !['/', '/index.html', '/rw/', '/fr/'].includes(url.pathname)) return res;
    if (!(res.headers.get('content-type') || '').includes('text/html') || !ctx.env.DB) return res;
    const row = await ctx.env.DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE removed=0 AND expires>?').bind(Date.now()).first();
    if (!row || !row.n) return res;
    // the newest urgent picture is the biggest thing on screen: let the browser start fetching it at once
    const top = await ctx.env.DB.prepare('SELECT id FROM posts WHERE removed=0 AND expires>? AND img IS NOT NULL ORDER BY created DESC LIMIT 1').bind(Date.now()).first();
    return new HTMLRewriter()
      .on('html', { element(e) { e.setAttribute('data-urg', '1') } })
      .on('head', { element(e) { if (top && top.id) e.append(`<link rel="preload" as="image" href="/api/urgent/img/${encodeURIComponent(top.id)}" fetchpriority="high" media="(min-width: 900px)">`, { html: true }) } })
      .on('section[data-urgent]', { element(e) { e.removeAttribute('hidden') } })
      .transform(res);
  } catch (e) { return res }
}
