import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { startServer, api, apiAccount } from './harness.mjs';

let srv, A;
before(async () => { srv = await startServer(); A = await apiAccount(); });
after(async () => { await srv.stop(); });
const html = { Accept: 'text/html' };
const go = (p, cookie = A.cookie, headers = {}) => api(p, { cookie, headers: { ...html, ...headers } });

test('signed-in visitors land in My Elite', async () => {
  const cases = [
    ['/', '/me/'], ['/index.html', '/me/'], ['/rw/', '/rw/me/'], ['/fr/', '/fr/me/'],
    ['/account/', '/me/'], ['/fr/account/', '/fr/me/'],
    ['/jobs/', '/me/?tab=for-me'], ['/jobs/?pos=Waiter', '/me/?tab=for-me&pos=Waiter'],
    ['/?job=UJ-123', '/me/?urgent=UJ-123'], ['/urgent/UJ-9/', '/me/?urgent=UJ-9'],
    ['/abroad/', '/me/?tab=for-me&where=abroad'], ['/rw/abroad/', '/rw/me/?tab=for-me&where=abroad'],
    ['/saved/', '/me/?tab=for-me&saved=1'], ['/status/', '/me/?tab=journey']
  ];
  for (const [from, to] of cases) {
    const r = await go(from);
    assert.equal(r.status, 302, from); assert.equal(new URL(r.location, srv.url).pathname + new URL(r.location, srv.url).search, to, from);
  }
});

test('a job page maps to the job inside My Elite', async () => {
  const id = readdirSync(new URL('../../dist/jobs/', import.meta.url)).find(d => !['field', 'index.html'].includes(d)); // a real built job page
  assert.ok(id, 'a built job page'); assert.equal((await api(`/jobs/${id}/`, { headers: html })).status, 200);
  const j = await go(`/jobs/${id}/`);
  assert.equal(j.status, 302); assert.equal(new URL(j.location, srv.url).search, `?job=${id}`);
});

test('expired session with ejin shows the public home and clears ejin', async () => {
  const r = await go('/', 'ejs=' + 'a'.repeat(64) + '; ejin=1');
  assert.equal(r.status, 200);
  assert.ok(r.setCookie.some(c => /^ejin=;.*Max-Age=0/i.test(c)));
});

test('no ejin: nothing changes', async () => {
  const r = await go('/', A.cookie.split('; ').filter(c => !c.startsWith('ejin')).join('; '));
  assert.equal(r.status, 200);
});

test('X-EJ-Sheet pages are never redirected, and guides stay where they are', async () => {
  assert.equal((await go('/abroad/', A.cookie, { 'X-EJ-Sheet': '1' })).status, 200);
  assert.equal((await go('/guides/')).status, 200);
});
