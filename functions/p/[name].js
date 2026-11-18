// /p/:name — the link people share for one kind of work (a position, like "Accounts assistant").
// Pasted into WhatsApp, Facebook, X, LinkedIn… it shows the position's name and what the work is.
// Opened in a browser it goes straight to that position on the site (/jobs/?pos=NAME), where its page opens.
import GUIDE from '../../public/jobguide.js';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function onRequestGet({ request, params }) {
  const url = new URL(request.url), origin = url.origin;
  let name = ''; try { name = decodeURIComponent(String(params.name || '')).replace(/-/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) } catch (e) {}
  if (!name || /[<>]/.test(name)) return Response.redirect(origin + '/jobs/', 302);
  const go = '/jobs/?pos=' + encodeURIComponent(name);
  let desc = 'See what the work is, what employers ask for, and apply in a few minutes on Elite Jobs Rwanda.';
  try { const g = GUIDE.build(name); if (g && g.overview) desc = g.overview.slice(0, 220) + (g.overview.length > 220 ? '…' : '') } catch (e) {}
  const title = name + ' job — Elite Jobs Rwanda', link = origin + '/p/' + encodeURIComponent(name.replace(/ /g, '-'));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(link)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Elite Jobs Rwanda"><meta property="og:title" content="${esc(name)} — apply on Elite Jobs Rwanda">
<meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(link)}"><meta property="og:image" content="${esc(origin + '/img/og.png')}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#5B489D"><meta http-equiv="refresh" content="0;url=${esc(go)}">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:500 17px/1.5 system-ui,sans-serif;background:#F4F2FA;color:#1A1530}a{color:#5B489D;font-weight:700}</style>
</head><body><p>Opening ${esc(name)}… <a href="${esc(go)}">Open it</a></p><script>location.replace(${JSON.stringify(go)})</script></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
