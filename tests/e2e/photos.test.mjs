// Job photos come from Pixabay through the Hub and are kept on our own site (/api/media/…).
// No outside photo address is accepted any more, and the field pages fill their photos from the Hub's default set.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { startServer, newPage, api } from './harness.mjs';

let srv;
const HUB = { Authorization: 'Bearer test-hub-token' };
// a real small PNG (solid colour), big enough to pass the size check
function png(w = 64, h = 48, rgb = [200, 120, 40]) {
  const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = (rgb[0] + x * 3) & 255; raw[i + 1] = (rgb[1] + y * 5) & 255; raw[i + 2] = (rgb[2] + x * y) & 255; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 0 })), chunk('IEND', Buffer.alloc(0))]);
}
before(async () => { srv = await startServer({ port: 8796 }); });
after(async () => { await srv.stop(); });

test('the Hub stores a Pixabay photo on our site; only our own photo addresses are accepted', async () => {
  const img = png();
  assert.equal((await api('/api/hub/media', { method: 'POST', body: { b64: img.toString('base64'), mime: 'image/png' } })).status, 401, 'Hub key needed');
  assert.equal((await api('/api/hub/media', { method: 'POST', headers: HUB, body: { b64: Buffer.from('<svg>'.repeat(900)).toString('base64'), mime: 'image/png' } })).status, 400, 'not a photo');
  const r = await api('/api/hub/media', { method: 'POST', headers: HUB, body: { b64: img.toString('base64'), mime: 'image/png', page: 'https://pixabay.com/photos/waiter-123/', by: 'someone', tags: 'waiter, african' } });
  assert.equal(r.status, 200); assert.match(r.json.url, /^\/api\/media\/px[a-z0-9]+$/);
  const got = await fetch(srv.url + r.json.url); assert.equal(got.status, 200); assert.equal(got.headers.get('content-type'), 'image/png');
  assert.match(got.headers.get('cache-control'), /immutable/); assert.equal(Buffer.compare(Buffer.from(await got.arrayBuffer()), img), 0);
  // default photos for groups; anything that isn't our own address is dropped
  const f = await api('/api/hub/fieldpics', { method: 'POST', headers: HUB, body: { map: { 'field:hospitality': [r.json.url, 'https://images.unsplash.com/photo-1'], 'job:waiter': [r.json.url], 'tpl:hosp': [r.json.url], 'bad key': [r.json.url] } } });
  assert.equal(f.json.groups, 3);
  const fp = (await api('/api/fieldpics')).json; assert.deepEqual(fp['field:hospitality'], [r.json.url]); assert.equal(fp['bad key'], undefined);
  srv.media = r.json.url;
});

test('the careers and jobs pages show our stored photos and never an outside photo address', async () => {
  const { page, errors, close } = await newPage({ width: 1280, height: 900 });
  const outside = []; page.on('request', q => { const u = new URL(q.url()); if (q.resourceType() === 'image' && u.origin !== new URL(srv.url).origin && !u.protocol.startsWith('data')) outside.push(u.hostname); });
  for (const p of ['/careers/', '/jobs/', '/']) { await page.goto(p); await page.waitForTimeout(1800); }
  await page.goto('/jobs/'); await page.waitForTimeout(2500); await page.evaluate(() => window.scrollTo(0, 99999)); await page.waitForTimeout(1500);
  const shown = await page.$$eval('img', L => L.map(i => i.getAttribute('src') || '').filter(s => s.startsWith('/api/media/')));
  assert.ok(shown.length >= 1, 'the hospitality field shows our stored photo');
  assert.ok(shown.every(s => s === srv.media));
  assert.deepEqual([...new Set(outside)], [], 'no photo is loaded from another website');
  const html = await (await fetch(srv.url + '/jobs/')).text(); assert.ok(!/unsplash/i.test(html));
  assert.deepEqual(errors, []); await close();
});
