import CTRY from '../../public/countries.js';
// /urgent/:id/ — one urgent job on its own page, so Google can list it in job search.
// It reads the live job from the database. When the job ends or is taken down the page answers 404,
// and Google drops it. Shared links (/j/:id) are not changed: they still open the job on the Home page.

const CATS = { hosp: 'Hospitality & food', clean: 'Cleaning & housekeeping', secur: 'Security', drive: 'Driving & logistics', tech: 'IT & technology', fin: 'Finance & accounting', sales: 'Sales & marketing', health: 'Health & care', build: 'Construction & trades', edu: 'Education & childcare', office: 'Office & administration', gen: 'Urgent job' };
const MEDIA = /^\/api\/media\/[A-Za-z0-9_-]{6,40}$/;
const JOBW = ['waitress', 'waiter', 'bartender', 'barman', 'cashier', 'accountant', 'receptionist', 'supervisor', 'manager', 'driver', 'salesperson', 'sales', 'counter', 'nurse', 'chef', 'cook', 'cleaner', 'teacher', 'mason', 'electrician', 'plumber', 'mechanic', 'tailor', 'hairdresser', 'barber', 'farmer', 'housekeeper', 'nanny', 'guard', 'welder', 'carpenter', 'pharmacist', 'doctor', 'baker', 'storekeeper', 'dishwasher', 'gardener', 'secretary'];
// the post's own photo, else the default Pixabay photo the Hub filled for that kind of job (all stored on our own site)
async function fieldPics(env) { try { const r = await env.DB.prepare(`SELECT v FROM kv WHERE k='fieldpics'`).first(); return r ? JSON.parse(r.v) : {}; } catch (e) { return {}; } }
function pickPhoto(FP, p, m) {
  const own = (Array.isArray(m.photos) ? m.photos : []).find(u => MEDIA.test(u)); if (own) return own;
  const t = String(p.title || '').toLowerCase(), w = JOBW.find(x => t.includes(x));
  return ((w && FP['job:' + w]) || FP['tpl:' + (p.tpl || 'gen')] || FP['tpl:gen'] || [])[0] || '';
}
const PER = { month: 'month', week: 'week', day: 'day', hour: 'hour', job: 'job' };
const UNIT = { month: 'MONTH', week: 'WEEK', day: 'DAY', hour: 'HOUR' };
const ICO = {
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  pay: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 10v4M17.5 10v4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.6 14.8c1.6.7 2.6 2.3 2.9 4.7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  msg: '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 10h8M8 13h5"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('en-US');
const list = v => (Array.isArray(v) ? v : []).map(x => String(x || '').trim()).filter(Boolean).slice(0, 8);

function pay(m) {
  const a = Number(m.salMin) || 0, b = Number(m.salMax) || 0;
  if (!a && !b) return m.neg ? 'Pay negotiable' : '';
  const v = a && b && a !== b ? num(a) + ' – ' + num(b) : num(a || b);
  return (a && b ? '' : a ? 'From ' : 'Up to ') + v + ' ' + (m.cur || 'RWF') + ' / ' + (PER[m.per] || 'month') + (m.neg ? ' · negotiable' : '');
}
function left(ms) {
  const h = Math.max(0, Math.round(ms / 3600000));
  if (h < 1) return 'less than an hour';
  if (h < 48) return h + (h === 1 ? ' hour' : ' hours');
  return Math.round(h / 24) + ' days';
}
function photo(origin, p, m, FP) {
  if (p.kind !== 'card') return p.hasimg ? origin + '/api/urgent/img/' + encodeURIComponent(p.id) : '';
  const u = pickPhoto(FP || {}, p, m); return u ? origin + u : '';
}
function employment(t) {
  t = String(t || '').toLowerCase();
  if (/part/.test(t)) return 'PART_TIME';
  if (/full/.test(t)) return 'FULL_TIME';
  if (/contract|freelance/.test(t)) return 'CONTRACTOR';
  if (/temp|casual|day|short/.test(t)) return 'TEMPORARY';
  if (/intern/.test(t)) return 'INTERN';
  return '';
}

async function notFound(env, origin) {
  try { const r = await env.ASSETS.fetch(new Request(origin + '/404.html')); return new Response(r.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' } }) }
  catch (e) { return new Response('This urgent job has closed.', { status: 404 }) }
}

export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url), origin = url.origin, id = String(params.id || '').slice(0, 40);
  if (!url.pathname.endsWith('/')) return Response.redirect(origin + '/urgent/' + encodeURIComponent(id) + '/', 301);
  let p = null;
  try {
    if (env.DB && /^[A-Za-z0-9-]+$/.test(id)) p = await env.DB.prepare('SELECT id,title,role,text,place,created,expires,kind,tpl,meta,country,(img IS NOT NULL) AS hasimg FROM posts WHERE id=? AND removed=0 AND expires>?').bind(id, Date.now()).first();
  } catch (e) { p = null }
  if (!p) return notFound(env, origin);

  let m = {}; try { m = p.meta ? JSON.parse(p.meta) || {} : {} } catch (e) {}
  const ck = m.cat && m.cat !== 'gen' && CATS[m.cat] ? m.cat : CATS[p.tpl] ? p.tpl : 'gen', cat = ck === 'gen' ? '' : CATS[ck];
  const abroad = p.country && p.country !== 'RW', cc = abroad ? p.country : 'RW', city = p.place || m.loc || 'Kigali', place = abroad ? city + ', ' + CTRY.name(cc) : city;
  const desc = String(m.desc || p.text || '').trim();
  const req = list(m.req), duties = list(m.duties), ben = list(m.ben), money = pay(m), open = Number(m.openings) || 0;
  const img = photo(origin, p, m, await fieldPics(env)), apply = abroad ? '/abroad/?job=' + encodeURIComponent(p.id) : '/?job=' + encodeURIComponent(p.id) + '#urgent';
  const ends = new Date(p.expires).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' });

  const facts = [
    ['pin', place + ', Rwanda'],
    money && ['pay', money],
    m.shift && ['sun', String(m.shift)[0].toUpperCase() + String(m.shift).slice(1) + ' shift'],
    open > 1 && ['people', open + ' people needed'],
    ['clock', 'Closes in ' + left(p.expires - Date.now()) + ' · ' + ends]
  ].filter(Boolean);

  const body = `<div class="wrap uj">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/#urgent" data-i18n="u.h">Urgent hiring</a><span aria-hidden="true">/</span><span>${esc(p.title)}</span></nav>
  <article class="uj-grid">
    ${img ? `<figure class="uj-pic"><img src="${esc(img)}" alt="" decoding="async" fetchpriority="high"></figure>` : ''}
    <div class="uj-info">
      <p class="uj-live"><i aria-hidden="true"></i><span data-i18n="u.tag">Hiring today</span></p>
      <h1 class="uj-t">${esc(p.title)}</h1>
      <p class="uj-cat">${esc([cat, m.type, p.role].filter(Boolean).join(' · '))}</p>
      <ul class="uj-facts">${facts.map(([i, t]) => `<li>${ico(i)}<span>${esc(t)}</span></li>`).join('')}</ul>
      ${desc ? `<p class="uj-d">${esc(desc)}</p>` : ''}
      ${duties.length ? `<h2 class="uj-h">What you will do</h2><ul class="uj-req">${duties.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      ${req.length ? `<h2 class="uj-h">What the employer asks for</h2><ul class="uj-req">${req.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      ${ben.length ? `<h2 class="uj-h">What you get</h2><p class="uj-ben">${ben.map(b => `<span>${esc(b)}</span>`).join('')}</p>` : ''}
      <div class="uj-cta"><a class="btn btn-p" href="${esc(apply)}">${ico('msg')}<span data-i18n="u.apply">Apply now</span></a></div>
      <p class="muted uj-note"><span>Apply in 3 short steps. </span><span data-i18n="u.note">Urgent jobs close as soon as the employer has enough people.</span></p>
    </div>
  </article>
</div>`;

  const ldDesc = [desc && `<p>${esc(desc)}</p>`, duties.length && `<p>Duties:</p><ul>${duties.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`, req.length && `<p>Requirements:</p><ul>${req.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`, ben.length && `<p>Benefits:</p><ul>${ben.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`, money && `<p>Pay: ${esc(money)}</p>`, m.shift && `<p>Shift: ${esc(m.shift)}</p>`].filter(Boolean).join('') || `<p>${esc(p.title)} — urgent hiring in ${esc(place)}, Rwanda. Apply on Elite Jobs Rwanda.</p>`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'JobPosting', title: p.title, description: ldDesc,
    datePosted: new Date(p.created || Date.now()).toISOString(), validThrough: new Date(p.expires).toISOString(),
    hiringOrganization: { '@type': 'Organization', name: 'Elite Jobs Rwanda', sameAs: origin, logo: origin + '/icons/icon-512.png' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: city, addressCountry: cc } },
    identifier: { '@type': 'PropertyValue', name: 'Elite Jobs Rwanda', value: p.id }, directApply: true
  };
  const et = employment(m.type || m.shift); if (et) ld.employmentType = et;
  if (open > 0) ld.totalJobOpenings = open;
  if (cat) ld.industry = cat;
  const a = Number(m.salMin) || 0, b = Number(m.salMax) || 0;
  if ((a || b) && UNIT[m.per || 'month']) ld.baseSalary = { '@type': 'MonetaryAmount', currency: m.cur || CTRY.cur(cc), value: { '@type': 'QuantitativeValue', ...(a && b && a !== b ? { minValue: a, maxValue: b } : { value: a || b }), unitText: UNIT[m.per || 'month'] } };

  const title = `${abroad ? 'Job abroad' : 'Urgent'}: ${p.title} in ${place} — Elite Jobs Rwanda`;
  const metaDesc = [money, open > 1 ? open + ' people needed' : '', 'closes in ' + left(p.expires - Date.now())].filter(Boolean).join(' · ') + '. ' + (desc ? desc.slice(0, 120) : 'Apply in 3 short steps.');
  let tpl;
  try { tpl = await (await env.ASSETS.fetch(new Request(origin + '/urgent-tpl.html'))).text() } catch (e) { return Response.redirect(origin + apply, 302) }
  const put = (k, v) => { tpl = tpl.split(k).join(v) };
  tpl = tpl.replace('\n<meta name="robots" content="noindex">', '');
  put('%%LD%%', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
  put('%%BODY%%', body); put('%%TITLE%%', esc(title)); put('%%DESC%%', esc(metaDesc)); put('%%ID%%', encodeURIComponent(p.id));
  put('%%IMG%%', esc(img || origin + '/og/' + (CATS[p.tpl] ? p.tpl : 'gen') + '.jpg'));
  return new Response(tpl, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
}
