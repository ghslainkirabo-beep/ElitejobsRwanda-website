# My Elite (account world) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every application needs an account, and a signed-in person lives in "My Elite", a separate account world with five tabs, while signed-out visitors keep the normal website.

**Architecture:** Same Cloudflare Pages project. Server rules live in `functions/api/[[path]].js` (gate, merged applications record, journey) and `functions/_middleware.js` (signed-in redirects). The shell is a new built page `/me/` (plus `/rw/me/`, `/fr/me/`) driven by a new lazy-loaded `public/me.js`, reusing the account code already in `public/app.js`. A non-secret `ejin=1` cookie lets the first paint know someone is probably signed in; every real decision checks the HttpOnly `ejs` session.

**Tech Stack:** Vanilla JS SPA, Cloudflare Pages Functions + D1, `build.js` static build, Playwright + `node --test` for end-to-end tests against `npx wrangler pages dev`.

**Spec:** `docs/superpowers/specs/2026-11-22-account-world-design.md`

## Global Constraints
- No SMS, no phone confirmation, no lock screens: sign-up opens the account at once ("no hindrances").
- All three submissions need a session: `POST /api/urgent/apply`, `POST /api/inquire`, `POST /api/abroad/ask` → `401 {"needAccount":true}` without one.
- Never store national ID numbers, dates of birth or ID photos in the account. The merged record keeps only: kind, job id, title, reference, time.
- Journey shows office steps only for applications this account sent; other office records for the same phone are never shown.
- English, Kinyarwanda, French for every new string (`ME_T` table, same shape as `ON_T`); Kinyarwanda/French flagged for native check.
- Light/dark, widths 320–2560, 44 px targets, reduced motion, WCAG 2.2 AA, haptics via existing `buzz()`.
- No sample data in production; every count shown comes from real records.
- Preview branch only; nothing reaches `main` without the IT lead's "apply".

## Review Focus
- Session expired or deleted while `ejin=1` remains → public page shows, `ejin` is cleared, no redirect loop (test in Task 4).
- Person starts an application signed out, signs in mid-way → lands back on the same step with every answer and photo still there (test in Task 9).
- Hub title differs from the job title (multi-position urgent post: Hub shows the chosen position) → Journey still matches it (test in Task 3).
- Two people on one phone browser: A signs out, B signs in → B never sees A's journey, drafts or alerts (test in Task 8).
- Slow or offline network inside My Elite → tabs show the last loaded state and a calm offline note; Apply shows the existing offline message, never a blank screen (test in Task 6).

---

### Task 1: Test harness

**Files:**
- Create: `tests/e2e/harness.mjs`, `tests/e2e/smoke.test.mjs`
- Modify: `package.json` (add `"test": "node build.js && node --test tests/"`), `.gitignore` (add `.wrangler/`)

**Interfaces:**
- Produces: `startServer(): Promise<{url:string, stop():Promise<void>}>` (runs `npx wrangler pages dev dist --d1 DB --port 8788 --local`, waits for HTTP 200 on `/`); `newPage(opts?:{width?:number,scheme?:'light'|'dark',lang?:'en'|'rw'|'fr'}): Promise<{page, errors:string[]}>` (collects `pageerror` + console errors); `signUp(page,{name,phone,password}): Promise<void>` (through the real `/account/` form); `api(path, {method, body, cookie}): Promise<{status, json, setCookie}>`; `uniquePhone(): string` (07[2389] + 7 random digits).

- [ ] **Step 1: Write `smoke.test.mjs`:** `test('home loads without errors')` → status 200, `errors.length === 0`.
- [ ] **Step 2: Run** `npm test` → FAIL (harness missing).
- [ ] **Step 3: Implement the harness.**
- [ ] **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `test: e2e harness with local Pages + D1`.

### Task 2: Accounts open at once, `ejin` hint, gate on the three submissions, merged record

**Files:**
- Modify: `functions/api/[[path]].js` — `setup()` (new table), signup branch (~line 466), `startSession()`, logout, `me()` callers, `apply()`, `inquire()`, abroad ask (~line 149), account delete.
- Test: `tests/e2e/gate.test.mjs`

**Interfaces:**
- Produces: table `myapps (id TEXT PRIMARY KEY, uid TEXT, kind TEXT, job TEXT, title TEXT, ref TEXT, t INTEGER)` with index on `uid`; `kind ∈ 'urgent'|'abroad'|'open'|'ask'`. `recordMine(db, uid, {kind, job, title, ref}): Promise<void>`. Session cookie responses also set `ejin=1; Path=/; Secure; SameSite=Lax` with the same Max-Age (or session cookie when not kept); logout and any request with an invalid `ejs` clear it (`Max-Age=0`). Gated endpoints return `401 {"needAccount":true,"error":"Sign in to apply."}`. `abroadask` rows gain `mid`.

- [ ] **Step 1: Write tests:** `signup opens at once even when RESEND_API_KEY is set` (response has `ok:true`, no `verify`, sets `ejs` and `ejin`); `apply without session → 401 needAccount` for each of the three endpoints; `apply with session → 200 and one myapps row with the job title and ref`; `abroad ask with session stores mid`; `logout clears ejs and ejin`; `delete account removes its myapps rows`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Signup: remove the email-code branch at sign-up (email codes stay for "forgot password" only); the phone used for an application is the account's phone (ignore a different typed phone; keep existing dedupe and quota rules).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: every application needs an account; applications merge on the account`.

### Task 3: Journey merge

**Files:**
- Modify: `functions/api/[[path]].js` (new `GET /api/account/journey`; remove the `proven` lock from `/me` and stop returning Hub `apps` there)
- Test: `tests/e2e/journey.test.mjs`

**Interfaces:**
- Produces: `mergeJourney(mine: Mine[], hub: HubApp[]): JourneyItem[]` (exported for unit test) where `Mine = {kind, job, title, ref, t}`, `HubApp` = the existing `st` item shape (`p` title, `t` time, `s` step 0–4, `c` code, `end`), `JourneyItem = {kind, job, title, ref, t, step:0..4, end:boolean, code:string|null, upd:number|null}`. Match rule: normalised title equal (lower-case, trimmed, punctuation removed) or one contains the other, and `|hub.t − mine.t| ≤ 3 days`; each Hub item used once; unmatched Hub items dropped. Newest first.

- [ ] **Step 1: Write tests:** `matches by exact title within 3 days`; `matches a multi-position post by the chosen position title`; `drops a hub record not sent from this account`; `does not match the same title 10 days apart`; `endpoint returns only the signed-in account's items` (two accounts, same title).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: journey merges every application of the account with the office's steps`.

### Task 4: Signed-in redirects

**Files:**
- Modify: `functions/_middleware.js`
- Test: `tests/e2e/redirect.test.mjs`

**Interfaces:**
- Consumes: `ejin`, `ejs`, `sessions` table.
- Produces (GET only, HTML only, when `ejin=1` and the session is valid): `/`, `/index.html` → `/me/`; `/rw/` → `/rw/me/`; `/fr/` → `/fr/me/`; `/account/` (+ rw/fr) → matching `/me/`; `/jobs/ID/` → `/me/?job=ID`; `/urgent/ID/` → `/me/?urgent=ID`; `/abroad/` → `/me/?tab=for-me&where=abroad`. Requests with header `X-EJ-Sheet: 1` are never redirected. Invalid session: serve the page and clear `ejin`.

- [ ] **Step 1: Write tests:** each mapping above (302 + Location); `expired session with ejin → 200 public home and Set-Cookie clears ejin`; `X-EJ-Sheet header is not redirected`; `/guides/ is not redirected`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: signed-in visitors land in My Elite`.

### Task 5: The My Elite shell

**Files:**
- Create: `public/me.js`
- Modify: `build.js` (new `mePage()` with `pageId:'me'`, `noindex:true`, add `/me/` to the built urls so rw/fr copies exist; load `/me.${VERSION}.js` only on that page), head inline script (set `data-me="1"` on `<html>` when `document.cookie` has `ejin=1`), `public/site.css` (`html[data-me] .hd, html[data-me] .tabbar, html[data-me] .ft, html[data-me] .msg-dock {display:none}` and the shell styles), `public/app.js` (`initPage` calls `window.ME && ME.init(root)` when `data-page="me"`; sign-out from anywhere goes to `/`)
- Test: `tests/e2e/shell.test.mjs`

**Interfaces:**
- Produces: global `ME = { init(root), tab(name:'today'|'for-me'|'journey'|'alerts'|'me'), openJob(idOrUrgentId), openSheet(url) }`; routes by hash `#today` (default), `#for-me`, `#journey`, `#alerts`, `#me`; top bar (avatar initials, first name, bell with unread count, language, theme); bottom tabs on <900 px, side rail ≥900 px, glass droplet indicator, `buzz(6)` on tab change; `ME_T` strings in en/rw/fr. `openSheet(url)` fetches a public page with header `X-EJ-Sheet: 1` and shows its `<main>` in a reading sheet.

- [ ] **Step 1: Write tests:** `signed-in visit to / shows My Elite with 5 tabs and no public header/footer/tabbar`; `each tab is reachable by tap and by hash`; `sign out returns to the public home with public nav`; `rw and fr shells show translated tab names`; `no console errors at 360 and 1280, light and dark`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: My Elite shell`.

### Task 6: Today and For me

**Files:**
- Modify: `public/me.js`, `public/site.css`, `functions/api/[[path]].js` (profile key `seen` = last visit time, `abroad` = up to 5 country codes)
- Test: `tests/e2e/today.test.mjs`

**Interfaces:**
- Consumes: `onJobs(D)`, `onComplete(D)`, `matchData()`, `URG`, `jvOpen()`, `openApply()` from `app.js` (expose them on `window.EJ` if not global); `/api/account/journey`.
- Produces: Today = greeting by time of day (05–11 morning, 12–17 afternoon, else evening) in the language; "N new jobs fit you" counting matched jobs opened after `seen`; readiness ring = `onComplete` with the single next step; newest journey change; Abroad readiness when `abroad` is set. For me = matched jobs (urgent, open, Abroad) with "why it fits" chips, filter Rwanda/Abroad/All, saved jobs; tapping opens the job sheet with **Apply with my profile** (existing form, pre-filled from profile + local draft). Designed empty states for no profile / no matches. Offline: last loaded state + a calm offline note.

- [ ] **Step 1: Write tests:** `new account with no profile sees the "choose my work" empty state`; `profile with roles shows matching jobs only`; `new-jobs count uses seen and resets after visit`; `Abroad filter shows only abroad jobs`; `offline after load keeps the tab and shows the offline note` (Playwright `context.setOffline(true)`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Today and For me`.

### Task 7: Journey and Alerts

**Files:**
- Modify: `public/me.js`, `public/site.css`, `functions/api/[[path]].js` (profile key `alr` = time alerts were last read; alert toggles `al_new`, `al_step`, `al_plan`)
- Test: `tests/e2e/journey-ui.test.mjs`

**Interfaces:**
- Consumes: `GET /api/account/journey`, `/api/account/me` (quota/plan).
- Produces: Journey list newest first, each a timeline Sent → Call → Interview → Result → Placed/Closed with "last update by our team" time; living-icon success state; one celebration when a placed item is first seen. Alerts = events computed from real data newer than `alr`: new matching job, step change, plan ending in ≤7 days; unread count drives the bell; "Mark all read" sets `alr`; toggles saved to profile. Email sending is phase 2 (toggle shown, labelled "coming soon").

- [ ] **Step 1: Write tests:** `an application sent from the account appears in Journey at Sent`; `a hub step for it moves it to Interview` (seed `st` through the existing Hub endpoint with `HUB_TOKEN` set in the test env); `bell count equals unread alerts and mark-all-read clears it`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Journey and Alerts`.

### Task 8: Me

**Files:**
- Modify: `public/me.js`, `public/app.js` (reuse `acHome` profile/CV/plan/saved/delete parts as functions callable from `me.js`), `functions/api/[[path]].js` (`GET /api/account/export` → JSON of user, profile, myapps; `POST /api/account/logout-all` deletes all the account's sessions)
- Test: `tests/e2e/me.test.mjs`

**Interfaces:**
- Produces: Me = profile (onboarding steps editable + "countries I'd work in"), CV and Hub CV, plan & applications left, saved jobs, privacy (download my data, delete account), language, theme, vibration, About Elite Jobs (employers, guides, careers, contact, privacy, terms via `ME.openSheet`), sign out, sign out everywhere.

- [ ] **Step 1: Write tests:** `export returns profile and myapps and nothing else`; `sign out everywhere ends a second browser's session`; `A signs out, B signs in on the same browser: B sees only B's journey and no A drafts in My Elite`; `About Elite Jobs opens the guides page in a sheet without leaving /me/`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: Me tab, data export, sign out everywhere`.

### Task 9: Sign in to apply (signed-out visitors) and the Google button

**Files:**
- Modify: `public/app.js` (Apply / Send / "Message us" / Abroad ask: when not signed in, open an auth sheet using the existing `acAuth` forms instead of the form's submit; on success reload into `/me/?resume=<draft key>` which reopens the same form and step from the existing draft store `KEEP`), `functions/api/[[path]].js` (`/api/account/cfg` returns `google:boolean`)
- Test: `tests/e2e/apply-gate.test.mjs`

**Interfaces:**
- Consumes: `KEEP` drafts, `uaKey()`, `openApply()`, `/api/account/cfg`.
- Produces: auth sheet with Sign in · Create account · **Continue with Google** (always visible; when `google:false` it opens "Google sign-in is coming soon. Use your phone number for now." in all three languages).

- [ ] **Step 1: Write tests:** `signed-out Apply opens the auth sheet, not the server error`; `after creating an account mid-application the same step reopens with every typed answer and attached photo`; `Google button visible; with google:false shows the coming-soon sheet`; `Abroad ask while signed out asks to sign in first`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: sign in to apply, draft kept; Google button ready`.

### Task 10: Privacy text, translations, full matrix, preview

**Files:**
- Modify: `build.js` privacy page (applications merged on the account: what is kept, how long, export, delete), `ME_T` rw/fr review list in `docs/superpowers/plans/2026-11-22-account-world-translations.md`
- Test: `tests/e2e/matrix.test.mjs`

- [ ] **Step 1: Write `matrix.test.mjs`:** every tab × widths 320, 390, 768, 1280, 1920 × light/dark × en/rw/fr × reduced-motion on/off → no console errors, `scrollWidth ≤ innerWidth`, every button ≥ 44 px tall.
- [ ] **Step 2: Run** → fix what fails → PASS.
- [ ] **Step 3: Push branch `account-world`; open the Cloudflare preview; screenshots of each tab on phone and laptop, light and dark, sent to the IT lead.**
- [ ] **Step 4: Commit** `docs: privacy page and translations for My Elite`.
