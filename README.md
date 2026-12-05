# QRPAY — كل محافظك في كود واحد

Branded payment pages and QR codes for Egyptian businesses. One QR lists the merchant's InstaPay, Vodafone Cash, Orange Cash and e& Cash, and customers pay straight into the merchant's account.

> **QRPAY never receives, holds or moves money.** It displays receiving details the merchant owns. See the [whitepaper](docs/whitepaper.en.md) ([عربي](docs/whitepaper.ar.md)).

| Merchant onboarding | Dashboard | Customer payment page |
| --- | --- | --- |
| ![](docs/screens/j-3-wallet-detect.png) | ![](docs/screens/j-6-dashboard.png) | ![](docs/screens/j-10-pay-copied.png) |

## Docs

- [Whitepaper — English](docs/whitepaper.en.md) · [الورقة البيضاء — عربي](docs/whitepaper.ar.md)
- [Wireframes, sitemap and user journeys](docs/wireframes.md)
- [Database schema](supabase/migrations/20261205000000_init.sql)

## Stack

Next.js 16 (App Router, Server Actions) · React 19 · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · `qrcode`. Arabic-first, RTL, installable PWA.

## Run it

```bash
npm install
cp .env.example .env.local   # leave Supabase empty for demo mode
npm run dev                  # http://localhost:3000
```

**Demo mode** (no Supabase keys) uses in-memory sample data:

- `/demo` — customer payment page
- `/onboarding` — the 5-step merchant journey
- `/dashboard` — merchant area, no login needed

## Connect Supabase

1. Create a Supabase project.
2. Run the migration: `supabase db push`, or paste `supabase/migrations/20261205000000_init.sql` into the SQL editor.
3. Auth → enable **Email OTP**. For phone login, configure an SMS provider and set `NEXT_PUBLIC_AUTH_CHANNEL=phone`.
4. Put the project URL and anon key in `.env.local`, and set `NEXT_PUBLIC_SITE_URL` to your production domain **before printing any QR**.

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
  data.ts                  data layer (Supabase or demo store)
  slug.ts                  link rules + Arabic → Latin suggestion
src/components/            brand, tiles/icons, QR card, smart wallet field
supabase/migrations/       schema, RLS, plan-limit trigger, public RPCs
docs/                      whitepaper (AR/EN), wireframes, screenshots
```

## Security model

- Row-level security on every table. Anonymous users can only call `get_public_page` and `log_page_event`.
- The free-plan limit (2 wallets) is enforced by a database trigger.
- Merchants can't change their own `plan` or `verified` flag (trigger).
- InstaPay payment links are only accepted from `ipn.eg` / `instapay.eg`, checked in both the app and the database.

## Before launch

- [ ] Written legal opinion from an Egyptian fintech lawyer on the non-custodial position
- [ ] Final pricing (plan prices are placeholders)
- [ ] Final legal pages (current ones are drafts)
- [ ] Manual merchant verification process for the Verified badge
- [ ] Check the brand name and `.eg` domain availability
