export type PlanId = "plus" | "pro" | "ultimate";

export type Plan = {
  id: PlanId;
  name: string;
  /** Monthly price in EGP, VAT (14%) included. */
  monthly: number;
  /** Annual price in EGP: 10 months for the price of 12. */
  annual: number;
  methodLimit: number;
  /** Shows the "by QRPAY" mark on the pay page and the QR prints. */
  branding: boolean;
  /** Can open the add-on store. */
  addons: boolean;
  tagline: string;
  features: string[];
};

/** Add-ons are one flat price, billed once a year, Ultimate only. */
export const ADDON_PRICE_YEARLY = 79;

/** Hours a merchant keeps their page after a missed renewal. */
export const GRACE_HOURS = 48;

// Defaults only: the admin dashboard will own these values, editable without code.
export const PLANS: Record<PlanId, Plan> = {
  plus: {
    id: "plus",
    name: "بلس",
    monthly: 199,
    annual: 1990,
    methodLimit: 2,
    branding: true,
    addons: false,
    tagline: "محفظتين وكود واحد",
    features: ["محفظتين للاستلام", "رابط مكانك على جوجل ماب", "تصميم الكود: الشكل والألوان واللوجو", "ملفات طباعة جاهزة PDF وPNG"],
  },
  pro: {
    id: "pro",
    name: "برو",
    monthly: 320,
    annual: 3190,
    methodLimit: 5,
    branding: false,
    addons: false,
    tagline: "صفحة باسمك من غير علامتنا",
    features: ["لحد 5 محافظ", "رابط مكانك على جوجل ماب", "رابط خاص باسم محلك", "من غير علامة QRPAY", "كل ملفات الطباعة"],
  },
  ultimate: {
    id: "ultimate",
    name: "التيميت",
    monthly: 600,
    annual: 5990,
    methodLimit: Number.POSITIVE_INFINITY,
    branding: false,
    addons: true,
    tagline: "للبيزنس اللي عنده فروع ومنتجات",
    features: ["محافظ من غير حد", "أرقام حسابات البنوك", "كل مميزات برو", "متجر الإضافات: المنيو والكتالوج والسوشيال وغيرهم"],
  },
};

export const PLAN_ORDER: PlanId[] = ["plus", "pro", "ultimate"];

export function methodLimit(plan: PlanId) {
  return PLANS[plan]?.methodLimit ?? 2;
}

export function formatEGP(n: number) {
  return new Intl.NumberFormat("en-US").format(n);
}
