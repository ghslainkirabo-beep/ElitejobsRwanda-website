// Home page only: when urgent jobs are live, show their section from the very first paint
// (it was hidden until the browser fetched them, which pushed the page down — a layout shift).
export async function onRequest(ctx) {
  const res = await ctx.next();
  try {
    const url = new URL(ctx.request.url);
    if (ctx.request.method !== 'GET' || (url.pathname !== '/' && url.pathname !== '/index.html')) return res;
    if (!(res.headers.get('content-type') || '').includes('text/html') || !ctx.env.DB) return res;
    const row = await ctx.env.DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE removed=0 AND expires>?').bind(Date.now()).first();
    if (!row || !row.n) return res;
    return new HTMLRewriter()
      .on('html', { element(e) { e.setAttribute('data-urg', '1') } })
      .on('section[data-urgent]', { element(e) { e.removeAttribute('hidden') } })
      .transform(res);
  } catch (e) { return res }
}
