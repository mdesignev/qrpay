import { GRACE_HOURS } from "./plans";
import type { Merchant } from "./types";

export type BillingState =
  /** Signed up, never paid: the page is not public yet. */
  | "unpaid"
  /** Inside the paid period. */
  | "active"
  /** Paid period ended less than 48 hours ago: page still public, renewal urgent. */
  | "grace"
  /** Grace is over: page locked until a payment is confirmed. */
  | "expired";

export type Billing = {
  state: BillingState;
  live: boolean;
  paidUntil: Date | null;
  graceEndsAt: Date | null;
  /** Whole days left in the paid period (active only). */
  daysLeft: number;
  /** Whole hours left before the page locks (grace only). */
  hoursLeft: number;
};

const HOUR = 3_600_000;

/** Mirrors public.is_page_live() in SQL: the database is what actually locks the page. */
export function billingOf(m: Pick<Merchant, "paid_until">, now = Date.now()): Billing {
  if (!m.paid_until) {
    return { state: "unpaid", live: false, paidUntil: null, graceEndsAt: null, daysLeft: 0, hoursLeft: 0 };
  }
  const paidUntil = new Date(m.paid_until);
  const graceEndsAt = new Date(paidUntil.getTime() + GRACE_HOURS * HOUR);
  if (now < paidUntil.getTime()) {
    return {
      state: "active",
      live: true,
      paidUntil,
      graceEndsAt,
      daysLeft: Math.ceil((paidUntil.getTime() - now) / (24 * HOUR)),
      hoursLeft: 0,
    };
  }
  if (now < graceEndsAt.getTime()) {
    return {
      state: "grace",
      live: true,
      paidUntil,
      graceEndsAt,
      daysLeft: 0,
      hoursLeft: Math.ceil((graceEndsAt.getTime() - now) / HOUR),
    };
  }
  return { state: "expired", live: false, paidUntil, graceEndsAt, daysLeft: 0, hoursLeft: 0 };
}

/** Renewal reminders start this many days before paid_until. */
export const RENEW_SOON_DAYS = 5;

export function formatDate(d: Date) {
  return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(d);
}

export type BillingDest = { instapay: string; wallet: string; holder: string; fawry: boolean };

/**
 * Server env fallback for where merchants send the subscription fee. Settings saved in /admin win.
 * Fawry needs a FawryPay merchant account; until it is enabled, only transfer is offered.
 */
export function envBillingDest(): BillingDest {
  return {
    instapay: process.env.BILLING_INSTAPAY ?? "",
    wallet: process.env.BILLING_WALLET ?? "",
    holder: process.env.BILLING_HOLDER ?? "",
    fawry: process.env.FAWRY_ENABLED === "1",
  };
}
