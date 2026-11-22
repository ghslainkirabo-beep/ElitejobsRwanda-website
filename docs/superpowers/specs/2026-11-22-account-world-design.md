# My Elite — the account world (design)

Date: 22 Nov 2026 · Owner: IT lead, Elite Jobs Rwanda · Status: waiting for approval

## Why
The boss's rule: **every application needs an account** — urgent jobs, open jobs and Abroad, no exceptions.
The IT lead's vision: the public website is for exploring; **signing in means "I want to apply and hear what's new in hiring, in Rwanda and abroad."** So the signed-in experience must be its own world — private, personal, enjoyable — not the public site with a login. It must beat kozi.rw (see `claude/kozi-catalog.md` in the project) on honesty, languages, Abroad and delight, and work with **zero errors**.

## Goals
1. No application of any kind reaches us without a signed-in account (enforced on the server, not only in the page).
2. Signed in = you live in **My Elite**: a separate shell with its own header and five tabs; none of the public pages (Home, Jobs, Employers, Guides, Careers…) or their navigation.
3. The site remembers you: while signed in, opening elitejobsrwanda.com goes straight to My Elite. Signing out returns to the normal website.
4. One profile reused everywhere: applying never asks again for what the account already knows.
5. Flagship quality: our-skill design, motion and haptics standards; English, Kinyarwanda, French; light/dark; every width 320–2560; reduced motion; WCAG 2.2 AA.

## Non-goals (this round)
- SMS codes (dropped by the IT lead). WhatsApp alerts. Payments. Employer accounts. Ratings/reviews. Hub changes beyond reading `mid` it already receives.

## Anti-goals (failure even if it "works")
- A person loses what they typed because they had to sign in mid-application.
- A shared job link opens to a dead end for a signed-in person.
- Anything shown in My Elite that isn't real (fake counts, fake trends, invented matches). Sample data never appears in production.
- A signed-in person can't find how to sign out, or sign-out leaves them half in the account world.

## Constraints (from the code today)
- Cloudflare Pages + Functions + D1; SPA (`public/app.js`), pages built by `build.js`; middleware in `functions/_middleware.js`.
- Accounts exist: phone + password (PBKDF2), session cookie `ejs` (HttpOnly, 60 days with "keep me signed in", else browser session/12 h), Google sign-in coded but switched off until `GOOGLE_CLIENT_ID/SECRET` are set (≈ 2 weeks), email codes via Resend when `RESEND_API_KEY` is set, SMS stays off.
- Existing account pieces to reuse, not rewrite: onboarding steps (fields, roles, where/when, about), "jobs for you" matching (`onJobs`, `match.json`), profile completeness, applications with steps (`/api/account/me`), plan/quota, CV + Hub CV, saved jobs, delete account, drafts kept on the phone.
- Three application endpoints: `POST /api/urgent/apply` (urgent + Abroad jobs), `POST /api/inquire` (open jobs, 4 chapters, also "Message us"), `POST /api/abroad/ask` (Abroad "tell us where").

## Approaches considered
- **A. Separate route `/me/` with its own shell inside the same SPA (chosen).** Public pages stay as they are; when signed in, the middleware sends `/` (and `/rw/`, `/fr/`) to `/me/`, and the SPA swaps to the My Elite shell. Reuses all account code, one deploy, no second app. Trade-off: app.js grows; mitigated by lazy-loading a `me.js` bundle only for signed-in people.
- B. A separate app on `me.elitejobsrwanda.com`. Cleanest separation, but a second project, cookies across subdomains, two deploys — slower for a two-person team.
- C. Keep one site and just hide public nav when signed in. Cheapest, but it isn't "a different world" — rejected by the vision.

## Design

### 1. Who is signed in (first paint, no flash)
- Besides the HttpOnly `ejs`, the server sets a non-secret hint cookie `ejin=1` (same lifetime, not HttpOnly) on sign-in and clears it on sign-out / expired session. It only says "probably signed in"; every real decision checks `ejs` on the server.
- Middleware: GET `/`, `/rw/`, `/fr/` with `ejin=1` and a valid session → 302 to `/me/` (keeping the language). Invalid session → clear `ejin`, serve the public page.

### 2. The shell (My Elite)
- Own top bar: avatar + first name, notifications bell with count, language, light/dark. No public menu, no footer, no Rwanda|Abroad switch (Abroad lives inside "For me" as a filter).
- Own bottom tab bar on phones (side rail on tablets/laptops): **Today · For me · Journey · Alerts · Me**, glass droplet indicator, haptic tick on change. Hash routes `/me/#today` etc.
- Its own look: same brand tokens, calmer personal surfaces (bento tiles on wide screens), the living icons, one orchestrated arrival on first open of the day.
- Any public URL opened while signed in:
  - job links (`/jobs/ID/`, `/p/NAME`, `/j/ID`, `/urgent/ID/`) → `/me/` with that job open as a sheet (apply from there);
  - `/abroad/` → `/me/#for-me` with the Abroad filter;
  - `/account/` → `/me/`;
  - everything else public (employers, guides, careers, contact, privacy, terms) → still reachable from **Me → About Elite Jobs** links, opened in a reading sheet so the person never leaves the world. Privacy/terms always reachable (legal).
- Sign out (Me tab, and in the avatar menu) → clears session + `ejin` → public home.

### 3. Tabs (phase 1)
- **Today**: greeting by name and time of day in the chosen language; "N new jobs fit you since your last visit" (real count from matching, last visit stored per account); profile readiness ring with the single most useful next step; the newest application step change; Abroad readiness if Abroad countries were chosen. Empty states are designed, never blank.
- **For me**: matched jobs only (urgent, open, Abroad), each with "why it fits" chips from the profile (work, area, shift) and what is still to verify; filters Rwanda / Abroad / all; open a job as a sheet → **Apply with my profile**: the form opens already filled from the profile and from this person's last application on this phone (drafts already kept locally), shows exactly what will be sent, then sends. Phase 1 does **not** store national ID numbers, dates of birth or ID photos in the account (sensitive under Law 058/2021); they are asked in the form as today. Saved jobs live here.
- **Journey**: every application as a parcel-style timeline. **Sent** and **Seen by our team** come from a new light record the website keeps per account for each submission (job title, job id, date, reference, the time the Hub collected it) — never the photos, ID or answers. The office's steps (Call → Interview → Result → Placed / Closed) come from `/api/account/me` once the number is confirmed, matched by reference where the Hub sends it, otherwise by job title and date. The record lives as long as the account, is included in "download my data" and deleted with the account; the privacy page is updated to say so. Placed = one small celebration.
- **Alerts**: an in-app list built only from real events: new matching job, step change (confirmed accounts), plan ending. Read/unread, "mark all read". Settings: which alerts, email on/off (email sending is phase 2).
- **Me**: profile (the existing onboarding steps, editable, plus "countries I'd work in" for Abroad), CV and Hub CV (the document vault with expiry dates is phase 2), plan & applications left, saved jobs, privacy (download my data, delete account — Law 058/2021), language, theme, vibration, About Elite Jobs (public pages in a sheet), sign out.

### 4. Every application needs an account
- Covered: all three endpoints — urgent/Abroad job applications, open-job applications (including the "Message us" button, which opens that same application form), and the Abroad "tell us where" requests (the IT lead: "every application, no matter what"). Phone and email contact details stay public for anyone. `mid` is added to Abroad requests too, for the Hub to use later.
- Server: the three endpoints return `401 {needAccount:true}` without a valid session. The application is always tagged with the account (`mid`) and the account's phone. Existing duplicate and quota rules stay.
- Page: signed-out visitors still browse and read jobs. Tapping Apply / Send opens a sign-in sheet (sign in · create account · Continue with Google). After success the person lands back in the same form/step with the draft intact, now inside My Elite.
- Phone: the account's phone is used for the application (shown, not retyped). Applying "for someone else" is not offered (one person, one record).

### 5. Sign-in and sign-up
- Phone + password stays the main path. "Keep me signed in" stays (default on).
- **Continue with Google** is always shown, finished design. While Google isn't configured it opens a small sheet: "Google sign-in is coming soon. Use your phone number for now." Once the two Cloudflare secrets are set it works with no code change.
- Forgot password: email code via Resend when the account has an email; otherwise "visit or call our office" (today's behaviour).
- Security: passwords already use PBKDF2 at 100,000 iterations (the Workers maximum); keep rate limits; add "sign out everywhere" in Me.

### 5b. Phone ownership without SMS (proposed, waiting for the IT lead's yes)
- An account opens at once on its phone number (as today) and can apply. It is marked **unconfirmed** until our team confirms the number on the first call: the Hub sets it confirmed (the existing "proven" flag), or the office gives the existing one-time office code.
- Until confirmed, Journey shows what the person sent from this account (below) but not the office's step records for that number, because those could belong to the real owner.
- **Number already taken by someone else:** the real owner calls or visits the office; staff check the national ID and move the number to the right person (Hub action, logged in Activity). The page says so plainly when sign-up finds the number taken.

### 6. Quality bar ("zero errors")
- End-to-end tests (Playwright) against a local Pages + D1 run: sign up, sign in, keep-me-signed-in redirect, each of the three applications gated and sent from inside My Elite, draft survives sign-in, shared job link while signed in, sign out back to public, Google-not-configured sheet, every tab at 360 and 1280 px, light/dark, three languages, reduced motion, no console errors.
- Preview branch + Cloudflare preview link first; live only after "apply".

## Phases
1. **This build:** sections 1–6.
2. Email alerts (needs a scheduled sender: a small Cloudflare Worker with a cron trigger, or the Hub), hiring trends on Today from our own job data, Ask-Elite assistant (honest, "I don't know").
3. Google switched on (secrets only), earned badges (ID seen, references called, placed) with consent, private two-way ratings after placement, WhatsApp alerts.

## Left to the builder
File layout of `me.js`, exact copy in three languages (native-speaker check before launch), test harness details, migration of the `users`/`sessions` tables for `last_seen` and alert read-state.
