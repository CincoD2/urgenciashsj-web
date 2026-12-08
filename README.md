This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## 404 Tracking + Email Summary

This project includes an automatic broken-link report flow:

- Every rendered `404` page sends a tracking event to `/api/track-404`.
- Events are stored in Prisma model `BrokenLinkHit`.
- Vercel Cron calls `/api/cron/404-summary`:
  - Daily: last 24 hours.
  - Weekly: last 7 days.
- The route sends an email with top broken paths and top referrers.

## Outbound External Link Tracking

External links clicked by users are tracked through `/out`:

- A client-side interceptor rewrites external clicks to `/out?to=...&from=...`.
- `/out` checks the destination URL (`HEAD`, fallback `GET`) and stores:
  - `statusCode`
  - `isError` (true for 4xx/5xx or request failures)
  - `targetUrl`, `finalUrl`, `sourcePath`
- Then the user is redirected to the destination URL.

Cron summaries:

- `GET /api/cron/external-link-summary?period=daily`
- `GET /api/cron/external-link-summary?period=weekly`

Both send an email to `BROKEN_LINK_REPORT_TO` with top failing external URLs.

### Required environment variables

- `BROKEN_LINK_REPORT_TO`: destination email(s), comma-separated if needed.
- `BROKEN_LINK_CRON_SECRET`: shared secret for manual cron runs (optional for Vercel Cron, required for manual requests).
- Existing SMTP vars are reused:
  - `SMTP_HOST`
  - `SMTP_PORT`
  - `SMTP_USER`
  - `SMTP_PASS`
  - `CONTACT_FROM_EMAIL` (optional; fallback to `SMTP_USER`)

### Manual trigger

Run daily report manually:

`GET /api/cron/404-summary?period=daily&secret=YOUR_BROKEN_LINK_CRON_SECRET`

Run weekly report manually:

`GET /api/cron/404-summary?period=weekly&secret=YOUR_BROKEN_LINK_CRON_SECRET`

Run external links daily report manually:

`GET /api/cron/external-link-summary?period=daily&secret=YOUR_BROKEN_LINK_CRON_SECRET`

Run external links weekly report manually:

`GET /api/cron/external-link-summary?period=weekly&secret=YOUR_BROKEN_LINK_CRON_SECRET`

## Getting Started

### Turno rodado 2027

`/horarios` includes an annual rota section under the 2027 monthly PDFs, even
when no monthly 2027 files have been published. Assets are in
`public/horarios/2027`: the approved PDF, six individual ICS files.

Run `python3 scripts/generate-turno-2027.py` to regenerate the ICS files
(Python 3.9+ with Europe/Madrid timezone data). The script verifies the weekly
offset, holiday staffing, the March 25 exception and daylight-saving changes.
The approved PDF is maintained separately; any future rota edits must also be
reflected in the PDF before publishing.

`POST /api/horarios/2027/mail` sends the selected group as an attachment using
the existing `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and optional
`CONTACT_FROM_EMAIL` configuration. It accepts only a single destination,
checks the request origin and limits requests per IP in the existing in-memory
rate limiter (per server instance). If reCAPTCHA is configured, use both
`NEXT_PUBLIC_RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY`; the action is
`turno_2027_mail`. No mailing-list or database record is created for recipients.
Without SMTP, downloads remain available and the form reports unavailability.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Salvany Quiz

The only navigation entry is the card in `/guardia`, which opens
`/guardia/salvany-quiz` in another tab. The game has its own responsive layout,
optional full screen, shared-device games for 2–6 teams and individual practice
(10, 20, 50 or unlimited specialty-filtered questions). The home page displays `>6000`.
Area symbols come from `public/img/salvany-quiz/areas`.

In challenge mode the server-controlled roulette chooses an unearned area.
The area is revealed only when the animation stops; players can then start the
questions or spin again. Spinning does not issue questions or update question
history; the separate `begin` action issues the first question. The home page
shows an area explorer with hover/focus/touch topic cards and the logo at its
center. Badge geometry uses regular flat-top hexagons.
The same team answers random questions in that area until it either gets six
consecutive answers right (earning the badge and returning to the roulette) or
misses/times out (resetting the streak and passing the turn). Correct answers
always retain the turn, including after earning a badge. Topics cannot be
chosen in challenge mode. Practice accepts exactly one player at the API level. Unlimited practice stores
`rounds: null` and continues until manually ended; it shows question progress
without team or turn labels.
A confirmation dialog can end either mode early, saving its final state on the
server and returning to the game home screen. The current game ID is cleared
from local storage; question history is preserved and unanswered solutions are
not revealed.
Games use rules version 2; games created under the earlier rules must restart,
while anonymous question history is retained.

Apply the Prisma migration before importing the bank. `DATABASE_URL` (runtime
and importer) and `DIRECT_URL` (migrations, when configured) must address the same
database/branch. Check this before running `npm run migrate:deploy`.

Validate a semicolon-delimited CSV and the relative image paths beside it:

```bash
npm run quiz:import -- /absolute/path/preguntas.csv
npm run quiz:import -- /absolute/path/preguntas.csv --apply
npm run test:quiz
```

The importer needs Node 22.18+ and is idempotent. It excludes annulled or invalid
questions and missing required images, normalizes reserve-question specialties,
and identifies questions by year and prompt (some exams have unnumbered rows).
It prints the validation summary before writing; inspect it first. It writes
only to `QuizQuestion` and `QuizImage`, and disables source questions removed by
a later import. Keep CSVs and original image folders outside `public` and git.

All question text, correct answers and image bytes remain in PostgreSQL. The
API sends only the current question; answers are revealed after submission or
timeout. Image access requires the anonymous browser cookie and the current
game/question. No user account is required. The HttpOnly cookie persists for a
year; local storage remembers only the game ID. Each question issuance increments
a per-browser history counter, and selection randomly breaks ties among the
least-seen eligible questions, excluding the current game's questions until a
pool is exhausted. Clearing cookies starts a new anonymous history.

The optional 45-second deadline is stored and enforced on the server. Reloading,
minimizing the question or reopening the tab does not reset it. PostgreSQL rate
buckets limit requests across instances (120/minute and 2,400 question-issuing
requests/day per IP). These controls deter bulk harvesting; displayed questions
can still be copied. Deploy behind a proxy that supplies a trusted client-IP
header (Vercel does); do not expose an origin that trusts arbitrary IP headers.

### Salvany Quiz search visibility

The game page is indexable and included in `/sitemap.xml`. SEO titles, descriptions,
relevant search terms and visible FAQ text are centralized in
`src/lib/salvany/seo.ts`. The initial server-rendered HTML includes the game
information, canonical URL, Spanish metadata and WebPage/WebApplication/
LearningResource/BreadcrumbList JSON-LD. The generated `opengraph-image` route
provides a 1200×630 PNG for link previews. No question-bank data appears in these
resources; game API responses and exam images retain `noindex` and `no-store`.
The internal search entry points to the game's card in Guardia.

Deploy these changes to make the new SEO public. Afterwards the canonical game
URL can be submitted through the site's verified Google Search Console or Bing
Webmaster Tools property. No automatic indexing request or search-engine
verification has been configured by this change; indexing and ranking depend on
the search engines. Do not add fabricated ratings to the structured data.
