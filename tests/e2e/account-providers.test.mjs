import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api } from './harness.mjs';
import { createServer } from 'node:http';

const headers = { Authorization: 'Bearer test-hub-token' };
const post = (name, body) => api('/api/account/' + name, { method: 'POST', body });
const user = { name: 'Local Candidate', phone: '0788000001', password: 'temporary-pass' };

test('Local D1: OAuth redirect and state rejection, SMS queue and single-use verification', async t => {
  const srv = await startServer({ port: 8891, vars: {
    SMS_CODES: 'on', GOOGLE_CLIENT_ID: 'local-test', GOOGLE_CLIENT_SECRET: 'local-test'
  } });
  t.after(() => srv.stop());
  const start = await api('/api/account/google');
  const dest = new URL(start.location);
  assert.equal(dest.origin, 'https://accounts.google.com');
  assert.equal(dest.searchParams.get('redirect_uri'), srv.url + '/api/account/google/back');
  const cookie = start.setCookie[0].split(';')[0];
  assert.ok(cookie.includes(dest.searchParams.get('state')));
  const bad = await api('/api/account/google/back?state=wrong&code=test', { cookie });
  assert.equal(bad.location, '/account/?g=fail');

  const queue = '/api/hub/sms-out';
  const list = async () => (await api(queue, { headers })).json.sms;
  const ack = x => api(queue + '/ack', { method: 'POST', headers,
    body: { phones: [x.phone], receipts: [{ phone: x.phone, t: x.t }] } });
  assert.equal((await post('signup', user)).json.verify, true);
  assert.equal((await api(queue)).status, 401);
  const [signup] = await list();
  assert.equal(signup.why, 'signup');
  await ack({ ...signup, t: signup.t - 1000 });
  assert.equal((await list()).length, 1);
  await ack(signup);
  assert.equal((await list()).length, 0);
  assert.equal((await post('verify', { phone: user.phone, code: signup.code })).status, 200);
  await post('forgot', { phone: user.phone });
  const [reset] = await list();
  assert.equal(reset.why, 'reset');
  const body = { phone: user.phone, code: reset.code, password: 'new-test-password' };
  assert.equal((await post('verify', { ...body, password: 'a' })).status, 400);
  const attempts = await Promise.all([post('verify', body), post('verify', body)]);
  assert.deepEqual(attempts.map(r => r.status).sort(), [200, 400]);
  assert.notEqual((await post('login', user)).status, 200);
  assert.equal((await post('login', body)).status, 200);
});

test('Local D1: email reset via simulated delivery to loopback', async t => {
  let mail;
  const sink = createServer(async (req, res) => {
    let body = '';
    for await (const part of req) body += part;
    mail = JSON.parse(body);
    res.end('{}');
  });
  await new Promise(resolve => sink.listen(0, '127.0.0.1', resolve));
  t.after(() => sink.close());
  const srv = await startServer({ port: 8892, vars: {
    MAIL_API: 'http://127.0.0.1:' + sink.address().port + '/mail'
  } });
  t.after(() => srv.stop());
  const email = 'candidate@example.invalid';
  assert.equal((await post('signup', { ...user, email })).status, 200);
  assert.equal((await post('forgot', { phone: user.phone })).status, 200);
  assert.ok(mail?.to.includes(email));
  const code = mail.subject.match(/\d{6}/)[0];
  const body = { phone: user.phone, code, password: 'changed-password' };
  assert.equal((await post('verify', body)).status, 200);
  assert.equal((await post('login', body)).status, 200);
});
