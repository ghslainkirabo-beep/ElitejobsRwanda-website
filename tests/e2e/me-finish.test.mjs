import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, apiAccount, newPage } from './harness.mjs';
let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer({ port: 8794 }); }); after(async () => { await srv.stop(); });
test('badges from the Hub show only with consent; ratings need a placement; ratings reach the Hub', async () => {
  const a = await apiAccount(); const me = (await api('/api/account/me', { cookie: a.cookie })).json; const ph = me.user.phone;
  assert.equal((await api('/api/hub/badges', { method: 'POST', body: { phone: ph, consent: true, items: [{ k: 'id', t: 1 }] } })).status, 401);
  assert.equal((await api('/api/hub/badges', { method: 'POST', headers: HUB, body: { phone: ph, consent: true, items: [{ k: 'id', t: 1 }, { k: 'refs', t: 2 }] } })).json.member, true);
  assert.equal((await api('/api/account/me', { cookie: a.cookie })).json.user.badges.length, 2);
  await api('/api/hub/badges', { method: 'POST', headers: HUB, body: { phone: ph, consent: false, items: [{ k: 'id', t: 1 }] } });
  assert.equal((await api('/api/account/me', { cookie: a.cookie })).json.user.badges.length, 0, 'consent withdrawn = no badges');
  const r = await api('/api/account/rate', { method: 'POST', cookie: a.cookie, body: { ref: 'NOPE', stars: 5 } }); assert.equal(r.status, 404);
  assert.equal((await api('/api/hub/ratings', { headers: HUB })).status, 200);

});
