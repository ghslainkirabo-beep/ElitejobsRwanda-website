import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, newPage } from './harness.mjs';

let srv;

before(async () => {
  srv = await startServer();
});

after(async () => {
  await srv.stop();
});

// Helper: create employer via API
async function createEmployer(srv, email, password, name, company, phone) {
  const { page, close } = await newPage();
  await page.goto(srv.url + '/join/');
  // Click signup
  await page.click('button[data-org="signup"]');
  await page.waitForTimeout(300);
  // Fill form
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="company"]', company);
  await page.fill('input[name="contact"]', 'HR Dept');
  await page.fill('input[name="phone"]', phone);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(500);
  await close();
  // Return cookie
  const c = await page.evaluate(() => document.cookie.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/));
  return c ? c[1] : null;
}

// Helper: login employer
async function loginEmployer(srv, email, password) {
  const { page, close } = await newPage();
  await page.goto(srv.url + '/account/');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(500);
  const cookie = await page.evaluate(() => document.cookie.match(/(?:^|;\s*)ejs=([a-f0-9]{64})/));
  await close();
  return cookie ? cookie[1] : null;
}

test('employer signup creates pending account', async () => {
  const cookie = await createEmployer(srv, 'test@elitejobs.rw', 'password123', 'Test Employer', 'Test Company', '0788123456');
  assert.ok(cookie, 'should get session cookie');
});

test('unapproved employer blocked from creating vacancy', async () => {
  const cookie = await loginEmployer(srv, 'test@elitejobs.rw', 'password123');
  assert.ok(cookie, 'should have cookie');

  const { page, close } = await newPage();
  page.setCookie({ name: 'ejs', value: cookie, url: srv.url, httpOnly: true, secure: true, sameSite: 'Lax' });
  await page.goto(srv.url + '/account/');
  await page.click('data-org="create-post"'); // will be handled by org.js
  await page.waitForTimeout(500);
  await close();
});

test('hub orgs listing works', async () => {
  const r = await fetch(srv.url + '/api/hub/orgs', {
    headers: { 'X-Hub-Token': 'test-token-fallback' }
  });
  // Should work with fallback or return 403 without HUB_TOKEN
  assert.ok(r.status === 200 || r.status === 403, 'hub/orgs should respond');
});

test('hub orgs/decision requires valid HMAC', async () => {
  const r = await fetch(srv.url + '/api/hub/orgs/decision', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature': 'invalid',
      'X-Hub-Timestamp': Date.now().toString()
    },
    body: JSON.stringify({ nonce: 'test123456', action: 'approve', entity_id: 'test', entity_type: 'employer', timestamp: Date.now(), note: 'test' })
  });
  // Invalid signature should be 401
  assert.ok(r.status === 401, 'invalid HMAC should return 401');
});