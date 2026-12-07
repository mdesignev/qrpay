export type AddonKey =
  | "social"
  | "menu"
  | "catalog"
  | "proof"
  | "invoice"
  | "tips"
  | "card_links"
  | "hours"
  | "offers"
  | "vcard"
  | "wifi"
  | "whatsapp_order"
  | "reviews"
  | "booking"
  | "bilingual";

export type Addon = { key: AddonKey; name: string; description: string; available: boolean };

/** Same list as the addons table; the table wins when a database is connected. */
export const ADDONS: Addon[] = [
  ["social", "السوشيال والتواصل", "واتساب واتصال وإنستجرام وفيسبوك وتيك توك على صفحة الدفع."],
  ["menu", "المنيو", "أقسام وأسعار تتعدّل لحظيًا، وإخفاء صنف خلص."],
  ["catalog", "الكتالوج", "منتجات بصور ومواصفات، وزرار استفسار على واتساب."],
  ["proof", "إثبات التحويل", "الزبون يرفع صورة التحويل، ويوصلك إشعار."],
  ["invoice", "فاتورة QR بمبلغ", "كود لطلب واحد، فيه المبلغ ورقم الطلب."],
  ["tips", "بقشيش الفريق", "زرار بقشيش بمبالغ جاهزة يروح لمحفظة الفريق."],
  ["card_links", "روابط دفع بالكارت", "روابط Paymob أو Fawry أو غيرهم للي عايز يدفع بالفيزا."],
  ["hours", "مواعيد العمل", "ساعات الشغل، وحالة «مفتوح دلوقتي»."],
  ["offers", "العروض والكوبونات", "عرض أو كود خصم بيظهر فوق المحافظ لمدة محددة."],
  ["vcard", "كارت بزنس رقمي", "الزبون يحفظ رقمك وبياناتك على موبايله بضغطة."],
  ["wifi", "Wi-Fi QR", "الزبون يدخل على الشبكة من غير ما يسأل."],
  ["whatsapp_order", "الطلب على واتساب", "الزبون يختار من المنيو، والطلب يوصلك رسالة جاهزة."],
  ["reviews", "تقييمات وفيدباك", "التقييم الحلو يروح لجوجل، والملاحظات توصلك إنت."],
  ["booking", "حجز طاولة أو موعد", "الزبون يختار يوم وساعة ويبعتلك الحجز."],
  ["bilingual", "عربي + إنجليزي", "صفحتك بلغتين، والزبون يختار."],
].map(([key, name, description]) => ({ key: key as AddonKey, name, description, available: true }));

/** Every add-on has a settings page and a block on the pay page. */
export const CONFIGURABLE: Partial<Record<AddonKey, string>> = Object.fromEntries(
  ADDONS.map((a) => [a.key, `/dashboard/addons/${a.key}`]),
);

export const isAddonKey = (v: unknown): v is AddonKey => typeof v === "string" && ADDONS.some((a) => a.key === v);

export type MerchantAddon = { addon_key: AddonKey; active_until: string | null; settings: Record<string, unknown> };

export const isAddonActive = (a: Pick<MerchantAddon, "active_until"> | undefined, now = Date.now()) =>
  !!a?.active_until && Date.parse(a.active_until) > now;

// ───────────── social & contact ─────────────

export type SocialSettings = { whatsapp?: string; phone?: string; instagram?: string; facebook?: string; tiktok?: string };
export const SOCIAL_FIELDS = ["whatsapp", "phone", "instagram", "facebook", "tiktok"] as const;

/** Accepts a handle, @handle or a full profile URL; keeps only the handle. */
export function cleanHandle(raw: string) {
  return raw
    .trim()
    .replace(/^https?:\/\/(www\.|m\.)?(instagram\.com|facebook\.com|fb\.com|tiktok\.com)\/@?/i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
}

export function socialLinks(s: SocialSettings, lang: "ar" | "en" = "ar") {
  const en = lang === "en";
  const out: { key: (typeof SOCIAL_FIELDS)[number]; label: string; href: string }[] = [];
  if (s.whatsapp) out.push({ key: "whatsapp", label: en ? "WhatsApp" : "واتساب", href: `https://wa.me/2${s.whatsapp}` });
  if (s.phone) out.push({ key: "phone", label: en ? "Call" : "اتصل", href: `tel:+2${s.phone}` });
  if (s.instagram) out.push({ key: "instagram", label: en ? "Instagram" : "إنستجرام", href: `https://instagram.com/${s.instagram}` });
  if (s.facebook) out.push({ key: "facebook", label: en ? "Facebook" : "فيسبوك", href: `https://facebook.com/${s.facebook}` });
  if (s.tiktok) out.push({ key: "tiktok", label: en ? "TikTok" : "تيك توك", href: `https://tiktok.com/@${s.tiktok}` });
  return out;
}
