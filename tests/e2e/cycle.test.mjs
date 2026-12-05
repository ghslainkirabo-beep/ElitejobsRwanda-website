// The application cycle (boss, Dec 2026): Submitted → Reviewing → Shortlisted → Interview → Offered → Hired · Rejected · Withdrawn.
// The Hub sends each account's statuses; the person sees them in Journey, can withdraw, and can appeal once after a rejection.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, apiAccount, newPage } from './harness.mjs';

let srv; const HUB = { Authorization: 'Bearer test-hub-token' };
before(async () => { srv = await startServer({ port: 8792 }); });
after(async () => { await srv.stop(); });
async function setup(name) {
  const a = await apiAccount({ name });
  await api('/api/abroad/ask', { method: 'POST', cookie: a.cookie, body: { name, country: 'AE', work: 'Driver' } });
  const ref = (await api('/api/account/journey', { cookie: a.cookie })).json.items[0].ref;
  const uid = (await api('/api/hub/members', { headers: HUB })).json.members.find(m => m.name === name).id;
  return { ...a, ref, uid };
}
test('the Hub sets the status; withdraw and appeal follow the rules; the Hub collects them', async () => {
  const a = await setup('Aline Cycle'), b = await setup('Bosco Cycle');
  assert.equal((await api('/api/hub/app-status', { method: 'POST', body: { items: [] } })).status, 401);
  await api('/api/hub/app-status', { method: 'POST', headers: HUB, body: { items: [{ ref: a.ref, uid: a.uid, st: 'interview', hist: [{ st: 'reviewing', t: 1 }, { st: 'interview', t: 2 }], result: { s20: 14.5, note: 'Good' } }, { ref: a.ref, uid: a.uid, st: 'bogus' }] } });
  let it = (await api('/api/account/journey', { cookie: a.cookie })).json.items[0]; assert.equal(it.cy.st, 'interview'); assert.equal(it.cy.result.s20, 14.5);
  assert.equal((await api('/api/account/journey', { cookie: b.cookie })).json.items[0].cy, undefined, 'nobody sees another person’s status');
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: b.cookie, body: { ref: a.ref, act: 'withdraw' } })).status, 404, 'not your application');
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: a.cookie, body: { ref: a.ref, act: 'appeal', text: 'please look again at my file' } })).status, 409, 'appeal only after a rejection');
  // rejected → one appeal
  await api('/api/hub/app-status', { method: 'POST', headers: HUB, body: { items: [{ ref: a.ref, uid: a.uid, st: 'rejected' }] } });
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: a.cookie, body: { ref: a.ref, act: 'appeal', text: 'short' } })).status, 400);
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: a.cookie, body: { ref: a.ref, act: 'appeal', text: 'I drove for 3 years in Kigali, my licence is attached' } })).status, 200);
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: a.cookie, body: { ref: a.ref, act: 'appeal', text: 'I drove for 3 years in Kigali, again' } })).status, 409, 'once');
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: a.cookie, body: { ref: a.ref, act: 'withdraw' } })).status, 409, 'closed already');
  assert.equal((await api('/api/account/app-act', { method: 'POST', cookie: b.cookie, body: { ref: b.ref, act: 'withdraw' } })).status, 200);
  assert.equal((await api('/api/account/journey', { cookie: b.cookie })).json.items[0].pend, 'withdraw');
  const acts = (await api('/api/hub/app-acts', { headers: HUB })).json.acts; assert.equal(acts.length, 2); assert.ok(acts.some(x => x.act === 'appeal' && x.uid === a.uid));
  await api('/api/hub/app-acts/ack', { method: 'POST', headers: HUB, body: { ids: acts.map(x => x.id) } }); assert.equal((await api('/api/hub/app-acts', { headers: HUB })).json.acts.length, 0);
});
test('Journey shows the status, the filters, the result, and the appeal form on a phone', async () => {
  const { page, errors, close } = await newPage({ width: 390, height: 844 });
  const name = 'Claire Cycle'; await page.goto('/'); 
  const { signUp } = await import('./harness.mjs'); await signUp(page, { name });
  await page.evaluate(async () => fetch('/api/abroad/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Claire Cycle', country: 'AE', work: 'Driver' }) }));
  const ref = await page.evaluate(async () => (await (await fetch('/api/account/journey')).json()).items[0].ref);
  const uid = (await api('/api/hub/members', { headers: HUB })).json.members.find(m => m.name === name).id;
  await api('/api/hub/app-status', { method: 'POST', headers: HUB, body: { items: [{ ref, uid, st: 'rejected', hist: [{ st: 'reviewing', t: Date.now() }, { st: 'shortlisted', t: Date.now() }, { st: 'rejected', t: Date.now() }], result: { s20: 9, note: 'Needs more experience' } }] } });
  await page.goto('/me/'); await page.waitForTimeout(800); await page.evaluate(() => ME.show('journey')); await page.waitForSelector('.me-cy');
  assert.match(await page.locator('.me-cyst').innerText(), /Rejected/); assert.match(await page.locator('.me-cyres').innerText(), /9/);
  assert.equal(await page.locator('[data-me-jf]').count(), 2, 'All + Rejected');
  await page.locator('[data-me-apo]').first().click(); await page.fill('[data-me-appeal] textarea', 'I now have a certificate in customer care'); await page.locator('[data-me-appeal] .btn-p').click();
  await page.waitForSelector('.me-cyap'); assert.match(await page.locator('.me-cyap').innerText(), /appeal is sent/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: '/tmp/cy-journey.png', fullPage: true });
  assert.deepEqual(errors, []); await close();
});
