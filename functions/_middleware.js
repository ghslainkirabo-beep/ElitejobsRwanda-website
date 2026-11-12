// Home page only (and its Kinyarwanda and French copies): when urgent jobs are live, show their section from the very first paint
// (it was hidden until the browser fetched them, which pushed the page down — a layout shift).
export async function onRequest(ctx) {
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
