// My Elite → Journey: every application this account sent, joined with the office's steps for it.
// The Hub sends steps per phone (title, time, step 0–4, code, end). Only records that match an application
// sent from this account are shown, so nobody sees another person's records by using their number.
const DAY = 864e5;
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = s => norm(s).split(' ').filter(w => w.length > 2);
// whole words only: "IT" is not inside "waitress"; the shorter title's words must all be in the longer one
const exact = (a, b) => !!norm(a) && norm(a) === norm(b);
const same = (a, b) => { if (exact(a, b)) return true; const x = words(a), y = words(b); if (!x.length || !y.length) return false; const [s, l] = x.length <= y.length ? [x, y] : [y, x]; return s.every(w => l.includes(w)); };

export function mergeJourney(mine = [], hub = [], updated = null) {
  const used = new Set();
  return [...mine].sort((a, b) => b.t - a.t).map(m => {
    let best = -1;
    for (const test of [exact, same]) {   // an exact title first, then a partial one
      hub.forEach((h, i) => {
        if (used.has(i) || !test(m.title, h.p) || Math.abs((h.t || 0) - m.t) > 3 * DAY) return;
        if (best < 0 || Math.abs(h.t - m.t) < Math.abs(hub[best].t - m.t)) best = i;
      });
      if (best >= 0) break;
    }
    const h = best >= 0 ? hub[best] : null; if (h) used.add(best);
    return { id: m.id, kind: m.kind, job: m.job, title: m.title, ref: m.ref, t: m.t, step: h ? h.s : 0, end: !!(h && h.end), code: h ? h.c || null : null, upd: h ? (updated || h.t) : null };
  });
}
