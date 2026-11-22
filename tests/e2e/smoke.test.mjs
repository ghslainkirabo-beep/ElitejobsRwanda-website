import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage } from './harness.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.stop(); });

test('home loads without errors', async () => {
  const { page, errors, close } = await newPage();
  const r = await page.goto(srv.url + '/');
  assert.equal(r.status(), 200);
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
  await close();
});
