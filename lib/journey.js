// My Elite → Journey: every application this account sent, joined with the office's steps for it.
// The Hub sends steps per phone (title, time, step 0–4, code, end). Only records that match an application
// sent from this account are shown, so nobody sees another person's records by using their number.
const DAY = 864e5;
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const same = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };

export function mergeJourney(mine = [], hub = [], updated = null) {
  const used = new Set();
  return [...mine].sort((a, b) => b.t - a.t).map(m => {
    let best = -1;
    hub.forEach((h, i) => {
      if (used.has(i) || !same(m.title, h.p) || Math.abs((h.t || 0) - m.t) > 3 * DAY) return;
      if (best < 0 || Math.abs(h.t - m.t) < Math.abs(hub[best].t - m.t)) best = i;
    });
    const h = best >= 0 ? hub[best] : null; if (h) used.add(best);
    return { kind: m.kind, job: m.job, title: m.title, ref: m.ref, t: m.t, step: h ? h.s : 0, end: !!(h && h.end), code: h ? h.c || null : null, upd: h ? (updated || h.t) : null };
  });
}
