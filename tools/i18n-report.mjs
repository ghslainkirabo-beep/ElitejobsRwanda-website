// Translation completeness report. Run after `node build.js`:  node tools/i18n-report.mjs
// Checks every data-i18n key used in the built pages against the rw / fr dictionaries in public/app.js.
import fs from 'node:fs'; import path from 'node:path';
const app = fs.readFileSync('public/app.js', 'utf8');
const grab = from => { let d = 0, q = '', j = from; for (; j < app.length; j++) { const c = app[j];
  if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue }
  if (c === "'" || c === '"' || c === '`') q = c; else if (c === '{') d++; else if (c === '}' && !--d) { j++; break } }
  return new Function('return ' + app.slice(from, j))() };
const T = grab(app.indexOf('const T = {') + 10);
for (const m of app.matchAll(/Object\.assign\(T\.(\w+), \{/g)) Object.assign(T[m[1]] ||= {}, grab(m.index + m[0].length - 1));   // later additions to the dictionaries
const used = new Map(), walk = p => fs.readdirSync(p, { withFileTypes: true }).forEach(e => { const f = path.join(p, e.name);
  if (e.isDirectory()) return walk(f); if (!f.endsWith('.html')) return;
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)) used.set(m[1], (used.get(m[1]) || 0) + 1) });
walk('dist'); const out = [`Keys used in built pages: ${used.size}`];
for (const L of Object.keys(T)) { const miss = [...used.keys()].filter(k => !(k in T[L]) || !String(T[L][k]).trim());
  const same = [...used.keys()].filter(k => k in T[L] && /^[A-Za-z0-9 .,'’!?-]+$/.test(T[L][k]) && T[L][k].length > 24 && Object.values(T[L]).filter(v => v === T[L][k]).length > 1);
  out.push(`\n[${L}] ${used.size - miss.length}/${used.size} keys translated (${(100 * (used.size - miss.length) / used.size).toFixed(1)}%)`, miss.length ? '  MISSING: ' + miss.join(', ') : '  no missing keys');
  void same }
out.push('\nLanguages with a dictionary: ' + Object.keys(T).join(', ') + ' (English is the page text itself; Kiswahili has no dictionary)',
 'Not covered by this report: text built in JavaScript outside T (forms, errors, job content from the database) and machine-translated strings still need a native-speaker review.');
console.log(out.join('\n')); fs.mkdirSync('docs', { recursive: true }); fs.writeFileSync('docs/i18n-report.txt', out.join('\n') + '\n');
