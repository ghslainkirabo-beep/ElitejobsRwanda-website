import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, apiAccount, jar } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });

const png = () => new Blob([new Uint8Array(20000).fill(7)], { type: 'image/png' });
async function cardPost(title = 'Cleaner') {
  const r = await api('/api/hub/posts', { method: 'POST', headers: HUB, body: { title, kind: 'card', meta: { loc: 'Kigali', desc: 'Clean offices' }, expires: Date.now() + 864e5 } });
  assert.equal(r.status, 200, r.text); return r.json.id;
}
function urgentForm(post, phone = '0788000000') {
  const f = new FormData();
  for (const [k, v] of Object.entries({ post, name: 'Aline Uwase', phone, lives: 'Kicukiro', experience: '2 years', start: 'Now', gender: 'f', consent: 'yes' })) f.append(k, v);
  for (const n of [0, 1, 2]) f.append('p' + n, png(), `p${n}.png`);
  return f;
}

test('signup opens at once even when RESEND_API_KEY is set', async () => {
  const a = await apiAccount();
  assert.equal(a.status, 200, a.text); assert.equal(a.json.ok, true); assert.equal(a.json.verify, undefined);
  assert.ok(a.setCookie.some(c => c.startsWith('ejs=')), 'ejs set');
  assert.ok(a.setCookie.some(c => c.startsWith('ejin=1')), 'ejin set');
});

test('the three submissions need an account', async () => {
  const post = await cardPost();
  for (const [p, opt] of [['/api/urgent/apply', { form: urgentForm(post) }], ['/api/inquire', { form: new FormData() }], ['/api/abroad/ask', { body: { name: 'A B', phone: '0788000000', country: 'AE', work: 'Driver' } }]]) {
    const r = await api(p, { method: 'POST', ...opt });
    assert.equal(r.status, 401, p + ' ' + r.text); assert.equal(r.json.needAccount, true, p);
  }
});

test('an urgent application with a session is merged on the account', async () => {
  const a = await apiAccount(), post = await cardPost('Housekeeper');
  const r = await api('/api/urgent/apply', { method: 'POST', cookie: a.cookie, form: urgentForm(post, '0722222222') });
  assert.equal(r.status, 200, r.text); assert.ok(r.json.ref);
  const me = await api('/api/account/me', { cookie: a.cookie });
  assert.equal(me.status, 200, me.text);
  assert.equal(me.json.mine.length, 1); assert.equal(me.json.mine[0].title, 'Housekeeper'); assert.equal(me.json.mine[0].ref, r.json.ref); assert.equal(me.json.mine[0].kind, 'urgent');
});

test('an urgent application uses the account phone, not a typed one', async () => {
  const a = await apiAccount(), post = await cardPost('Gardener');
  await api('/api/urgent/apply', { method: 'POST', cookie: a.cookie, form: urgentForm(post, '0733333333') });
  const list = await api('/api/hub/apps', { headers: HUB });
  const all = JSON.stringify(list.json || list.text).replace(/[ \-]/g, '');
  assert.ok(all.includes(a.phone), 'account phone used');
  assert.ok(!all.includes('0733333333'), 'typed phone ignored');
});

test('an Abroad request with a session stores mid and merges on the account', async () => {
  const a = await apiAccount();
  const r = await api('/api/abroad/ask', { method: 'POST', cookie: a.cookie, body: { name: 'Jean Mugabo', phone: a.phone, country: 'AE', work: 'Driver' } });
  assert.equal(r.status, 200, r.text);
  const hub = await api('/api/hub/abroad-ask', { headers: HUB });
  assert.ok(hub.text.includes('"mid"'), 'mid stored');
  const me = await api('/api/account/me', { cookie: a.cookie });
  assert.equal(me.json.mine[0].kind, 'ask');
});

test('logout clears ejs and ejin', async () => {
  const a = await apiAccount();
  const r = await api('/api/account/logout', { method: 'POST', cookie: a.cookie });
  assert.equal(r.status, 200);
  assert.ok(r.setCookie.some(c => /^ejin=;.*Max-Age=0/i.test(c)), 'ejin cleared');
  assert.equal(jar(r.setCookie, a.cookie), '');
});

test('deleting the account removes its merged applications', async () => {
  const a = await apiAccount();
  await api('/api/abroad/ask', { method: 'POST', cookie: a.cookie, body: { name: 'Jean Mugabo', phone: a.phone, country: 'AE', work: 'Driver' } });
  const d = await api('/api/account/delete', { method: 'POST', cookie: a.cookie, body: { password: 'secret123' } });
  assert.equal(d.status, 200, d.text);
  const b = await apiAccount({ phone: a.phone });
  const me = await api('/api/account/me', { cookie: b.cookie });
  assert.deepEqual(me.json.mine, []);
});
