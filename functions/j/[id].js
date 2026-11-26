import CTRY from '../../public/countries.js';
// /j/:id — the link people share for one urgent job.
// Pasted into WhatsApp, Facebook, X, LinkedIn, Telegram… it shows the job's picture, title, place and pay.
// Opened in a browser it goes straight to the job on the site (/?job=ID#urgent), where the advertising phone shows only that job.

// the same stock photos the job cards use (from the shared liquid module) — the first matching one becomes the preview
const MEDIA = /^\/api\/media\/[A-Za-z0-9_-]{6,40}$/;
const JOBW = ['waitress', 'waiter', 'bartender', 'barman', 'cashier', 'accountant', 'receptionist', 'supervisor', 'manager', 'driver', 'salesperson', 'sales', 'counter', 'nurse', 'chef', 'cook', 'cleaner', 'teacher', 'mason', 'electrician', 'plumber', 'mechanic', 'tailor', 'hairdresser', 'barber', 'farmer', 'housekeeper', 'nanny', 'guard', 'welder', 'carpenter', 'pharmacist', 'doctor', 'baker', 'storekeeper', 'dishwasher', 'gardener', 'secretary'];
// the post's own photo, else the default Pixabay photo the Hub filled for that kind of job (all stored on our own site)
async function fieldPics(env) { try { const r = await env.DB.prepare(`SELECT v FROM kv WHERE k='fieldpics'`).first(); return r ? JSON.parse(r.v) : {}; } catch (e) { return {}; } }
function pickPhoto(FP, p, m) {
  const own = (Array.isArray(m.photos) ? m.photos : []).find(u => MEDIA.test(u)); if (own) return own;
  const t = String(p.title || '').toLowerCase(), w = JOBW.find(x => t.includes(x));
  return ((w && FP['job:' + w]) || FP['tpl:' + (p.tpl || 'gen')] || FP['tpl:gen'] || [])[0] || '';
}
const NAMES = { hosp: 'Hospitality', clean: 'Cleaning', secur: 'Security', drive: 'Driving & logistics', tech: 'Technology', fin: 'Finance', sales: 'Sales & marketing', health: 'Health & care', build: 'Construction & trades', edu: 'Education', office: 'Office & admin', gen: 'Urgent job' };
const PER = { month: 'month', week: 'week', day: 'day', hour: 'hour', job: 'job' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('en-US');

function pay(m) {
  const a = Number(m.salMin) || 0, b = Number(m.salMax) || 0;
  if (!a && !b) return m.neg ? 'Pay negotiable' : '';
  const v = a && b && a !== b ? num(a) + ' – ' + num(b) : num(a || b);
  return (a && b ? '' : a ? 'From ' : 'Up to ') + v + ' ' + (m.cur || 'RWF') + ' / ' + (PER[m.per] || 'month');
}
function left(ms) {
  const h = Math.max(0, Math.round(ms / 3600000));
  if (h < 1) return 'less than an hour';
  if (h < 48) return h + (h === 1 ? ' hour' : ' hours');
  return Math.round(h / 24) + ' days';
}
function image(origin, p, m, FP) {
  if (p.kind !== 'card') return p.hasimg ? origin + '/api/urgent/img/' + encodeURIComponent(p.id) : origin + '/img/og.png';
  const u = pickPhoto(FP || {}, p, m), tpl = NAMES[p.tpl] ? p.tpl : 'gen';
  return u ? origin + u : origin + '/og/' + tpl + '.jpg';
}

export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url), origin = url.origin, id = String(params.id || '').slice(0, 40);
  let go = '/?job=' + encodeURIComponent(id) + '#urgent';
  let p = null;
  try {
    if (env.DB && /^[A-Za-z0-9-]+$/.test(id)) p = await env.DB.prepare('SELECT id,title,role,text,place,expires,kind,tpl,meta,country,(img IS NOT NULL) AS hasimg FROM posts WHERE id=? AND removed=0 AND expires>?').bind(id, Date.now()).first();
  } catch (e) { p = null }
  let title, desc, img;
  if (p && p.country && p.country !== 'RW') go = '/abroad/?job=' + encodeURIComponent(id);   // a job abroad opens on the Abroad page
  if (p) {
    let m = {}; try { m = p.meta ? JSON.parse(p.meta) || {} : {} } catch (e) {}
    const abroad = p.country && p.country !== 'RW', place = [p.role, [p.place || m.loc, abroad ? CTRY.name(p.country) : ''].filter(Boolean).join(', ')].filter(Boolean).join(' in ');
    const n = Number(m.openings) || 0;
    title = (abroad ? 'Job abroad: ' : 'Urgent hiring: ') + p.title + (abroad ? ' — ' + CTRY.name(p.country) : '');
    desc = [place, pay(m), n > 1 ? n + ' people needed' : '', 'Ends in ' + left(p.expires - Date.now())].filter(Boolean).join(' · ') + '. Apply in 3 short steps on Elite Jobs Rwanda.';
    img = image(origin, p, m, await fieldPics(env));
  } else {
    title = 'This urgent job has closed';
    desc = 'The employer found the people they needed. See the urgent jobs that are open now on Elite Jobs Rwanda.';
    img = origin + '/img/og.png';
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — Elite Jobs Rwanda</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(origin + '/j/' + id)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Elite Jobs Rwanda">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(origin + '/j/' + id)}"><meta property="og:image" content="${esc(img)}">
<meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#5B489D"><meta http-equiv="refresh" content="0;url=${esc(go)}">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:500 17px/1.5 system-ui,sans-serif;background:#F4F2FA;color:#1A1530}a{color:#5B489D;font-weight:700}</style>
</head><body><p>Opening the job… <a href="${esc(go)}">Open it</a></p><script>location.replace(${JSON.stringify(go)})</script></body></html>`;
  return new Response(html, { status: p ? 200 : 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
}
