// End-to-end harness: runs the real site (built dist/ + Pages Functions + a fresh local D1) with wrangler,
// and drives it with Playwright like a real person.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
let browser, base = '';

export const uniquePhone = () => '078' + String(Math.floor(1e6 + Math.random() * 8.999e6)).slice(0, 7);

export async function startServer({ port = 8788, vars = {} } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'ejd1-'));
  const env = { HUB_TOKEN: 'test-hub-token', RESEND_API_KEY: 'test-key', MAIL_API: 'http://127.0.0.1:9/mail', ...vars };
  const args = ['--yes', 'wrangler', 'pages', 'dev', 'dist', '--d1', 'DB', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', dir, '--compatibility-date', '2024-09-23', '--show-interactive-dev-session=false'];
  for (const [k, v] of Object.entries(env)) args.push('--binding', `${k}=${v}`);
  const safeEnv = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
  // Windows: ensure PATH includes system32 for cmd.exe and taskkill
  if (process.platform === 'win32' && !safeEnv.PATH.includes('System32')) {
    safeEnv.PATH = safeEnv.PATH + ';C:\\Windows\\System32';
  }
  // Windows: spawn npx with shell: true to leverage PATH resolution
  const cmd = 'npx';
  const shellArgs = args;
  const child = spawn(cmd, shellArgs, { cwd: ROOT, env: safeEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true, shell: process.platform === 'win32', windowsVerbatimArguments: true });
  // On Windows with shell: true, Node.js may emit a spurious error event about cmd.exe
  // even though the process runs fine (ENOENT for cmd.exe is harmless when shell: true).
  // We suppress this error and rely on the server startup check.
  child.on('error', (err) => {
    // The cmd.exe ENOENT is a known Node.js quirk on Windows with shell: true
    // If we get a PID, the process is actually running despite the error
    if (child.pid) {
      console.error('[HARNESS] Spawned process error (ignored, PID exists):', err.message, err.code);
    }
  });
  child.on('exit', (code, signal) => console.error('[HARNESS] Child exited:', code, signal));
  let log = ''; child.stdout.on('data', d => log += d); child.stderr.on('data', d => log += d);
  base = `http://127.0.0.1:${port}`;
  const t0 = Date.now();
  for (;;) {
    try { const r = await fetch(base + '/'); if (r.status === 200) break; } catch (e) {}
    if (Date.now() - t0 > 90e3) {
      try {
        // On Windows, use taskkill /T to kill the entire process tree reliably
        if (process.platform === 'win32') {
          try { spawn('C:\\Windows\\System32\\taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', shell: false }); } catch (e) {}
          await new Promise(r => setTimeout(r, 500));
        } else {
          try { child.kill('SIGTERM'); } catch (e) {}
          await new Promise(r => setTimeout(r, 500));
          try { child.kill('SIGKILL'); } catch (e) {}
        }
      } catch (e) {}
      throw new Error('wrangler did not start:\n' + log.slice(-3000));
    }
    await new Promise(r => setTimeout(r, 400));
  }
  browser = browser || await chromium.launch();
  return {
    url: base, dir, log: () => log,
    async stop() {
      await browser?.close(); browser = null;
      try {
        // On Windows, use taskkill /T to kill the entire process tree reliably
        if (process.platform === 'win32') {
          try { spawn('C:\\Windows\\System32\\taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', shell: false }); } catch (e) {}
          await new Promise(r => setTimeout(r, 300));
        } else {
          try { child.kill('SIGTERM'); } catch (e) {}
          await new Promise(r => setTimeout(r, 300));
          try { child.kill('SIGKILL'); } catch (e) {}
        }
      } catch (e) {}
      try { rmSync(dir, { recursive: true, force: true }) } catch (e) {}
      await new Promise(r => setTimeout(r, 200));
    }
  };
}

export async function newPage({ width = 390, height = 844, scheme = 'light', lang, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion, baseURL: base });
  if (lang) await context.addInitScript(l => { try { localStorage.setItem('ej-lang', l) } catch (e) {} }, lang);
  const page = await context.newPage(), errors = [];
  // a view transition cut short by a navigation is the browser's own note, not a fault in the page
  page.on('pageerror', e => { if (!/Transition was skipped/.test(e.message)) errors.push(e.message) });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon|net::ERR/.test(m.text())) errors.push(m.text()); });
  return { page, context, errors, close: () => context.close() };
}

// sign up through the real /account/ form
export async function signUp(page, { name = 'Aline Uwase', phone = uniquePhone(), password = 'secret123' } = {}) {
  await page.goto('/account/');
  await page.waitForSelector('[data-acct] [data-ac="signup"]');
  if (!(await page.locator('form[data-acf="signup"]').count()) || await page.locator('.ac-dual[data-mode="login"]').count()) await page.locator('[data-acct] [data-ac="signup"]:visible').first().click();
  const f = page.locator('form[data-acf="signup"]'); await f.waitFor();
  await page.waitForTimeout(400);   // the wide layout slides the sign-up pane in
  await f.locator('input[name="name"]').fill(name);
  await f.locator('input[name="phone"]').fill(phone);
  await f.locator('input[name="password"]').fill(password);
  await f.locator('.ac-go').click();
  await page.waitForURL(/\/me\//, { timeout: 15000 }).catch(() => {});
  return { name, phone, password };
}

// call the API like a phone would, carrying cookies by hand
export async function api(p, { method = 'GET', body, cookie = '', headers = {}, form } = {}) {
  const h = { ...headers }; if (cookie) h.Cookie = cookie;
  let b; if (form) b = form; else if (body !== undefined) { b = JSON.stringify(body); h['Content-Type'] = 'application/json'; }
  const r = await fetch(base + p, { method, body: b, headers: h, redirect: 'manual' });
  const text = await r.text(); let json = null; try { json = JSON.parse(text) } catch (e) {}
  const set = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  return { status: r.status, json, text, setCookie: set, location: r.headers.get('location') };
}

// a cookie header from Set-Cookie lines (name=value pairs only)
export const jar = (set, old = '') => {
  const m = new Map(old.split(/;\s*/).filter(Boolean).map(x => [x.split('=')[0], x]));
  for (const s of set) { const nv = s.split(';')[0], k = nv.split('=')[0]; if (/Max-Age=0/i.test(s) || nv.endsWith('=')) m.delete(k); else m.set(k, nv); }
  return [...m.values()].join('; ');
};

// create an account through the API and return its cookie
export async function apiAccount({ name = 'Jean Mugabo', phone = uniquePhone(), password = 'secret123' } = {}) {
  const r = await api('/api/account/signup', { method: 'POST', body: { name, phone, password } });
  return { ...r, phone, cookie: jar(r.setCookie) };
}