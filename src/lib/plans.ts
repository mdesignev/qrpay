export type PlanId = "free" | "pro" | "business";

export type Plan = {
  id: PlanId;
  name: string;
  priceLabel: string; // prices are placeholders until the pricing review
  methodLimit: number;
  features: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "مجاني",
    priceLabel: "0 جنيه",
    methodLimit: 2,
    features: ["محفظتين للاستلام", "صفحة دفع + QR ديناميكي", "قوالب طباعة جاهزة", "إحصائيات آخر 7 أيام"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceLabel: "[السعر] / شهرياً",
    methodLimit: 50,
    features: ["محافظ غير محدودة", "هوية كاملة من غير علامة QRPAY", "إحصائيات كاملة", "لينك بمبلغ محدد لكل طلب"],
  },
  business: {
    id: "business",
    name: "Business",
    priceLabel: "[السعر] / شهرياً",
    methodLimit: 50,
    features: ["كل مميزات Pro", "منيو أو كتالوج", "أكتر من فرع ومستخدم", "دفع مؤكد عبر شريك مرخّص (قريباً)"],
  },
};

export function methodLimit(plan: PlanId) {
  return PLANS[plan]?.methodLimit ?? 2;
}
