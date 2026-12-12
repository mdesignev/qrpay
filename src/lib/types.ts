import type { MethodKind } from "./methods";
import type { AddonKey } from "./addons";
import type { PlanId } from "./plans";

export type Merchant = {
  id: string;
  slug: string;
  business_name: string;
  account_holder_name: string; // name the payer should see in their wallet app
  category: string | null;
  city: string | null;
  logo_url: string | null;
  brand_color: string;
  cta_text: string;
  plan: PlanId;
  verified: boolean;
  billing_cycle: BillingCycle;
  /** ISO time the paid period ends; null until the first payment is confirmed. */
  paid_until: string | null;
  /** QR designer settings (see lib/qr-style); null = defaults. */
  qr_style?: unknown;
  /** Payment-page look (see lib/page-theme); null = defaults. */
  page_theme?: unknown;
};

export type BillingCycle = "monthly" | "annual";
export type BillingMethod = "fawry" | "transfer";

export type PaymentRequest = {
  id: string;
  merchant_id: string;
  kind: "subscription" | "addon";
  /** Set for subscription requests. */
  plan: PlanId | null;
  cycle: BillingCycle | null;
  /** Set for add-on requests. */
  addon_key: AddonKey | null;
  amount: number;
  method: BillingMethod;
  reference: string;
  status: "pending" | "approved" | "rejected";
  note: string | null;
  created_at: string;
  reviewed_at: string | null;
  /** Screenshot of the transfer (proofs bucket path), or a data: URL in demo mode. */
  proof_path?: string | null;
};

export type PaymentMethod = {
  id: string;
  merchant_id: string;
  kind: MethodKind;
  handle: string;
  link: string | null;
  position: number;
  is_active: boolean;
};

export type PublicPage = {
  locked?: false;
  merchant: Pick<
    Merchant,
    "slug" | "business_name" | "account_holder_name" | "category" | "city" | "logo_url" | "brand_color" | "cta_text" | "plan" | "verified" | "page_theme"
  >;
  methods: Pick<PaymentMethod, "id" | "kind" | "handle" | "link">[];
  /** Paid add-ons with their settings, keyed by add-on. Only present while active. */
  addons?: Partial<Record<AddonKey, Record<string, unknown>>>;
};

/** What a payer sees while the merchant's subscription is unpaid: name and colour, no wallets. */
export type LockedPage = {
  locked: true;
  merchant: Pick<Merchant, "slug" | "business_name" | "brand_color">;
};

export type InboxItem = {
  id: string;
  kind: "proof" | "feedback";
  payload: { payer?: string; amount?: string; rating?: number; text?: string; contact?: string };
  /** Storage path (proofs bucket), or a data: URL in demo mode. */
  file_path: string | null;
  seen: boolean;
  created_at: string;
};

export type Invoice = { id: string; amount: number; ref: string; note: string; paid: boolean; created_at: string };

export type EventName = "view" | "method_select" | "copy" | "open_link";

export type Stats = {
  views7d: number;
  /** All visits since the page went live. */
  viewsTotal: number;
  daily: { day: string; views: number }[]; // oldest → newest, 7 entries
  byMethod: { kind: MethodKind; count: number }[];
};
