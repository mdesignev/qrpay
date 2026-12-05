import "server-only";
import type { EventName, Merchant, PaymentMethod } from "./types";
import type { MethodKind } from "./methods";

// In-memory store used only in demo mode (no Supabase keys). Resets on server restart.
type Store = {
  merchant: Merchant;
  methods: PaymentMethod[];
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
      business_name: "كافيه التجربة",
      account_holder_name: "محمد أحمد",
      category: "مطعم / كافيه",
      city: "القاهرة",
      logo_url: null,
      brand_color: "#0B1230",
      cta_text: "ادفع بمحفظتك",
      plan: "free",
      verified: true,
    },
    methods: [
      { id: "m1", merchant_id: id, kind: "instapay", handle: "demo@instapay", link: null, position: 0, is_active: true },
      { id: "m2", merchant_id: id, kind: "vodafone_cash", handle: "01000000000", link: null, position: 1, is_active: true },
    ],
    events,
  };
}

export function demo(): Store {
  if (!g.__qrpayDemo) g.__qrpayDemo = seed();
  return g.__qrpayDemo;
}
