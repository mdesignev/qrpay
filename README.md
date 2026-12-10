# QRPAY — كل محافظك في كود واحد

Branded payment pages and QR codes for Egyptian businesses. One QR lists the merchant's InstaPay, Vodafone Cash, Orange Cash and e& Cash, and customers pay straight into the merchant's account.

> **QRPAY never receives, holds or moves money.** It displays receiving details the merchant owns. See the [whitepaper](docs/whitepaper.en.md) ([عربي](docs/whitepaper.ar.md)).

| Merchant onboarding | Dashboard | Customer payment page |
| --- | --- | --- |
| ![](docs/screens/j-3-wallet-detect.png) | ![](docs/screens/j-6-dashboard.png) | ![](docs/screens/j-10-pay-copied.png) |

## Docs

- [Whitepaper — English](docs/whitepaper.en.md) · [الورقة البيضاء — عربي](docs/whitepaper.ar.md)
- [Wireframes, sitemap and user journeys](docs/wireframes.md)
- [Database schema](db/migrations/)

## Stack

Next.js 16 (App Router, Server Actions) · React 19 · Tailwind CSS 4 · PostgreSQL 16 (self-hosted, `postgres` driver) · email sign-in codes over SMTP · files on disk · `qrcode` · GSAP. Arabic-first, RTL, installable PWA. Everything runs on our own VPS.

## Run it

```bash
npm install
cp .env.example .env.local   # leave DATABASE_URL empty for demo mode
npm run dev                  # http://localhost:3000
```

**Demo mode** (no `DATABASE_URL`) uses in-memory sample data:

- `/demo` — customer payment page
- `/onboarding` — the 5-step merchant journey
- `/dashboard` — merchant area, no login needed

## Run with a database

1. Create a PostgreSQL 16 database.
2. Apply the migrations and create the app's login role:
   `ADMIN_DATABASE_URL=postgres://owner:…@host/qrpay APP_DB_PASSWORD=… node scripts/migrate.mjs`
3. In `.env.local` set `DATABASE_URL=postgres://qrpay_app:…@host/qrpay` and `SESSION_SECRET`. Without `SMTP_HOST`, sign-in codes are printed to the server log.
4. First admin: `insert into public.staff (user_id) select id from auth.users where email = 'you@example.com';`

The app logs in as `qrpay_app`, a member of `anon` and `authenticated`, and switches role per request (`src/lib/db.ts`), so the row-level-security policies in the migrations apply unchanged.

## Deploy (VPS)

`deploy/` holds the Dockerfile, the stack (`compose.yml`: PostgreSQL, web, daily backup) and `deploy.sh`, which builds on the server, starts the stack and routes `qrpay.mohameddesign.com` through the shared Caddy. Secrets live only in `/opt/stacks/qrpay/.env` on the server. Redeploy by restarting the `qrpay-deploy` project (`deploy/helper-compose.yml`) in Hostinger Docker Manager.

## Structure

```
src/app/
  page.tsx                 landing
  pricing/ legal/[doc]/    marketing + draft legal pages
  login/                   one-time-code login
  onboarding/              5-step journey (one question per screen)
  dashboard/               home tiles · wallets · qr · settings
  [slug]/                  public customer payment page
  actions.ts               all server actions
src/lib/
  methods.ts               wallet catalogue, validation, auto-detection
  data.ts                  data layer (PostgreSQL or demo store)
  db.ts auth.ts files.ts   database roles, email sign-in + sessions, file storage
  slug.ts                  link rules + Arabic → Latin suggestion
src/components/            brand, tiles/icons, QR card, smart wallet field
db/migrations/             schema, RLS, triggers, public functions
scripts/migrate.mjs        applies migrations, creates the app role
deploy/                    Dockerfile, compose stack, deploy script
docs/                      whitepaper (AR/EN), wireframes, screenshots
```

## Security model

- Row-level security on every table. Anonymous users can only call `get_public_page` and `log_page_event`.
- Wallet limits per plan are enforced by a database trigger.
- Merchants can't change their own `plan` or `verified` flag (trigger).
- InstaPay payment links are only accepted from `ipn.eg` / `instapay.eg`, checked in both the app and the database.

## Before launch

- [ ] Written legal opinion from an Egyptian fintech lawyer on the non-custodial position
- [ ] Final pricing (plan prices are placeholders)
- [ ] Final legal pages (current ones are drafts)
- [ ] Manual merchant verification process for the Verified badge
- [ ] Check the brand name and `.eg` domain availability
