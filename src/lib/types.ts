import type { MethodKind } from "./methods";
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
  merchant: Pick<
    Merchant,
    "slug" | "business_name" | "account_holder_name" | "category" | "city" | "logo_url" | "brand_color" | "cta_text" | "plan" | "verified"
  >;
  methods: Pick<PaymentMethod, "id" | "kind" | "handle" | "link">[];
};

export type EventName = "view" | "method_select" | "copy" | "open_link";

export type Stats = {
  views7d: number;
  daily: { day: string; views: number }[]; // oldest → newest, 7 entries
  byMethod: { kind: MethodKind; count: number }[];
};
