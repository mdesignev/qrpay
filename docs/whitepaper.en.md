# QRPAY — Whitepaper

**One code. Every wallet.**
Version 0.1 · December 2026 · Draft for internal and investor review

---

## 1. Abstract

QRPAY gives any Egyptian business a branded payment page and a single QR code that lists all of its receiving methods: InstaPay, Vodafone Cash, Orange Cash and e& Cash. A customer scans, picks a method, and pays from their own app straight into the merchant's account.

**QRPAY never receives, holds or moves money.** It is software that displays details the merchant already owns. That design choice drives the regulatory position, the trust model and the business model.

## 2. The problem

Instant payments have become everyday infrastructure in Egypt. InstaPay, launched on the Instant Payment Network in 2022, links all banks in one interoperable system ([Egyptian Streets](https://egyptianstreets.com/2026/01/04/inside-egypts-instapay-economy-how-instant-payments-are-changing-access-for-a-new-generation/)). Financial inclusion reached 71% of eligible citizens by mid-2024 (same source). A 2024 Visa study reports that 53% of Egyptian SMEs adopted digital payments in the preceding two years (same source).

The merchant side of the experience has not caught up:

| Pain | What happens today |
| --- | --- |
| Cash shortage | Customers and merchants both want an alternative to cash and small change. |
| Scattered methods | A shop has an InstaPay address, a Vodafone number and an Orange number, written on paper or sent on WhatsApp. |
| Costly mistakes | One wrong digit sends money to a stranger. InstaPay transfers settle instantly and cannot be reversed. |
| No brand, no trust | There is no clean "Pay by Visa"-style sticker for wallets, so the experience looks informal. |

InstaPay already offers person-to-person QR codes and payment links ([Ahram Online](https://english.ahram.org.eg/NewsContentMulti/524682/Multimedia.aspx)), but each method stays separate and none carries the merchant's identity.

## 3. The solution

A merchant signs up, adds their receiving methods, designs a QR in their own brand, and prints it on a counter stand, a door sticker or a screen.

1. **Customer scans** the QR. No app or sign-up needed. It opens `qrpay.eg/<business>`.
2. **Customer picks a method**: InstaPay, Vodafone Cash, Orange Cash or e& Cash.
3. **Customer pays in their own app**: one tap to open an InstaPay payment link, or one tap to copy the number.
4. **Money lands directly** in the merchant's account. QRPAY is never in the money path.

The QR is **dynamic**. It encodes the page URL, not the wallet number, so a merchant can change wallets later without reprinting.

## 4. Product

### 4.1 MVP (this repository)

- Merchant sign-up with a one-time code (email or phone).
- **5-step onboarding journey**, one question per screen: business name, category (one tap), account-holder name, wallets, page link.
- **Smart defaults:** the wallet type is detected from the number (010/011/012, `@instapay`), and the page link is suggested from the Arabic business name.
- Receiving methods: InstaPay IPA plus an optional payment link, and wallet numbers. 2 on the free plan.
- Public payment page with a brand header, a method picker, copy and open actions, and a "compare the recipient name" warning.
- QR designer: 3 print templates, brand colour, logo toggle, CTA text, print/PDF and PNG export.
- Dashboard: action tiles (print, share, wallets, view page) and one compact stats card.
- Installable PWA, Arabic-first, right-to-left.

### 4.2 Next

Menu and catalogue, fixed-amount links per order, multiple branches and staff seats, verified payments through a licensed partner, and native iOS and Android apps.

## 5. Trust and safety

| Threat | Control |
| --- | --- |
| QR sticker swapped by a fraudster | The page shows the merchant name, a **Verified** badge after manual review, and a warning to check that the recipient name in the wallet app matches before confirming. |
| Hijacked account points to a phishing page | Payment links are accepted only from official InstaPay hosts (`ipn.eg`, `instapay.eg`), enforced in both the app and the database. |
| Merchant self-grants a plan or badge | A database trigger ignores client changes to `plan` and `verified`. |
| Customer data leakage | QRPAY collects no customer wallet, balance or transfer data. Analytics are anonymous counts. |
| Fake "payment screenshot" | Out of scope in the MVP: the merchant confirms in their own app. The planned verified-payments tier uses a licensed PSP callback. |

## 6. Regulatory position

The Central Bank of Egypt law prohibits operating payment systems or providing payment services without a licence ([Youm7](https://www.youm7.com/7256259)). The CBE issued licensing rules for payment institutions in June 2025, with a one-year transition for existing players ending in June 2026 ([Amwal Al Ghad](https://amwalalghad.com/zmcv)).

QRPAY is designed as a **non-custodial display tool**:

- It does not initiate, route, clear or settle transfers.
- It does not hold funds or store payment credentials.
- It charges a flat subscription, never a fee per transaction.
- Marketing avoids terms such as "payment gateway" or "we collect your payments".

> **Open item:** a written legal opinion from an Egyptian fintech lawyer confirming this position is required before public launch. Any "verified payments" feature will only ship through a licensed partner.

## 7. Business model

Flat subscriptions plus one-off services. Prices are placeholders pending the pricing review.

| Plan | Wallets | Branding | Add-ons |
| --- | --- | --- | --- |
| Free | 2 | Templates, "by QRPAY" mark | 7-day analytics |
| Pro | Unlimited | Full branding, no mark | Full analytics, fixed-amount links |
| Business | Unlimited | Full branding | Menu or catalogue, branches, staff seats, verified payments |

One-off services: printed kits (acrylic stands and stickers), custom page design, and menu data entry.

Launch segment: restaurants and cafés. They combine payments with a menu (the first paid add-on) and have physical space for printed QR codes.

## 8. Architecture

- **Frontend:** Next.js (App Router), React Server Components, Tailwind CSS, installable PWA.
- **Backend:** Supabase (Postgres, Auth, Storage).
- **Data:** `merchants`, `payment_methods`, `page_events`. Row-level security on all three.
- **Public access:** only through `security definer` RPCs (`get_public_page`, `log_page_event`). Anonymous users cannot query the tables directly.
- **Plan limits:** enforced in the database by a trigger, not just in the UI.

## 9. Roadmap

| Phase | Scope | Gate to the next phase |
| --- | --- | --- |
| 0 · Validate (~4 weeks) | Interviews with 15–20 merchants, legal opinion, brand | Positive legal opinion |
| 1 · Web MVP (~8–10 weeks) | This repository, closed pilot | Merchants using it weekly |
| 2 · Commercial launch (~3 months) | Paid plans, menu and catalogue, print kits | Stable paid conversion |
| 3 · Scale | Native apps, verified payments, branches | — |

## 10. Key metrics

The north-star metric is **weekly active merchants**: merchants whose page was scanned that week. Supporting metrics are free-to-paid conversion, scans per active merchant, and time from sign-up to first printed QR (target: under 5 minutes).

## 11. Risks

| Risk | Mitigation |
| --- | --- |
| Regulatory | Non-custodial design, legal opinion, licensed partner for any money-path feature |
| InstaPay or the CBE launches merchant QR | Add it as another method on the page. The value is aggregation, brand, menu and analytics. |
| Wallet deep links change | The copy-number fallback always works. Links are checked weekly. |
| Low willingness to pay | Strong free tier, monetise through menus and print kits |
