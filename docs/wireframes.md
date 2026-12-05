# QRPAY — Wireframes, sitemap and user journeys

UX rules for every screen:

1. **One question per screen** in any flow, with a progress bar and a back button.
2. **Tap, don't type.** Choices are big tiles (at least 44 px, usually 80–96 px). Typing is only for names and numbers.
3. **The app guesses first.** The page link comes from the business name, and the wallet type comes from the number. The merchant only corrects the guess.
4. **One main button per screen**, fixed at the bottom where the thumb rests.
5. **Few words.** A title, at most one line of help, then action.

## Sitemap

```mermaid
flowchart TD
  L[/ Landing/] --> LG[/login<br/>code by email or SMS/]
  L --> P[/pricing/]
  L --> DEMO[/demo<br/>sample payment page/]
  LG --> OB[/onboarding<br/>5 steps/]
  OB --> D[/dashboard/]
  D --> W[/dashboard/wallets/]
  D --> Q[/dashboard/qr/]
  D --> S[/dashboard/settings/]
  D --> PUB
  Q -. printed QR .-> PUB[/:slug<br/>customer payment page/]
```

## Journey 1 — merchant, sign-up to printed QR (target: under 5 minutes)

```mermaid
flowchart LR
  A[Email or phone] --> B[Enter code] --> C[1 · Business name] --> D[2 · Category<br/>one tap] --> E[3 · Account-holder name] --> F[4 · Wallets<br/>auto-detected] --> G[5 · Page link<br/>auto-suggested] --> H[Dashboard<br/>Your page is ready] --> I[Print the QR]
```

| Step | Screen | Smart behaviour |
| --- | --- | --- |
| 1 | ![](screens/j-1-name.png) | Enter moves to the next step |
| 2 | ![](screens/j-2-category.png) | One tap answers and moves on |
| 3 | — | Explains why the name matters (the customer compares it) |
| 4 | ![](screens/j-3-wallet-detect.png) ![](screens/j-4-wallets.png) | `010` → Vodafone, `011` → e&, `012` → Orange, `@instapay` → InstaPay. The merchant can tap to correct it. Arabic digits are accepted. |
| 5 | ![](screens/j-5-link.png) | Link transliterated from the Arabic name, availability checked live |
| Done | ![](screens/j-6-dashboard.png) | Welcome banner, the QR is shown straight away |

## Journey 2 — customer, scan to paid (target: under 15 seconds, 2 taps)

```mermaid
flowchart LR
  S[Scan QR] --> P[Payment page] --> M{Pick a method<br/>tile} --> C[Copy number<br/>or open InstaPay] --> A[Pay in own app<br/>check the recipient name]
```

| Screen | Notes |
| --- | --- |
| ![](screens/j-9-pay.png) | Merchant header, Verified badge, methods as 2×2 tiles. With only one method it opens directly. |
| ![](screens/j-10-pay-copied.png) | Large number, one large button that turns mint with "Copied! Open the app", plus a one-line hint and the name warning. |

## Merchant screens

| Screen | Wireframe | Purpose |
| --- | --- | --- |
| Dashboard | ![](screens/j-6-dashboard.png) | QR hero + 4 action tiles (print, share, wallets, view page) + one stats card |
| Wallets | ![](screens/j-7-wallets.png) | Wallet cards with an on/off switch and a confirmed delete. The smart field adds more. Upgrade card when the plan limit is reached. |
| QR | ![](screens/j-8-qr.png) | 3 template tiles, colour dots, text and logo toggle. Saves automatically. One button: Print / PDF. |

## Screen skeleton (phone)

```
┌──────────────────────────────┐
│ ‹  ▓▓▓▓▓▓▓▓░░░░░░░░   2/5    │  back · progress
│                              │
│ Question in 28px bold        │  one question
│ one line of help             │
│                              │
│ ┌──────────┐ ┌──────────┐    │  big tiles / one big input
│ │  icon    │ │  icon    │    │
│ │  label   │ │  label   │    │
│ └──────────┘ └──────────┘    │
│                              │
│ ┌──────────────────────────┐ │  one primary action,
│ │         Next             │ │  sticky at the bottom
│ └──────────────────────────┘ │
└──────────────────────────────┘
```
