import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { startServer, api, apiAccount, jar } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });
const acctKey = phone => createHash('sha256').update('ejs:' + phone.slice(-9) + '|acct').digest('hex').slice(0, 32);

test('journey returns only the signed-in account\'s applications, with the office steps', async () => {
  const a = await apiAccount(), b = await apiAccount();
  for (const x of [a, b]) await api('/api/abroad/ask', { method: 'POST', cookie: x.cookie, body: { name: 'Jean Mugabo', country: 'AE', work: 'Driver' } });
  const ja = await api('/api/account/journey', { cookie: a.cookie });
  assert.equal(ja.status, 200, ja.text); assert.equal(ja.json.items.length, 1);
  const title = ja.json.items[0].title;
  // the office moves A's application to Interview; a second record on A's phone was not sent from the account
  await api('/api/hub/status', { method: 'POST', headers: HUB, body: { set: { [acctKey(a.phone)]: [{ p: title, t: Date.now(), s: 2, c: 'interview' }, { p: 'Night guard', t: Date.now(), s: 3, c: 'result' }] } } });
  const ja2 = await api('/api/account/journey', { cookie: a.cookie });
  assert.equal(ja2.json.items.length, 1); assert.equal(ja2.json.items[0].step, 2);
  const jb = await api('/api/account/journey', { cookie: b.cookie });
  assert.equal(jb.json.items.length, 1); assert.equal(jb.json.items[0].step, 0);
});

test('journey needs a session', async () => {
  const r = await api('/api/account/journey');
  assert.equal(r.status, 401);
});

test('/me shows office records only after phone verification', async () => {
  const a = await apiAccount();
  await api('/api/hub/status', { method: 'POST', headers: HUB, body: { set: { [acctKey(a.phone)]: [{ p: 'Night guard', t: Date.now(), s: 3, c: 'result' }] } } });
  const beforeProof = await api('/api/account/me', { cookie: a.cookie });
  assert.equal(beforeProof.json.proven, false);
  assert.deepEqual(beforeProof.json.apps, []);
  const office = await api('/api/hub/reset-code', { method: 'POST', headers: HUB, body: { phone: a.phone } });
  assert.equal(office.status, 200);
  const verified = await api('/api/account/verify', { method: 'POST', body: { phone: a.phone, code: office.json.code } });
  assert.equal(verified.status, 200);
  const me = await api('/api/account/me', { cookie: jar(verified.setCookie) });
  assert.equal(me.json.proven, true);
  assert.deepEqual(me.json.apps.map(item => item.p), ['Night guard']);
});
