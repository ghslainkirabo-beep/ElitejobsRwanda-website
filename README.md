# elitejobsrwanda.com

The Elite Jobs Rwanda website: fast, installable (PWA), app-like (SPA) and readable by Google (SEO).

## What's where
| File | What it is |
|---|---|
| `data/jobs.json` | The open jobs. Add, edit or remove a job here (later the Hub will do it for you). Set `"open": false` to hide one. |
| `data/site.json` | Company name, phone and WhatsApp numbers, email, social links, job areas. |
| `public/` | Styles (`site.css`), the app layer (`app.js`), logo, icons, font. |
| `src/sw.js` | The offline/installable engine (service worker). |
| `build.js` | Turns the data into real pages in `dist/` (one page per job, sitemap, manifest…). |
| `tools/make-assets.py` | Re-draws the app icons and the link-sharing picture if the logo changes. |

## Build it yourself
```
node build.js        # creates the dist/ folder — that's the website
```

## Hosting (Cloudflare Pages)
- Build command: `node build.js`
- Output folder: `dist`
- Every push to GitHub rebuilds and publishes the site in about a minute.
- `dist/_headers` sets security and caching headers on Cloudflare.

## Languages
English is the main language. Kinyarwanda and French are in `public/app.js` (the `T` list).
**Have a native speaker check the Kinyarwanda and French before launch.**

## Features
- **Spotlight search**: search button, Ctrl/⌘ K or "/" searches every job and page.
- **Saved jobs ♥**: kept on the visitor's device, listed at /saved/.
- **Where a job can lead**: career map built from each job's `next` roles in `data/jobs.json`.
- **Job pages**: a typical day (`day`), a tickable "Before you apply" list (`bring`), Share, Save.
- **Employer request builder** (/employers/): roles and numbers → a ready WhatsApp or email message.

## Coming next (step 2)
Jobs published straight from the Elitejobs Hub, online applications with CV upload,
application tracking, interview booking and employer requests.

## Urgent hiring (live from the Hub)
`functions/api/[[path]].js` is the website's small back-end (Cloudflare Pages Functions + a D1 database):
- Public: live urgent jobs, flyer images, and the 3-chapter application (3 photos, made smaller on the phone).
- Hub only (secret `HUB_TOKEN`): publish/remove urgent jobs, collect applications. Once the Hub has an
  application, it's deleted here, photos included.
- Setup in Cloudflare: create a D1 database, bind it to this Pages project as `DB`, and add the
  secret `HUB_TOKEN` (the same one goes into the Hub). Until then the urgent section simply stays hidden.
