# Christ Vision Ministries Global — Website

MERN-stack website for **Christ Vision Ministries Global** (christvisionministries.org).

| Part | Stack | Hosting | Status |
|---|---|---|---|
| `server/` | Node 22, Express 5, MongoDB (Mongoose 8), JWT + bcrypt, Multer + sharp + Cloudinary, Stripe, Resend | Render | **Built and tested** |
| `client/` | React 19 + Vite + React Router 7 + Axios; plain CSS transcribed from the design; motion ported from the design's own Web Animations code | Netlify | **Built and tested** — public site (19 pages + 8 ministry pages) and admin dashboard |
| `design/` | Approved Claude Design export (CVM Homepage, Design Direction, emblem) | — | Source of truth, kept unmodified |

> **Styling note.** The brief allowed "Tailwind CSS or the existing styling system". The design is specified as exact inline CSS values (clamp() sizes, letter-spacing, easing), so the client uses one plain stylesheet that transcribes those values 1:1 rather than Tailwind or Framer Motion/GSAP. The design's animations are Web Animations API code, ported directly (`client/src/motion/motion.js`). No extra UI or animation libraries are needed.


## Architecture (updated 24 Nov 2026)

**All static website content and images live in the frontend. The backend handles only functional features.**

| Lives in the frontend (`client/`) — no API calls | Served by the backend (`server/`) |
|---|---|
| All page copy: About, Vision & Mission, Leadership, ministries, VisionKids, VEM, Liberia and Massachusetts — `src/content/pages.js`, `ministries.js`, `leaders.js` | Contact form → MongoDB + Resend emails |
| Brand, contact details, service times, BoxCast and YouTube links, social links — `src/content/site.js` | Prayer requests → MongoDB (private) + Resend |
| Navigation, footer and URLs — `src/components/nav.js`, `src/content/paths.js` | Donations: Stripe Checkout, verified webhooks, payment records, receipts |
| All 18 photographs and the logo — `public/images/photos/` (AVIF + WebP), `src/assets/` | Admin sign-in (JWT) for the inbox, donations and events |
| Photo credits — generated from `src/content/photos.js` | Events and registrations, and site announcements (dynamic; pages show an empty state if the API is unreachable) |
| Media page videos and categories — `src/content/videos.js`; photo gallery — `src/content/gallery.js` | |
| SEO tags, `sitemap.xml`, redirects — built from the same content files (`scripts/postbuild.mjs`) | |

The website renders fully with the API switched off (a browser test verifies this). Static pages call only `/api/events` and `/api/announcements`; another browser test fails if any page calls a content endpoint.

**Kept but no longer used by the website.** These API endpoints and models were left in place on purpose, and their tests still pass:
- `/api/settings`, `/pages`, `/ministries`, `/ministry-groups`, `/leaders`, `/gallery`, `/credits`, `/sitemap.xml`;
- the admin content CRUD routes, Cloudinary media uploads (still used for event images) and the YouTube sync (`YOUTUBE_SYNC_HOURS=0`).

They can be deleted later if you're sure they won't be needed. The admin dashboard no longer has screens for them. The Cloudinary photo-import script has been removed, because static photos must not go to Cloudinary.

### Performance (24 Nov 2026)
- **Images:** all photos are local AVIF and WebP files at 640, 1280, 1920 and 2400 px, served through `<picture>`. Every image declares its width and height, so the layout doesn't shift.
- **Hero:** loads eagerly with `fetchpriority="high"` and is preloaded in the homepage HTML. Everything below the fold lazy-loads.
- **Ministries index:** loads the active photo first and the other seven when the visitor interacts or the browser is idle.
- **Fonts:** self-hosted variable fonts (3 files, 112 KB, cached for a year). Cormorant and Hanken are preloaded, with no Google Fonts requests.
- **JavaScript:** every route is code-split, and the admin is a separate bundle. Axios loads on the first API call, so it's off the critical path. The static content needs no API calls.
- **Heavy media loads only on request:** YouTube players start when the visitor presses play, and Google Maps loads only when the visitor clicks "Show map".
- **Caching on Netlify:** `/assets/*` and `/fonts/*` are immutable for a year; `/images/*` for a week, revalidated after.
- **Lighthouse (simulated mobile 4G):**

  | Page | Performance | Accessibility | Best practices | SEO |
  |---|---|---|---|---|
  | Home | 88–89 | 97–100 | 100 | 100 |
  | Women Ministry | 88 | 100 | 100 | 100 |
  | Media | 91 | 100 | 100 | 100 |

  Layout shift is 0.00, blocking time is 0–10 ms, and pages weigh 384–468 KB.
  - The local preview server doesn't compress files, so Netlify should score a little higher.
  - LCP (about 3.5 s) is the hero headline. It's mostly render delay from the approved intro animation plus client rendering. Pre-rendering pages to HTML at build time would be the next step if needed.
  - The homepage accessibility score varies between 97 and 100 depending on when Lighthouse samples the gold button during its fade-in. The finished button contrast is about 9:1.

### Language
All website text uses US English, for example "inquiry", "programs", "licenses", "color", "canceled" and "organization". A unit test fails if British spellings reappear. Stored status values such as `cancelled` are unchanged; only the displayed text is affected.

### Updating website content
| To change… | Edit | Then |
|---|---|---|
| Page text | `client/src/content/pages.js` | commit → Netlify rebuilds |
| A ministry (copy, coordinators, schedule, homepage blurb) | `client/src/content/ministries.js` | commit |
| Leaders (add a portrait: `photo: '/images/leaders/<file>.webp'`, file in `public/images/leaders/`) | `client/src/content/leaders.js` | commit |
| Contact details, service times (fill `time` once confirmed), social links | `client/src/content/site.js` | commit |
| Videos (add `{ id, title, category, publishedAt }`; ID = unique key) | `client/src/content/videos.js` | commit |
| A photograph | replace `client/assets-src/photos/<key>.webp`, update `src/content/photos.js` (alt, focus, credit, size) | `cd client && npm run photos`, commit |
| Gallery photos | add files to `public/images/gallery/` and entries to `src/content/gallery.js` | commit |

Headings use `\n` for a line break and `*text*` for the design's italic accent. Only confirmed facts should be added. Draft copy goes in comments, which are never shipped.
---

## 1. Project structure

```
christvisionministries/
├── README.md
├── render.yaml                  Render Blueprint for the API
├── design/                      Approved Claude Design export (unmodified)
├── client/
│   ├── index.html · vite.config.js · netlify.toml · playwright.config.js · .env.example
│   ├── public/                  favicons, manifest, social image (derived from the emblem)
│   ├── scripts/                 build-assets.mjs (emblem → WebP/icons), postbuild.mjs (per-route SEO HTML, _redirects, robots.txt)
│   ├── src/
│   │   ├── main.jsx · App.jsx   router (all paths from server/config/sitePaths.js)
│   │   ├── styles/site.css      design system, transcribed from the approved design
│   │   ├── motion/              loader, hero line-reveal, Ken Burns, light sweep, scroll reveals, parallax
│   │   ├── lib/                 api (Axios), settings, useApi cache, seed fallbacks, SEO, text markup
│   │   ├── components/          Header, Footer, Loader, PageHero, ImageSlot, PrayerContactPanel, MinistriesIndex…
│   │   ├── sections/            the nine homepage sections from the design
│   │   ├── pages/               every public page
│   │   ├── data/imageSlots.js   the design's image spaces (ids, subjects, ratios)
│   │   └── admin/               dashboard: auth, generic resource editor, inbox, donations, settings, image slots…
│   ├── tests/                   Vitest + Testing Library component tests
│   └── e2e/                     Playwright specs (real stack, local Chrome) + stack.sh + shoot.mjs
└── server/
    ├── server.js                Entry point: env validation → DB → HTTP, graceful shutdown
    ├── app.js                   Express app (helmet, CORS, rate limits, routes, errors)
    ├── .env.example             Every environment variable, documented
    ├── config/
    │   ├── env.js               zod-validated env; production refuses to boot without secrets
    │   ├── db.js                Mongoose connection handling
    │   ├── roles.js             Role → permission map
    │   └── sitePaths.js         Public URL map (SEO-document URLs), ministry groups, legacy redirects
    ├── models/                  AdminUser, SiteSettings, Page, Ministry, Leader, Event,
    │                            EventRegistration, GalleryItem, Announcement, Media,
    │                            PrayerRequest, ContactMessage, Donation, RecurringDonation,
    │                            ProcessedWebhookEvent
    ├── controllers/             public, auth, admin, donation (+ webhook), crud.factory
    ├── routes/                  public.routes, auth.routes, admin.routes
    ├── middleware/              auth (JWT/RBAC), validate (zod), rateLimiters, spam (honeypot),
    │                            upload (multer), errorHandler
    ├── services/                email (Resend), stripe, donation (checkout + webhook logic),
    │                            image (sharp normalisation), cloudinary (storage + delivery URLs)
    ├── templates/emails/        Branded HTML email templates (brand.js holds colour tokens)
    ├── utils/                   ApiError, schemas (zod), merge, escape/CSV, slugify, format
    ├── scripts/                 seed.js + seedData.js, createAdmin.js, previewEmails.js
    └── tests/                   node:test + supertest + mongodb-memory-server (70 tests)
```

---

## 2. Installation and local development

Requirements: Node 20.11+ (22 recommended) and a MongoDB (Atlas, or a local `mongod`).

```bash
cd server
npm install
cp .env.example .env            # then fill in values (see §3)
npm run seed                    # verified church content (safe to re-run)
npm run create-admin -- --email you@example.org --name "Your Name" --role superadmin
npm run dev                     # http://localhost:5050  (auto-restarts on change)
```

| Command | What it does |
|---|---|
| `npm run dev` | API with file watching, loads `.env` |
| `npm start` | Production start (no watcher) |
| `npm test` | Full test suite (real MongoDB in memory) |
| `npm run seed` / `npm run seed -- --force` | Insert missing seed content / overwrite seeded docs |
| `npm run create-admin -- --email … [--role editor\|admin\|superadmin] [--reset]` | Create an admin or reset a password |
| `npm run email:preview` | Render every email template to `server/email-previews/*.html` |

Then the website, in a second terminal:

```bash
cd client
npm install
npm run dev                     # http://localhost:5173  (proxies /api → localhost:5050)
# admin dashboard: http://localhost:5173/admin/
```

| Client command | What it does |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Production build + per-route SEO HTML, `_redirects`, `robots.txt` |
| `npm test` | Vitest component tests |
| `npm run e2e:stack` | Boots a throwaway mongod + seeded API (:5050) + built site (:4173) |
| `npm run test:e2e` | Playwright end-to-end suite against that stack (uses your installed Chrome) |
| `npm run assets` | Regenerate emblem WebPs/favicons from the design's `cvm-emblem.png` |

> macOS uses port 5000 for AirPlay, so the API defaults to **5050** locally.

Without Stripe, Resend or Cloudinary keys in development, the API still runs. Giving and image-upload endpoints return **503 "not configured"**, and emails are skipped and logged. Nothing pretends to succeed.

---

## 3. Environment variables

Commented templates: [`server/.env.example`](server/.env.example) (API) and [`client/.env.example`](client/.env.example) (website). The exact value for each variable, per environment, is in **§8f Deployment checklist**.

**Three environments, never sharing credentials or data:**

| | Local | Staging | Production |
|---|---|---|---|
| API (Render) | `npm run dev` | `cvm-api-staging` (branch `staging`, auto-deploy) | `cvm-api` (branch `main`, **manual deploy**) |
| Website (Netlify) | `npm run dev` | branch deploy of `staging` (noindex) | production context (`main`) |
| `NODE_ENV` / `APP_ENV` | `development` / — | `production` / `staging` | `production` / `production` |
| Stripe | test keys | **test keys only** | **live keys only** |
| MongoDB database | local or `cvm-dev` | `cvm-staging` | `cvm` |
| Admin alerts | you | you | church office |

**The API refuses to boot on an unsafe combination** (`server/config/env.js`, covered by tests):
- `NODE_ENV=production` without `APP_ENV=staging|production`;
- a Stripe **test** key (`sk_test_`/`rk_test_`) on production, or a **live** key on staging;
- a staging database whose name lacks `staging`, a production database named like `…staging/test/dev`, or a URI with no database name (MongoDB would silently use `test`);
- any `CLIENT_URL`, `API_PUBLIC_URL` or `CORS_ORIGINS` entry that isn't public `https`;
- `EMAIL_FROM` on Resend's `resend.dev` test domain in production;
- any missing Stripe, Resend or admin-alert setting, or only some of the three Cloudinary variables.

In addition, the webhook ignores any Stripe event whose mode (live/test) doesn't match the key. **The website build fails** in Netlify's production context if `VITE_API_URL` is missing, isn't `https`, or points at a staging or local API. Every non-production deploy is served `noindex`.

---

## 4. MongoDB Atlas setup

1. Create a free M0 cluster (or larger) at cloud.mongodb.com, in region **AWS us-east-1** to sit close to Render Virginia.
2. **Database Access** → add a user with *Read and write to any database*, using a long generated password.
3. **Network Access**: Render's outbound IPs are listed on the service's *Connect → Outbound* tab. Add those, or use `0.0.0.0/0` if you accept relying on the password alone.
4. **Connect → Drivers** → copy the URI, insert the password, and add the database name: `…mongodb.net/cvm?retryWrites=true&w=majority`.
5. Set `MONGODB_URI`, then run `npm run seed` and `npm run create-admin` once, either locally against Atlas or from a Render Shell.

**Two databases, two users.** Create separate database users for `cvm` (production) and `cvm-staging` (staging), each with *readWrite* on **its own database only** (Atlas → Database Access → *Specific privileges*). Then a staging credential can never touch production data, even by mistake.

**Backups:** the free M0 tier has **no backups**. Before live donations, move production to a tier with backups (Flex or M10+) and confirm a snapshot exists. Donation records are financial records.

**Indexes:** the unique indexes make one gift one record (`requestId`, `stripe.checkoutSessionId`, `stripe.paymentIntentId`, `stripe.invoiceId`) and make webhook processing idempotent (`ProcessedWebhookEvent.eventId`). Mongoose creates missing indexes on start, and the server logs `[db] index build failed …` if one can't be built (for example a unique index blocked by duplicate data). To check them yourself, without changing anything:
```bash
cd server && MONGODB_URI='<atlas uri>' npm run db:indexes             # report only
cd server && MONGODB_URI='<atlas uri>' npm run db:indexes -- --apply  # create missing (never drops)
```
The script prints only the host and database name, never the URI. It exits with code 2 if anything is missing. "Extra" indexes are reported, never dropped.

---

## 5. Resend (email) setup

1. Create an account at resend.com → **Domains → Add domain** `christvisionministries.org`.
2. Add the DNS records Resend shows (SPF, DKIM and optionally DMARC) at your DNS provider, then wait for **Verified**.
3. **API Keys → Create** with *Sending access* only → `RESEND_API_KEY`. Use one key per environment (staging and production) so either can be revoked alone.
4. Set `EMAIL_FROM="Christ Vision Ministries Global <noreply@christvisionministries.org>"`, `EMAIL_REPLY_TO`, and `ADMIN_NOTIFY_EMAILS`.
5. Run `npm run email:preview` to review all templates in a browser.
6. **Real delivery check** (sends 9 `[TEST]` emails to **one** address you choose, polls Resend until each is *delivered*, and writes nothing to the database):
   ```bash
   cd server && npm run verify:email -- --to you@yourdomain.org
   ```
   With a *full access* key, it also confirms that the `EMAIL_FROM` domain shows **verified** in Resend. A sending-only key skips that check and says so. Then open the emails in Gmail, Outlook and Apple Mail.

**Sender-domain requirements:**
- `EMAIL_FROM` must be an address on a domain that shows *Verified* in Resend, with SPF and DKIM published.
- Add DMARC (`v=DMARC1; p=none; rua=mailto:…`) to improve inbox placement.
- `onboarding@resend.dev` only delivers to the Resend account owner, so it's acceptable for a first staging test only. Production refuses it.

| Email | Sent to | When |
|---|---|---|
| Prayer request confirmation | Requester (if they gave an email) | On submit |
| New prayer request alert | `ADMIN_NOTIFY_EMAILS` | On submit. **Contains no prayer content**, only a dashboard link |
| Contact confirmation | Sender | On submit |
| New contact alert | `ADMIN_NOTIFY_EMAILS` (Reply-To = sender) | On submit |
| Donation receipt | Donor | When the webhook confirms payment (one-time, or the first monthly payment) |
| Monthly donation confirmation | Donor | Each successful renewal |
| Monthly payment failed | Donor | Once per failed invoice |
| New donation alert | `ADMIN_NOTIFY_EMAILS` | When the webhook confirms payment |
| Event registration confirmation | Registrant | On registration |

Email sending is idempotent: a Resend `idempotencyKey` is sent per record. If Resend is down, the submission is still saved and the dashboard shows `confirmationEmailSent: false`. **Donation emails never affect the payment.** A gift is committed as paid first. Receipts and admin alerts are sent afterwards in the background, with a 10 s timeout, and retried by a sweeper (30 s after start, then every 5 min, up to 5 tries). This is covered by the tests for an email outage, slow email, and sweeper recovery.

---

## 5b. Cloudinary (OPTIONAL: event photos only)

**Is it needed?** Only if admins will attach photos to events. Every website photograph is a static frontend file (`client/public/images/photos/`) and never touches Cloudinary. Without the three `CLOUDINARY_*` variables, the API boots normally. Event-image upload shows *"Image uploads are not configured"* (503), and events still publish without a photo. Set all three or none.

1. Create a free account at cloudinary.com. The free tier is enough for a church site.
2. **Console → Settings → API Keys**: copy the *Cloud name*, *API key* and *API secret* into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Use `CLOUDINARY_FOLDER=cvm-dev` locally so test images stay separate from `cvm` in production.
3. Optional hardening: under **Settings → Security**, enable *Strict transformations* and allow only `c_limit,f_auto,q_auto` and `c_limit,f_auto,q_auto,w_480/960/1600`. This stops anyone generating arbitrary transformations against your quota.

**How uploads work:** an admin uploads through the dashboard to `POST /api/admin/media` (multipart field `image`, plus `alt`). The server rejects anything that isn't a real JPEG/PNG/WebP/AVIF/HEIC/GIF under 8 MB. **sharp** auto-rotates the image, caps it at 2400 px wide and re-encodes it as high-quality WebP, which **strips EXIF and GPS data** before anything leaves the server. The result is uploaded to Cloudinary under `cvm/YYYY/MM/<name>-<random>`.

The response contains an `image` object (`url`, `alt`, `width`, `height`, `variants[]`, `mediaId`) to paste straight into any content field, such as a leader's `photo`, an event's `image` or a gallery item's `image`. Variants are Cloudinary transformation URLs at 480/960/1600 px and the original width, with `f_auto,q_auto`, so browsers receive AVIF or WebP automatically and the frontend can build a `srcset`. Deleting a media item removes it from Cloudinary first and invalidates the CDN cache. If Cloudinary fails, the record is kept so nothing is orphaned.

---

## 6. Stripe (donations) setup

**How it works:** the donate page posts the amount, frequency and donor details to `POST /api/donations/checkout`. The server validates the amount, creates a *pending* Donation and a Stripe Checkout Session, and returns its URL. After payment, Stripe redirects to `/donate/success?session_id=…`, and the page calls `GET /api/donations/session/:id`. **Payment is only marked successful by a signature-verified webhook**, or by a server-to-Stripe lookup of the session. The redirect itself is never trusted.

### Test mode, step by step (staging — never live keys, never real money)
1. **Keys.** Stripe Dashboard → switch to **Test mode** → *Developers → API keys* → reveal the **test** secret key (`sk_test_…`). You can also create a *restricted* test key (`rk_test_…`) with write access to Checkout Sessions, Subscriptions and Invoices, and read access to Invoice Payments. Paste it straight into Render → `cvm-api-staging` → Environment → `STRIPE_SECRET_KEY`. Never put a key in chat, email or the repo.
2. **Webhook endpoint (test mode).** *Developers → Webhooks → Add endpoint*:
   - **URL:** `<STAGING_API_ORIGIN>/api/webhooks/stripe`
   - **API version:** `2026-11-18.endive`
   - **Events:** the nine listed under *Production* below.

   Copy its **signing secret** (`whsec_…`) → `STRIPE_WEBHOOK_SECRET` on `cvm-api-staging`, then let Render redeploy.
3. **Configuration check** (read-only: creates nothing and charges nothing; refuses live keys):
   ```bash
   cd server && STRIPE_SECRET_KEY=sk_test_… API_PUBLIC_URL=<STAGING_API_ORIGIN> npm run verify:stripe
   ```
   It confirms the key is test mode and that the endpoint exists, is enabled, has all 9 events and uses the right API version.
4. **Hosted Checkout, end to end** (real Stripe test Checkout in Chrome; aborts before typing anything unless the session ID is `cs_test_…`):
   ```bash
   cd client && CVM_ADMIN_EMAIL=… CVM_ADMIN_PASSWORD=… node e2e/stripe-checkout.staging.mjs \
     --site https://staging--<netlify-site>.netlify.app --api <STAGING_API_ORIGIN> --email you@yourdomain.org
   ```
   It runs four gifts: a one-time success (4242), a refresh of the success page, a declined card (…0002), a donor cancel, and a monthly success. It then checks, through the API and admin API, that each has exactly one record with the right status, the recurring link, `environment: staging`, Stripe `test`, 0 needing review, 0 unsent receipts, and that the receipt was handed to Resend. Screenshots go to `client/test-results/stripe-staging/`. Afterwards, confirm the receipt and the monthly confirmation in your inbox. Then, in Stripe → Webhooks, check that every delivery returned 2xx.
   *Stripe's Checkout page is Stripe's markup. If a selector stops matching, the script stops with a message and a screenshot. Finish that scenario by hand using the table below.*
5. **By hand:** resend one event (*Webhooks → event → Resend*) to prove duplicates are ignored. Refund the one-time gift and one monthly payment (*Payments → Refund*, full and partial) and check the admin. For a monthly **renewal**, advance the test subscription (for example, reset its billing cycle in the test Dashboard), or wait a month. `stripe trigger invoice.paid` creates fixture objects this website didn't create, and those are correctly ignored.
6. **Local alternative:** `stripe listen --forward-to localhost:5050/api/webhooks/stripe` prints a `whsec_…` for `server/.env`. Then use `npm run verify:stripe -- --local`.
7. **Test-mode checklist** (only ever with `sk_test_…`; never real money):
   | Scenario | How | Expect in MongoDB (`donations`) / admin |
   |---|---|---|
   | One-time success | `4242 4242 4242 4242` | one record, `status: paid`, `paidAt` set, one receipt + one admin alert |
   | Declined card | `4000 0000 0000 0002` | Checkout shows the decline; donor can retry on the same page; if they never pay, the record stays `pending` until the session expires (24 h), then `expired` |
   | Async failure | only if a delayed bank-debit method is enabled: use Stripe's failing test bank account for it | `failed`, `failureReason` set, no receipt |
   | Donor cancels | Click "Back" on Checkout | returns to `/donate/?cancelled=1…`; record becomes `canceled` immediately |
   | Duplicate webhook | Stripe Dashboard → Webhooks → event → **Resend** | a `webhook.duplicate` log line; HTTP 200, still one record, still one receipt |
   | Double-click / two tabs | Press *Give* twice quickly | same `requestId` → one record, one Stripe session |
   | Refresh the thank-you page | reload `/donate/success/?session_id=…` repeatedly | status shown each time; nothing changes in the database |
   | Monthly | choose *Monthly* and pay; for a renewal, advance the test subscription (step 5) | one `recurringdonations` row (`active`), one `paid` record per invoice |
   | Refund (full) | refund a one-time gift **and** a monthly payment in the test Dashboard | `refunded`, `refundedCents` = amount, `refundedAt` set; monthly total recomputed; subscription stays as it was |
   | Refund (partial) | refund part of a gift | stays `paid`, badge *partly refunded*, `refundedCents` set; admin totals are net of refunds; CSV has a *Refunded* column |
   Check *Admin → Dashboard → Payment health*: **Needs review** and **Unsent receipts** should both be 0.

### Production (live) — only after staging passes, and only by you
1. In **live mode**: **Developers → Webhooks → Add endpoint**: `https://<cvm-api domain>/api/webhooks/stripe`.
   - **API version:** choose **`2026-11-18.endive`**, the version pinned by the installed `stripe` SDK. The invoice handler reads `invoice.parent.subscription_details`, which only exists on recent API versions.
   - **Events:**
     `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`
2. Copy the endpoint's **signing secret** → `STRIPE_WEBHOOK_SECRET` on `cvm-api` (production only).
3. Set `STRIPE_SECRET_KEY=sk_live_…` on `cvm-api`. The server refuses a test key there. A **restricted key** (`rk_live_…`) works and is recommended. It needs **write** access to Checkout Sessions and Subscriptions, and **read** access to Invoices and Invoice Payments (used to match refunds of monthly payments).
4. Under **Settings → Public details / Branding**, set the church name, logo and colors shown on Stripe Checkout.
5. **Go-live check (your decision, real money):** make one small live donation, check it appears as **paid** with a receipt, then refund it and check it shows **refunded**. Nobody has done this yet. I never use live keys or real money.

**Donation integrity (audited 25 Nov 2026):**
- **One gift = one record.** The donate page sends a random `requestId` (UUID) that is reused if the visitor double-clicks, refreshes or retries the *same* gift. A unique index on `requestId` plus Stripe's idempotency key `checkout-<donationId>` mean concurrent or repeated submits produce one Donation and one Checkout Session. A reused `requestId` with a different amount is refused (409).
- **Atomic state changes.** Every transition is a single conditional `findOneAndUpdate` (e.g. *pending → paid* only if not already paid/refunded), so duplicate, concurrent or out-of-order webhooks can't double-count, send two receipts, or downgrade a paid gift to failed/expired.
- **No mixing of donors.** Webhooks resolve the record by `metadata.donationId` **and** check it matches the session ID; a mismatch is refused. If Stripe reports an amount or currency different from the record, the gift is held as `needsReview` instead of being marked paid.
- **Recovery.** A verified CVM session with no matching record (e.g. a crash between Stripe and MongoDB) is recreated from Stripe's data and flagged `recoveredFromStripe`.
- **Emails never block or undo payments.** Receipts and admin alerts are sent after the payment is committed, in the background, with a 10 s timeout and Resend idempotency keys. Failures are recorded on the donation (`emails.*`) and retried by a sweeper every 5 minutes (max 5 tries). Claims make this safe on several instances.
- **Monthly totals** are recomputed from paid records rather than incremented, so retries can't inflate them.
- **Refunds** (`charge.refunded`) match one-time gifts by PaymentIntent, and monthly payments through Stripe's InvoicePayment link (PaymentIntent → invoice → record). Since API 2025-03 a Charge no longer carries its invoice. Full refunds set `refunded`. Partial refunds keep `paid` and record `refundedCents`, and totals are net of refunds. Replays and out-of-order events converge, because `amount_refunded` is cumulative. A refund that arrives before its invoice was recorded fails with a 500, so Stripe retries it later instead of the refund being lost. A refund never reactivates a lapsed subscription.
- **Logs** are JSON lines with IDs and event types only — never card data, keys, or donor messages.

**Safeguards:** amounts are validated on the server (integer cents, min/max, known fund); client-sent status, currency or totals are ignored. Stripe calls use idempotency keys. Webhook signatures are verified against the raw body. Each event is claimed once in the `ProcessedWebhookEvent` ledger, and the claim is released if a handler fails so Stripe retries. A donation moves to `paid` only once, so receipts are never duplicated. Events that this website didn't create (no `metadata.source=cvm-website`) are ignored.

**Cancelling monthly gifts:** donors ask the church, and an admin presses *Cancel* in the dashboard (`POST /api/admin/donations/recurring/:id/cancel`). If you'd prefer donors to self-serve, Stripe's no-code [customer portal link](https://docs.stripe.com/customer-management/activate-no-code-customer-portal) can be added to the receipt email.

---

## 7. Admin accounts and roles

Create the first account with `npm run create-admin -- --email … --role superadmin`. The script prompts for the password with hidden input, or reads `ADMIN_PASSWORD`. It never takes the password as an argument. Further accounts are created in the dashboard under **Users**.

| Role | Can do |
|---|---|
| `editor` | Events and announcements |
| `admin` | Editor permissions **plus** prayer requests, contact messages, event registrations, donations (view, export CSV, cancel monthly) and giving settings (preset amounts and funds) |
| `superadmin` | Admin permissions **plus** managing admin users |

Security: passwords are hashed with bcrypt (cost 12) and must be at least 12 characters with upper case, lower case and a number. An account locks for 15 minutes after 5 failed sign-ins, and login is IP rate-limited. Tokens are JWT HS256 bearer tokens (8 h). Logout, a password change, a role change or deactivation revokes existing tokens immediately. The last active superadmin can't be demoted or deleted.

---

## 8. Deployment (staging first, then production)

**Rule:** every change, especially payment code, goes to **staging** first and is verified there with Stripe **test** mode. Production deploys only by hand, after that verification and with CI green.

### 8.1 One-time setup
1. `git init`, commit, and push to GitHub with two branches: `main` (production) and `staging`. `.github/workflows/ci.yml` runs the backend tests, the frontend tests, the build and `npm audit` on every push.
2. **Render → New → Blueprint** → this repo. `render.yaml` creates both services:
   - `cvm-api`: Starter plan (always on), branch `main`, **auto-deploy off**, `APP_ENV=production`;
   - `cvm-api-staging`: free plan (sleeps when idle), branch `staging`, auto-deploy, `APP_ENV=staging`.

   Fill in every `sync: false` variable **separately for each service** (§8f). Both use `/health` as the health check.
3. **Netlify → Import from Git** → base directory `client`. Under *Build & deploy → Branches*, add **`staging`** as a branch deploy. Under *Environment variables*, set `VITE_API_URL` with **different values per context**: production → `cvm-api`, branch deploys and deploy previews → `cvm-api-staging`. `VITE_SITE_ENV` comes from `netlify.toml`.
4. **Atlas:** create the two databases and users (§4).
5. **Stripe:** create the test-mode endpoint for staging and, later, the live-mode endpoint for production (§6).

### 8.2 Every release
1. Merge to `staging` → Render and Netlify deploy staging automatically.
2. On staging, run the verification in §6 (*Test-mode checklist* and `stripe-checkout.staging.mjs`) and §5 (`verify:email`). Check *Admin → Dashboard → Payment health*: environment `staging`, Stripe `test`, 0 needing review, 0 unsent receipts.
3. Merge `staging` → `main`. Netlify deploys the production site. On Render, open `cvm-api` → **Manual Deploy → Deploy latest commit**.
4. Check `https://<api>/health`, then *Payment health* on production (environment `production`, Stripe `live`).

**Data safety:** deploys never modify or delete data. Indexes are only ever added. `npm run seed` is idempotent and doesn't overwrite admin edits, but run it only once per new database. Never point a staging service at the production database (the name check blocks the obvious mistake).

### Frontend details
- The build writes `dist/_redirects`: legacy 301s (`/projects/ → /ministries/`, `/volunteer/ → /leadership/`) and the SPA fallback. It also writes a static `sitemap.xml` and a `robots.txt` (`Disallow: /` on non-production deploys).
- It also writes `dist/_headers` with the **Content-Security-Policy** (`client/scripts/security-headers.mjs`):
  - `script-src 'self'`; no inline scripts and no eval;
  - styles from `'self'`, plus inline style attributes used by the design's animation code;
  - images from `'self'`, YouTube thumbnails and Cloudinary event photos;
  - frames from YouTube (privacy-enhanced and standard), BoxCast and Google Maps;
  - `connect-src 'self' <VITE_API_URL origin>`;
  - `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests`.

  Stripe Checkout is a full-page redirect and Stripe.js isn't loaded, so Stripe needs no CSP source. A browser test enforces this exact policy on every page and exercises YouTube, Maps, forms and the API. A negative control confirmed that the test catches a blocked source.
- Other headers are in `netlify.toml`: HSTS, nosniff, frame-deny, a strict referrer policy and permissions policy, immutable `/assets/*`, and `noindex` for `/admin/*`.
- **Custom domain:** add `christvisionministries.org` and `www` in Netlify. On `cvm-api`, set `CLIENT_URL=https://christvisionministries.org` and `CORS_ORIGINS=https://christvisionministries.org,https://www.christvisionministries.org`.

**SEO in production:** every known route is emitted as its own `index.html` with that page's title, description, canonical URL and Open Graph tags (from `client/src/content/`), so crawlers and social previews get correct metadata without running JavaScript. Event pages are client-rendered.

---

## 8b. Site URLs (from the SEO document)

The canonical URL map is in [`server/config/sitePaths.js`](server/config/sitePaths.js). The sitemap, canonical tags, CTA links, email links and Stripe return URLs all use it, and the frontend router will too.

| Page | URL | Page | URL |
|---|---|---|---|
| Home | `/` | Evangelism | `/evangelism/` |
| About Us | `/about/` | Men's Fellowship | `/men-ministry/` |
| Vision & Mission | `/vision-mission/` | Women's Fellowship | `/women-ministry/` |
| Leadership | `/leadership/` | Children's Ministry | `/childrens-ministry/` |
| Our Ministries | `/ministries/` | **Worship & Praise** (hub) | `/worship-and-praise/` |
| Liberia Branch | `/liberia-branch/` | ↳ Music Ministry | `/music-ministry/` |
| Vision Education Mission | `/vision-education-mission/` | ↳ Praise Dance Ministry | `/praise-dance-ministry/` |
| Events / event | `/events/`, `/events/<slug>/` | Media Ministry | `/media-ministry/` |
| Media / Gallery | `/gallery/` | Usher Ministry | `/usher-ministry/` |
| Live Worship | `/live/` | Prayer Requests | `/prayer-requests/` |
| Contact | `/contact/` | Donate / thank you | `/donate/`, `/donate/success/` |

URLs come from the SEO document where it gives one: Home, About, Ministries, the eight ministry pages, Liberia Branch, Leadership and Contact. The rest follow the same lowercase, trailing-slash style. The gallery is at `/gallery/` so it isn't confused with the Media Ministry page. Ministry pages sit at the site root, so the API **rejects ministry slugs that would clash with a site page** (`about`, `events`, `donate`, `admin` and so on).

**Worship & Praise:** Music and Praise Dance remain separate ministries with their own pages. Each has `group: "worship-and-praise"`. The hub page is served by `GET /api/ministry-groups/worship-and-praise`, which returns the hub label, URL, editable page copy and both ministries. Each ministry's own response also includes its `group`, for breadcrumbs.

---

## 8c. Design implementation

**Source of truth:** `design/homepage-prototype-directions/project/CVM Homepage.dc.html` (Cathedral hero, as recommended in `CVM Design Direction.dc.html`). The emblem is the supplied `assets/cvm-emblem.png`, only resized to WebP and favicons and never altered.

**Homepage:** all nine design sections in order (Hero · About · Mission & Vision · Ministries index · Global Presence · Leadership · Vision Education Mission · Worship & Events · Prayer & Contact) plus the footer, the opening loader, and the floating pill navigation with its full-screen menu below 1180 px. Fidelity was checked by rendering the design file and the build side by side in Chrome at 1440 px and 390 px. Page height is 12,046 px for the design and 12,076 px for the build, and the hero, panels and grids align to the pixel. The only differences are the content decisions below.

**Motion (ported 1:1):** loader (emblem, name, gold rule; first homepage load), masked-line headline reveal, staggered fades, 16 s Ken Burns, drifting gold light sweep, clip-path image reveals, rule draws, fade-ups, parallax, the ministries index hover swap, and live clocks in Global Presence. One easing, `cubic-bezier(.2,.7,.1,1)`. Everything is off under `prefers-reduced-motion`, and content is always visible without JavaScript.

**Inner pages** reuse the same system: a deep-purple chapter hero with gold eyebrow and masked serif headline with italic accent, ivory/white chapters, arch frames, hairline index rows, one gold button per view, and the same form panel.

**Image spaces:** the design's 11 site-level image spaces (Admin → *Image slots*), the 8 ministry photos (on each ministry) and the leader portraits (on each leader) all render the design's placeholder until an admin uploads an approved church photograph. No stock, generated or assumed photos of people are used anywhere, and the two photos shared in chat are **not** used because the people in them haven't been identified.

### Content decisions applied (church instructions, 24 Nov 2026)

| Topic | Implementation |
|---|---|
| Sunday times (MA 9:30 AM, Liberia 10:00 AM) | Stored but **not published**: the public API blanks unconfirmed times and the site shows "Time TBA" or "Time to be announced". Admin → Settings → tick *Confirmed* to publish |
| Leadership | Apostle S. Melvin Waplo = **Pastor**; Evelyn Makor = **Mother Evelyn, Mother of the Church**; Rev. James P. Kandakai **not added**; unconfirmed leaders are never returned by the public API |
| Mission scripture and wording | **Matthew 25:34–40**, SEO-document vision and mission wording (homepage section is editable) |
| Children's Ministry | Public name **VisionKids**; 252 Kids reference removed until confirmed |
| Online worship | **YouTube** = sermons/recordings (hero, Watch Online, Media); **BoxCast** = live (Live page, footer). Facebook/Instagram hidden until links are added in Settings |
| Ministry descriptions | Homepage uses the design's one-liners as **draft copy**, flagged in Admin → Ministries and in the dashboard checklist; ministry pages use the SEO copy; SEO "suggested draft" copy (Women, Music, Media) is **withheld** ("More details coming soon") until approved |
| Prayer form | "Submit anonymously" replaces the confidentiality checkbox. It uses the API's anonymous mode (name and phone discarded server-side); all requests are private to admins |
| Events | Only admin-published events; empty state "No upcoming events scheduled. Please check back soon." |
| Address | 231 Main Street, Cherry Valley, MA 01611 only |

---

## 8d. Photography, video and live streaming

### Photographs (frontend files)
- The 19 photographs are stored in the frontend as responsive **AVIF + WebP** files at 640, 1280, 1920 and 2400 px (`client/public/images/photos/`, 134 files, 15 MB).
- They're generated by `npm run photos` from the masters in `client/assets-src/photos/`, which are already cropped and have EXIF/GPS data stripped.
- Each image space renders a `<picture>`, so the browser picks the format and size. Pages show the design's purple grade and keep each photo's focal point. Nothing is uploaded to Cloudinary.
- Sources: two frames from CVM's own YouTube services (channel logo cropped out) and 16 openly licensed Wikimedia Commons photographs (CC0, CC BY, CC BY-SA). Every human subject is Black/African, in African church, school and community settings. There are no AI-generated people, and no stand-ins for named leaders.
- The full list, with author, licence and source link, is in `client/src/content/photos.js`, and it's published at **`/photo-credits/`** (footer link), as CC BY and BY-SA require.
- **Leadership portrait:** Pastor Moses Z. Makor's genuine photograph, supplied and identified by the church, is the `lead-makor` photo on the Home, Leadership and Liberia pages. It's cropped to the 3:4 arch with the camera date stamp removed.
- **Still placeholders:** portraits of Apostle S. Melvin Waplo and Pst. Augustine F. Hallie, until genuine photos are supplied. Mother Evelyn Makor has no separate portrait space in the design.

### Videos (frontend data, YouTube embeds)
- `client/src/content/videos.js` lists **21 videos**, keyed by YouTube ID:
  - **The six chosen by the church**, shown first, with the first one featured. Their titles are YouTube's own, verified via oEmbed; all six are on the official CVM channel. Video 4's YouTube title is the placeholder "My Video", so it shows as "Watch Video 4". No dates are shown, because they couldn't be verified without scraping YouTube.
  - **The 15 most recent channel uploads**, from YouTube's public feed, with their published titles and dates.
- Thumbnails come from YouTube (`i.ytimg.com`). The player is the privacy-enhanced `youtube-nocookie.com` embed, which loads only when a visitor presses play.
- The page has category filters, "Load more" and a pop-up player.

### Live worship (BoxCast)
Live services stay on BoxCast (`https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy`). It's linked from the Media page's *Watch Live* band, the Media hero, the homepage "Every Sunday" row, the Live page and the footer. YouTube is used for recordings only.

---

## 8e. Backend wake-up (Render free plan)

Render's free web services spin down after about 15 minutes without traffic; the next request waits for a cold start (often 30–60 s). To hide most of that wait, the public site sends **one** background `GET /api/health` after the page has finished loading and gone idle (`client/src/lib/wakeBackend.js`):
- never blocks rendering, and the site works normally if the request fails;
- at most once per browser every 10 minutes (shared across tabs via `localStorage`), one request in flight, a 60 s timeout for cold starts, and one retry after 15 s — no polling;
- not run on `/admin` pages; the endpoint does no auth or database work and is `Cache-Control: no-store`.

**Limits:** this only warms the API for the visitor who triggered it. It does **not** keep a free instance awake permanently, and a donor who goes straight to *Give* within seconds of a cold instance may still wait. For donations and Stripe webhooks to be fast all the time, use Render's **Starter** plan (always on), which `render.yaml` already specifies. Don't use an external pinger to defeat the free plan's sleep.

---

## 8f. Deployment checklist

Legend: 🔑 needs your credentials or account · ✋ needs your manual approval or action · ⚙️ already set by `render.yaml` / `netlify.toml`.

### API: Render (`cvm-api-staging` and `cvm-api`, set separately)
| Variable | Staging value | Production value | Where it comes from | |
|---|---|---|---|---|
| `NODE_ENV` | `production` | `production` | `render.yaml` | ⚙️ |
| `APP_ENV` | `staging` | `production` | `render.yaml` | ⚙️ |
| `NODE_VERSION`, `TRUST_PROXY`, `DONATION_*`, `JWT_EXPIRES_IN`, `EMAIL_TIMEOUT_MS`, `CLOUDINARY_FOLDER` | defaults | defaults | `render.yaml` | ⚙️ |
| `JWT_SECRET` | generated | generated (different) | Render `generateValue` | ⚙️ |
| `MONGODB_URI` | `mongodb+srv://<staging-user>:<pw>@<cluster>/cvm-staging?retryWrites=true&w=majority` | `…<prod-user>:<pw>@<cluster>/cvm?retryWrites=true&w=majority` | Atlas → Database → Connect → Drivers (separate users, §4) | 🔑 |
| `CLIENT_URL` | `https://staging--<site>.netlify.app` | `https://christvisionministries.org` | Netlify site URL / your domain | ✋ |
| `CORS_ORIGINS` | same as `CLIENT_URL` | `https://christvisionministries.org,https://www.christvisionministries.org` | your domains | ✋ |
| `API_PUBLIC_URL` | `<STAGING_API_ORIGIN>` | `<PRODUCTION_API_ORIGIN>` (or `https://api.christvisionministries.org`) | Render service URL | ✋ |
| `STRIPE_SECRET_KEY` | `sk_test_…` / `rk_test_…` | `sk_live_…` / `rk_live_…` | Stripe → Developers → API keys (test / live mode) | 🔑 |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` of the **test** endpoint | `whsec_…` of the **live** endpoint | Stripe → Developers → Webhooks → endpoint → Signing secret | 🔑 |
| `RESEND_API_KEY` | `re_…` (staging key) | `re_…` (production key) | Resend → API Keys (*Sending access*) | 🔑 |
| `EMAIL_FROM` | `CVM Staging <staging@christvisionministries.org>` | `Christ Vision Ministries Global <noreply@christvisionministries.org>` | a Resend-**verified** domain | 🔑✋ |
| `EMAIL_REPLY_TO` | your address | `info@christvisionministries.org` | church | ✋ |
| `ADMIN_NOTIFY_EMAILS` | **your** inbox | church office address(es) | church | ✋ |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | optional | optional (event photos only) | Cloudinary → Settings → API Keys | 🔑 optional |

### Website: Netlify
`<PRODUCTION_API_ORIGIN>` and `<STAGING_API_ORIGIN>` are the URLs Render shows under each service name (*Render → cvm-api / cvm-api-staging*), for example `https://something.onrender.com`. Render adds a random suffix when a name is already taken, so copy them; don't type them from memory. Use the **origin only**: `https`, no trailing `/api` and no path. The build checks all of this. Vite bakes the value in at build time, as does the CSP `connect-src`, so after changing it **trigger a new deploy**.

| Variable | Production context | Branch deploy (`staging`) + deploy previews | Where it comes from | |
|---|---|---|---|---|
| `VITE_API_URL` | `<PRODUCTION_API_ORIGIN>` | `<STAGING_API_ORIGIN>` | Render service URLs (Netlify UI → per-context values) | ✋ |
| `VITE_SITE_URL` | `https://christvisionministries.org` | same | your domain | ✋ |
| `VITE_SITE_ENV` | `production` | `staging` | `netlify.toml` | ⚙️ |

### Tasks
| # | Task | Who |
|---|---|---|
| 1 | Create the GitHub repo; push `main` and `staging` | ✋ you |
| 2 | Atlas: cluster with backups for production; users and databases `cvm` and `cvm-staging`; network access | 🔑 you |
| 3 | Render Blueprint; enter the staging variables above | 🔑 you |
| 4 | Netlify site; branch deploy `staging`; per-context `VITE_API_URL` | ✋ you |
| 5 | Resend: verify `christvisionministries.org` (SPF/DKIM DNS); create the staging key | 🔑 you (DNS access) |
| 6 | Stripe **test** mode: key and webhook endpoint for staging (§6 steps 1–2) | 🔑 you |
| 7 | `npm run seed` and `npm run create-admin` against **staging** | you, or me once the staging URI is in `server/.env` |
| 8 | Run `verify:stripe`, `stripe-checkout.staging.mjs`, `verify:email` and the §6 checklist on staging | me or you, once steps 3–7 are done |
| 9 | Approve the move to production | ✋ you |
| 10 | Production variables (live Stripe key and live webhook, production Resend key, office emails) | 🔑 you |
| 11 | Seed and create admin on **production** (new, empty database only); `npm run db:indexes` | ✋ you |
| 12 | Render `cvm-api` → **Manual Deploy**; Netlify production deploy; custom domains and DNS | ✋ you |
| 13 | Go-live check: one small live gift and refund (real money) | ✋ you only |

---

## 9. API reference (summary)

**Public**
| Method & path | Purpose |
|---|---|
| `GET /health`, `GET /api/health` | Lightweight liveness/wake-up check: `status`, `uptimeSeconds`, `time`. No auth, no database, no configuration details |
| `GET /api/settings` | Brand, contact, service times (with `confirmed` flags), live stream, social links, footer |
| `GET /api/pages/:slug` | Editable page content (published, visible sections in order) |
| `GET /api/ministries[?group=]`, `GET /api/ministries/:slug` | Ministries with their `path` (detail includes group, leaders and upcoming events) |
| `GET /api/ministry-groups/:slug` | Hub page (e.g. `worship-and-praise`) with its ministries |
| `GET /api/leaders[?group=pastor]` | Leadership |
| `GET /api/events[?when=upcoming\|past&featured=true&page=]`, `GET /api/events/:slug` | Events (+ registration state) |
| `POST /api/events/:slug/register` | Event registration (capacity-aware) |
| `GET /api/gallery[?type=photo\|video&category=&album=&featured=&page=]` | Gallery and videos (videos newest first, with category counts) |
| `GET /api/credits` | Photo attribution for credited images in use |
| `GET /api/announcements` | Currently active announcements |
| `POST /api/prayer-requests` | Prayer request (anonymous allowed) |
| `POST /api/contact` | Contact form |
| `GET /api/donations/config` | Presets, limits, funds, and whether giving is enabled |
| `POST /api/donations/checkout` | Creates a Stripe Checkout Session |
| `GET /api/donations/session/:sessionId` | Status for the thank-you page |
| `POST /api/donations/:id/cancel` | Marks a pending gift `canceled` when the donor leaves Checkout (requires the per-donation token from the cancel URL; also expires the Stripe session) |
| `POST /api/webhooks/stripe` | Stripe webhooks (raw body, signature verified) |
| `GET /sitemap.xml` | Dynamic sitemap |

Public forms must include a hidden, empty `website` field (honeypot) and may send `formStartedAt` (ms timestamp). Limits are per IP and configurable: `FORM_RATE_LIMIT_PER_HOUR` (default 30) and `API_RATE_LIMIT_PER_15MIN` (default 3000). The defaults are generous because a whole congregation on church Wi-Fi shares one IP address.

**Auth:** `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/change-password`

**Admin** (`Authorization: Bearer <token>`): `GET /api/admin/dashboard` · `GET /api/admin/system` (environment, database, Stripe mode, email/images configured, donations needing review, unsent receipts; requires `donations:read`) · full CRUD (`GET` list with `?q=&page=&limit=&sort=&status=…`, `GET/:id`, `POST`, `PATCH/:id`, `DELETE/:id`) for `pages`, `ministries`, `leaders`, `events`, `gallery`, `announcements` · `POST /media` (multipart field `image`, plus `alt`; uploads to Cloudinary), `GET /media`, `PATCH/DELETE /media/:id` · `GET/PUT /settings` · `prayer-requests` and `contacts` (list/get/patch status and notes/delete) · `events/:id/registrations[?format=csv]` · `donations` (list, `/:id`, `/export.csv`, `/recurring`, `/recurring/:id/cancel`) · `users` (superadmin).

`PATCH` is a deep merge: `{ "social": { "facebook": "…" } }` changes only that field. Arrays are replaced whole.

---

## 10. Content: verified vs. unconfirmed

`npm run seed` loads **only** facts from the client brief and the *Website Content & SEO Copy* document (Wayback snapshot, 22 April 2026). Nothing is invented:

- **No events** are seeded, because no dates are known.
- **No leader photos** are seeded. Leaders have empty photos until the church supplies real, identified photographs.
- **No testimonials** exist in the data model's seed.
- Anything unknown is stored empty with `confirmed: false`. Copy the SEO document marked as a *suggested draft* (Women, Music, Media) is stored with `copyConfirmed: false`.

The admin dashboard's **Needs confirmation** list currently shows 24 items:
- service times (Sunday worship Massachusetts and Liberia, Bible study)
- the design's homepage blurbs for all eight ministries (draft copy)
- coordinators for Evangelism, Music and Media
- schedules for Women, Children's, Men (next Brunch 4 Brothers), Music, Media, Usher and Evangelism
- draft copy for Women, Music and Media
- photos for all 10 leaders
- the Liberia branch address, the VEM programme details, and the Worship & Praise hub intro

The **public API strips unconfirmed values** (times, schedules, unconfirmed coordinators and leaders, draft page copy), so they can't leak through the site or the API. The site shows "to be announced" wording instead.

---

## 11. Testing report

**Latest totals (25 Nov 2026, homepage first-visit fix): backend 112/112 · client components 30/30 · end-to-end browser 79/79 · `npm audit --omit=dev` 0 vulnerabilities in both packages.**

**Homepage first-visit fix:** the scroll-reveal system (`client/src/motion/motion.js` → `startReveal`) wasn't restartable. React StrictMode in development runs effects start → stop → start. The first start tagged every block `data-watched`, the stop disconnected that observer, and the second start skipped every tagged block. So on a first visit, about 50 homepage blocks stayed at opacity 0 until navigating away re-rendered them. Each run now tracks its own watched elements and removes `motion-ok` when it stops. Regression tests:
- `client/tests/reveal.test.jsx` renders the real homepage in StrictMode with motion on, and fails on the old code;
- `client/e2e/homepage-first-visit.spec.js` runs with motion **enabled** (the rest of the suite uses reduced motion) for: first visit on desktop and phone; hard refresh and repeated refreshes; backend unavailable; backend hanging (cold start); a slow connection; navigating away and back. Against a dev server, it fails on the old code (55 blocks hidden) and passes with the fix.

The staging-readiness round added:
- **Backend:** 6 refund-reconciliation tests (renewal and first monthly payment matched through InvoicePayment; totals recomputed; no reactivation; partial refunds netted out of admin totals and CSV; an early refund retried rather than lost; foreign refunds ignored), 6 environment-safety tests (APP_ENV required; live and test keys locked to their environment; database-name separation; https only; no resend.dev in production; Cloudinary all-or-nothing), and a webhook live/test mode-mismatch test.
- **Client:** CSP builder and Netlify deploy-context guard tests.
- **Browser:** the exact generated CSP enforced on all pages, plus YouTube, Maps, a form submit and the admin sign-in, with zero violations. A negative control showed the test catches a blocked source.

The backend/payments audit (25 Nov 2026) added `server/tests/donations-concurrency.test.js` (18 tests) and `health.test.js`. They use real signed webhooks against a real MongoDB with only Stripe's outbound API faked:
- 25 concurrent checkouts, and 25 concurrent payments with duplicate and out-of-order webhooks;
- four identical events at once; six simultaneous submits with one `requestId` (one record, one Stripe session); a reused `requestId` with a different amount is refused;
- retry after a Stripe outage; client-sent status and currency ignored;
- donor cancel (token required) and Stripe expiry; a late failed or expired event never downgrades a paid gift;
- amount mismatch held for review; session mismatch refused; recovery of a missing record;
- an email outage followed by the sweeper; a slow email never delays the webhook;
- thank-you page refresh; concurrent monthly renewals;
- `/health` works with the database down and leaks nothing.

In the browser, two tests check that the homepage wakes the API once in the background, that the cooldown prevents repeats, and that the site works when the wake-up fails. Vitest covers the wake-up logic. The audit also found and fixed a real race in `SiteSettings.getSingleton`: concurrent first requests hit a duplicate key.

⚠️ **No real Stripe test-mode transaction and no real email delivery have been performed yet.** No Stripe or Resend credentials are configured (see §12).

The architecture change added or updated these tests:
- **Static content:** no unconfirmed Sunday times or draft copy in the shipped files.
- **Photos:** every photo has alt text, a focal point, a licence and all 8 generated files on disk.
- **Videos:** the six requested IDs are present, unique and listed first.
- **URL maps:** the frontend and API copies are identical.
- **No content API calls:** static pages make none.
- **Local images:** every photo loads from `/images/photos/` as AVIF or WebP and decodes fully.
- **Backend switched off:** the site still renders.
- **The six videos:** each shows its YouTube thumbnail and loads in YouTube's embedded player.
- **Phone layout fix:** the Media page overflowed at 360 px because of an unbroken video title; long titles now wrap.

The media update added 9 backend tests and 6 browser tests:
- **Backend:** parsing the real CVM channel feed; cleaning empty template descriptions; video URL forms; category suggestions; idempotent sync that preserves admin edits; full-channel API sync with pagination and private videos skipped; public category counts; oEmbed lookup with duplicate detection; permissions; photo credits.
- **Browser:** featured player; click-to-load embed; BoxCast live band; category filter; video modal; phone layout; admin feature → Media page; Photo credits page.

All 18 curated photos were downloaded and run through the real sharp pipeline (crop, EXIF strip, 2400 px WebP master). The Cloudinary upload itself still needs credentials.

### Backend (`server`, `npm test`): 79 passing, 0 failing

The tests use a real MongoDB 8 engine (mongodb-memory-server), the real Express app, real Stripe HMAC signature verification, real sharp processing and real Cloudinary URL generation. Only the *outbound* network calls to Stripe, Resend and Cloudinary are replaced with recorders, because they need your credentials.

| Area | Verified by automated tests |
|---|---|
| Env validation | Production refuses to boot without secrets (including Cloudinary); wrong key prefixes rejected; live/test mode detection |
| Auth | Login, generic errors, lockout after 5 failures, forged/expired tokens rejected, logout revokes tokens, password change rotates the token, deactivation and role changes take effect immediately |
| RBAC | Editors blocked from prayers, contacts, donations, settings writes and users; editor dashboard hides financial data; admins blocked from users; last superadmin protected |
| Prayer requests | Stored; requester confirmation; admin alert **excludes prayer text**; anonymous strips name and phone; validation; never publicly readable; admin triage can't alter the request text |
| Contact | Stored, confirmation sent, admin alert with Reply-To, HTML escaping (XSS) in emails, submission survives an email outage |
| Spam / rate limits | Honeypot and too-fast submissions silently dropped; configurable form limit (429 when exceeded); login limiter |
| Unconfirmed content | Sunday times, schedules, unconfirmed coordinators and leaders, draft ministry copy and internal notes never reach the public API; once confirmed in admin they publish; image slots set, merge and remove |
| Content CRUD | Auto-slugs, search (regex-escaped), filters, deep-merge PATCH, `_id` and timestamps protected, invalid IDs give 400, event delete cascades registrations, alt text required on photos, video URL required |
| Public content | Published-only, hidden sections, ordering, seed idempotent and doesn't overwrite admin edits, sitemap, announcements date window, events upcoming/past, capacity, duplicates |
| Uploads (Cloudinary) | Image re-encoded to WebP, capped at 2400 px with EXIF stripped **before** upload; folder and public ID correct; `f_auto,q_auto` variant URLs at 480/960/1600/full with no upscaling and no analytics query string; image object works as a leader photo; alt text editable; delete calls Cloudinary destroy; fake PNG, SVG, 9 MB and missing file rejected with **no upload attempted**; Cloudinary outage gives 502 with no record; failed delete keeps the record; no credentials gives 503; auth required; old `/uploads` route gone |
| URLs and groups | All eight ministry URLs match the SEO document, and canonical paths match; Worship & Praise hub returns Music and Praise Dance; Media and Usher have their own pages; ministry `group` in detail; reserved slugs rejected and auto-slugs step around them; CTA, event, email, sitemap and Stripe return URLs use the trailing-slash style |
| Stripe checkout | Server-side amount, frequency, fund and email validation; correct `payment`/`subscription` params, metadata, idempotency key and return URLs; Stripe outage gives 502 with no orphan record; no keys gives 503 |
| Stripe webhooks | Bad or missing signature rejected; redirect alone never marks paid; paid exactly once with one receipt despite duplicate or overlapping events; async-payment success and failure; expiry; refund; foreign events ignored; failed handler releases the claim for retry; server-side session reconciliation |
| Recurring | First invoice and checkout in either order give one payment; renewals give one record per invoice plus a monthly email; failed renewal gives past_due and one donor email; subscription cancellation tracked; admin cancel calls Stripe |
| Donation admin | Filters, search, paid totals, CSV export with formula-injection protection, dashboard figures |
| Headers / CORS | Helmet headers (HSTS, nosniff, no `x-powered-by`), CORS allowlist enforced |

**Manual smoke test (passed, re-run after the Cloudinary and URL changes):** `server.js` booted against a real local `mongod`. `npm run seed` inserted 8 ministries, 10 leaders and 10 pages. `npm run create-admin` created an account, then login worked. `/api/health` reported every integration's status. `/api/ministry-groups/worship-and-praise` returned `/music-ministry/` and `/praise-dance-ministry/`. The sitemap listed 22 URLs. Without keys, image upload and checkout each returned a clear 503. `npm audit --omit=dev` reported 0 vulnerabilities.

**Not yet verified (needs your credentials or external setup):**
- ⏳ Real email delivery through Resend: needs `RESEND_API_KEY` and a verified domain.
- ⏳ Real Stripe test-mode payments, the hosted Checkout page and live webhook delivery: needs `sk_test_…`, then the Stripe CLI (`stripe listen`) or a dashboard endpoint.
- ⏳ Live payments: needs `sk_live_…` and the production webhook. **Don't treat live giving as operational until one real donation has been made and refunded.**
- ⏳ Real Cloudinary uploads and deletes: needs Cloudinary credentials. URL generation and the processing before upload are tested; the network call is not.
- ⏳ MongoDB Atlas connectivity, Render deployment, and the Netlify→API CORS configuration with real domains.
- ⏳ Email rendering in real clients (Gmail, Outlook, Apple Mail). Previews are in `npm run email:preview`.

### Client components (`client`, `npm test`): 17 passing
Design text markup (italic accents, masked headline lines, prose and lists); seed fallbacks never show more than the public API (times blanked, draft copy withheld, VisionKids without 252 Kids, leadership per decisions, no social links invented); the prayer form's "Submit anonymously" payload; contact field errors from the API; donate amount validation and the exact checkout payload and redirect.

### End-to-end (`client`, `npm run e2e:stack && npm run test:e2e`): 67 passing
The latest round added:
- a responsive sweep of every route at 320, 375, 414, 768, 1024, 1280 and 1920 px;
- a check that no photo repeats within a page;
- checks for lazy loading, the high-priority hero and the map loading only on request;
- a check that fonts are self-hosted;
- a check that the hero copy clears the header on short phones;
- complete content on the Women, Music and Media pages.
Run in Google Chrome against the real stack: seeded MongoDB, real API and built site. Stripe, Resend and Cloudinary were deliberately unconfigured.
- **All 23 public routes:** 200 response, exactly one H1, correct canonical URL, title, meta description, and no console or page errors. 404 page for unknown URLs.
- **Responsive:** no horizontal scrolling on any route at 360 px, 768 px or 1280 px.
- **Homepage content:** tagline; "Time TBA" with 9:30 and 10:00 absent; Matthew 25:34–40; ministries in design order, including VisionKids; Mother Evelyn; no Kandakai or Webster St; Waplo shown as "Pastor"; no undated events; no Facebook or Instagram links; YouTube and BoxCast links present; every image space a placeholder; Church JSON-LD.
- **Interactions:** ministries hover swap leads to the SEO URL; header links, Donate button, mobile menu and every footer link work; Worship & Praise hub and breadcrumbs; draft copy withheld; Media and Usher pages; "Join this ministry" pre-fills the contact form.
- **Forms:** anonymous prayer request and contact form accepted by the real API; donate disabled with a clear message when Stripe isn't configured; the thank-you page never trusts the redirect and is `noindex`.
- **Motion:** loader on first homepage load only; hero reveal; scroll reveals; everything visible with reduced motion.
- **Admin:** wrong password rejected; dashboard checklist; editor role blocked from prayer requests, donations and users; sign-out; draft labels shown.
- **Admin round trips:** confirming the Massachusetts Sunday time publishes "9:30 AM" and un-confirming hides it again; create and publish an event → it appears on the homepage and Events page → a visitor registers → the admin sees the registration → delete; an anonymous prayer request reaches the private inbox with no name, and its status can be changed; image-slot upload without Cloudinary shows a clear error; donations screen empty states and CSV download; user management.

### Visual fidelity
The design file and the build were captured full-page in Chrome at 1440 px and 390 px and compared section by section. Three implementation differences were found and fixed:
- the form panel's box-sizing, which made it 51 px narrower;
- the hero's service-time wrapping;
- a sentence-splitting bug in the leadership quote.

The remaining differences are the content decisions in §8c and the extra footer links for the additional pages.

**Not verified here:**
- Real image uploads to Cloudinary.
- Payments through Stripe Checkout.
- Email delivery through Resend (§11 items above).
- Deployment on Netlify and Render with real domains.
- Real-device testing on iOS Safari and Android Chrome. The site was tested at phone widths in desktop Chrome only.

---

## 12. What I need from you

1. **High-resolution logo** (SVG or large PNG). The design notes that the current emblem was cropped from a photo; `npm run assets` regenerates every size from a new file.
2. **Credentials and accounts:** see **§8f Deployment checklist**. The exact variables per environment are there, with what only you can provide (🔑) or approve (✋). Cloudinary is optional.
3. **Church details** for the 24 items in §10 (including confirming the Sunday times and the homepage ministry blurbs), which can also be filled in later through the dashboard.
4. **Photography:** approved photos for the 11 image slots and 8 ministries, and identified portraits of the leaders. Upload them through Admin → Image slots, Ministries and Leadership.
5. **Facebook and Instagram links**, when available (Admin → Settings & social).
6. **Rev. James P. Kandakai:** confirm his position before he's added (Admin → Leadership; tick *Confirmed*).
