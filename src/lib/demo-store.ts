import "server-only";
import { ADDONS, type Addon, type MerchantAddon } from "./addons";
import type { BillingDest } from "./billing";
import { PLANS, type Plans } from "./plans";
import type { EventName, InboxItem, Invoice, Merchant, PaymentMethod, PaymentRequest } from "./types";
import type { MethodKind } from "./methods";

// In-memory store used only in demo mode (no Supabase keys). Resets on server restart.
type Store = {
  merchant: Merchant;
  methods: PaymentMethod[];
  requests: PaymentRequest[];
  plans: Plans;
  settings: Partial<BillingDest> & { addonPrice?: number };
  catalog: Addon[];
  addons: MerchantAddon[];
  inbox: InboxItem[];
  invoices: Invoice[];
  events: { event: EventName; kind: MethodKind | null; at: number }[];
};

const g = globalThis as unknown as { __qrpayDemo?: Store };

function seed(): Store {
  const id = "demo-merchant";
  const now = Date.now();
  const day = 86_400_000;
  const events: Store["events"] = [];
  // Sample traffic so the dashboard isn't empty. Clearly labelled as demo data in the UI.
  const perDay = [9, 14, 7, 18, 15, 26, 21];
  perDay.forEach((n, i) => {
    for (let k = 0; k < n; k++) {
      const at = now - (6 - i) * day - k * 60_000;
      events.push({ event: "view", kind: null, at });
      events.push({ event: "method_select", kind: k % 3 === 0 ? "vodafone_cash" : "instapay", at });
    }
  });
  return {
    merchant: {
      id,
      slug: "demo",
      business_name: "قهوة الحارة",
      account_holder_name: "محمد أحمد",
      category: "مطعم / كافيه",
      city: "القاهرة",
      logo_url: null,
      brand_color: "#1D3BFF",
      cta_text: "ادفع بمحفظتك",
      plan: "pro",
      verified: true,
      billing_cycle: "monthly",
      // Paid through the next 20 days so /demo stays public; the billing page can still be tried.
      paid_until: new Date(now + 20 * day).toISOString(),
    },
    methods: [
      { id: "m1", merchant_id: id, kind: "instapay", handle: "demo@instapay", link: null, position: 0, is_active: true },
      { id: "m2", merchant_id: id, kind: "vodafone_cash", handle: "01000000000", link: null, position: 1, is_active: true },
    ],
    requests: [],
    plans: structuredClone(PLANS),
    settings: {},
    catalog: structuredClone(ADDONS),
    addons: [],
    inbox: [],
    invoices: [],
    events,
  };
}

export function demo(): Store {
  if (!g.__qrpayDemo) g.__qrpayDemo = seed();
  return g.__qrpayDemo;
}

/** Same effect as public.review_payment_request() in SQL, on the in-memory demo data. */
export function demoApplyReview(id: string, approve: boolean, note: string | null) {
  const d = demo();
  const r = d.requests.find((x) => x.id === id && x.status === "pending");
  if (!r) return false;
  r.status = approve ? "approved" : "rejected";
  r.reviewed_at = new Date().toISOString();
  r.note = note || (approve ? null : "مش لاقيين التحويل ده. راجع الرقم وابعت تاني.");
  if (approve && r.kind === "addon" && r.addon_key) {
    const existing = d.addons.find((a) => a.addon_key === r.addon_key);
    const from = Math.max(Date.now(), existing?.active_until ? Date.parse(existing.active_until) : 0);
    const until = new Date(from);
    until.setFullYear(until.getFullYear() + 1);
    if (existing) existing.active_until = until.toISOString();
    else d.addons.push({ addon_key: r.addon_key, active_until: until.toISOString(), settings: {} });
  } else if (approve) {
    const m = d.merchant;
    const from = Math.max(Date.now(), m.paid_until ? Date.parse(m.paid_until) : 0);
    const until = new Date(from);
    if (r.cycle === "annual") until.setFullYear(until.getFullYear() + 1);
    else until.setMonth(until.getMonth() + 1);
    Object.assign(m, { plan: r.plan!, billing_cycle: r.cycle!, paid_until: until.toISOString() });
  }
  return true;
}
