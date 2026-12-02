// Training & courses: the Hub keeps the course list; the website shows it, takes registrations from accounts,
// and the Hub collects them. With no course yet, the page says so honestly and takes "tell me when a course opens".
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage, api, apiAccount, signUp } from './harness.mjs';

let srv;
const HUB = { Authorization: 'Bearer test-hub-token' };
const COURSE = { id: 'waiter-basics', title: 'Waiter and waitress basics', field: 'hospitality', summary: 'Serve guests well: taking orders, carrying plates, keeping tables clean.', learn: ['Greeting guests', 'Taking and writing orders'], who: 'Anyone starting in restaurants and hotels', duration: '2 weeks', schedule: 'Mon–Fri, 9:00–12:00', place: 'Elite Jobs office, Kigali', starts: '2026-12-14', sessions: ['Morning', 'Afternoon'], seats: 20, left: 20, fee: '', cert: 'Elite Jobs certificate', status: 'open' };

before(async () => { srv = await startServer({ port: 8797 }); });
after(async () => { await srv.stop(); });

test('with no course yet the page says so and offers "tell me when a course opens"', async () => {
  const { page, errors, close } = await newPage({ width: 390, height: 844 });
  await page.goto('/training/'); await page.waitForSelector('[data-tr-none]:not([hidden])');
  assert.equal(await page.locator('.tr-c').count(), 0, 'no invented courses');
  assert.ok(await page.locator('[data-tr-notify]').isVisible());
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll on a phone');
  assert.deepEqual(errors, []); await close();
});

test('only the Hub can set courses; bad entries are dropped', async () => {
  assert.equal((await api('/api/hub/courses', { method: 'POST', body: { courses: [COURSE] } })).status, 401);
  const r = await api('/api/hub/courses', { method: 'POST', headers: HUB, body: { courses: [COURSE, { id: 'X!', title: 'bad id' }, { id: 'ok-id', title: 'x' }, { ...COURSE, title: 'duplicate' }] } });
  assert.equal(r.status, 200); assert.equal(r.json.n, 1);
  const L = (await api('/api/courses')).json.courses; assert.equal(L.length, 1); assert.equal(L[0].title, COURSE.title);
});

test('registering needs an account and consent; one registration per course; the Hub collects it', async () => {
  assert.equal((await api('/api/courses/register', { method: 'POST', body: { course: COURSE.id, consent: true } })).json.needAccount, true);
  const a = await apiAccount({ name: 'Aline Uwase' });
  assert.equal((await api('/api/courses/register', { method: 'POST', cookie: a.cookie, body: { course: COURSE.id } })).status, 400, 'consent needed');
  assert.equal((await api('/api/courses/register', { method: 'POST', cookie: a.cookie, body: { course: 'nope', consent: true } })).status, 400, 'unknown course');
  const ok = await api('/api/courses/register', { method: 'POST', cookie: a.cookie, body: { course: COURSE.id, session: 'Morning', note: 'I worked in a café', consent: true } });
  assert.equal(ok.status, 200);
  assert.equal((await api('/api/courses/register', { method: 'POST', cookie: a.cookie, body: { course: COURSE.id, consent: true } })).status, 409, 'once per course');
  assert.equal((await api('/api/hub/course-regs')).status, 401);
  const regs = (await api('/api/hub/course-regs', { headers: HUB })).json.regs;
  assert.equal(regs.length, 1); assert.equal(regs[0].title, COURSE.title); assert.equal(regs[0].session, 'Morning'); assert.equal(regs[0].name, 'Aline Uwase'); assert.match(regs[0].phone, /^\+2507/);
  await api('/api/hub/course-regs/ack', { method: 'POST', headers: HUB, body: { ids: [regs[0].id] } });
  assert.equal((await api('/api/hub/course-regs', { headers: HUB })).json.regs.length, 0, 'the website deletes its copy once the Hub has it');
});

test('a visitor browses, opens a course, signs up and registers on a phone', async () => {
  const { page, errors, close } = await newPage({ width: 390, height: 844 });
  await page.goto('/training/'); await page.waitForSelector('.tr-c');
  assert.equal(await page.locator('[data-tr-none]').isHidden(), true);
  await page.locator('.tr-c').first().click(); await page.waitForSelector('[data-tr-sheet]:not([hidden]) form[data-tr-reg]');
  assert.match(await page.locator('[data-tr-in] h2').textContent(), /Waiter and waitress basics/);
  assert.match(page.url(), /\?c=waiter-basics/, 'the course has its own link');
  await page.locator('[data-tr-reg] button[type=submit]').click();
  assert.match(await page.locator('[data-tr-reg] [data-tr-err]').textContent(), /tick the box/i, 'consent asked first');
  await page.locator('[data-tr-reg] input[name=ok]').check(); await page.locator('[data-tr-reg] button[type=submit]').click();
  await page.waitForURL(/\/account\//);   // not signed in yet: create the account, then come back to the course
  await signUp(page, { name: 'Eric Habimana' });
  await page.goto('/training/?c=waiter-basics'); await page.waitForSelector('[data-tr-sheet]:not([hidden]) form[data-tr-reg]');
  await page.locator('[data-tr-reg] select[name=s]').selectOption('Afternoon');
  await page.locator('[data-tr-reg] input[name=ok]').check(); await page.locator('[data-tr-reg] button[type=submit]').click();
  await page.waitForSelector('[data-tr-sent]:not([hidden])'); assert.match(await page.locator('[data-tr-sent]').textContent(), /registered for Waiter and waitress basics/);
  const regs = (await api('/api/hub/course-regs', { headers: HUB })).json.regs; assert.ok(regs.some(r => r.name === 'Eric Habimana' && r.session === 'Afternoon'));
  await page.keyboard.press('Escape'); assert.equal(await page.locator('[data-tr-sheet]').isHidden(), true);
  assert.deepEqual(errors, []); await close();
});

test('the Training page is in the menu, in Kinyarwanda and French too', async () => {
  for (const p of ['/', '/training/', '/rw/training/', '/fr/training/']) assert.equal((await fetch(srv.url + p)).status, 200, p);
  const home = await (await fetch(srv.url + '/')).text(); assert.ok(home.includes('href="/training/"'));
  const rw = await (await fetch(srv.url + '/rw/training/')).text(); assert.ok(rw.includes('Iga ubumenyi'));
});
