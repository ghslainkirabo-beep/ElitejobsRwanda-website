// /sitemap-urgent.xml — the urgent jobs open right now, so Google finds each one's page (/urgent/:id/).
export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  let rows = [];
  try { rows = (await env.DB.prepare('SELECT id,created FROM posts WHERE removed=0 AND expires>? ORDER BY created DESC LIMIT 200').bind(Date.now()).all()).results || [] } catch (e) {}
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map(r => `  <url><loc>${origin}/urgent/${encodeURIComponent(r.id)}/</loc><lastmod>${new Date(r.created || Date.now()).toISOString()}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
