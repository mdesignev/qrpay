const RESERVED = new Set([
  "api", "app", "admin", "auth", "dashboard", "login", "logout", "onboarding", "pricing", "legal",
  "terms", "privacy", "help", "support", "about", "qrpay", "static", "_next", "manifest.webmanifest",
  "favicon.ico", "robots.txt", "sitemap.xml", "instapay", "vodafone", "orange", "etisalat", "bank", "cbe",
]);

export function normalizeSlug(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateSlug(slug: string): string | null {
  if (slug.length < 3 || slug.length > 30) return "الرابط لازم يكون من 3 لـ 30 حرف.";
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug)) return "استخدم حروف إنجليزي صغيرة وأرقام وشَرطة بس.";
  if (RESERVED.has(slug)) return "الرابط ده محجوز، جرّب اسم تاني.";
  return null;
}

const AR: Record<string, string> = {
  ا: "a", أ: "a", إ: "e", آ: "a", ب: "b", ت: "t", ث: "th", ج: "g", ح: "h", خ: "kh", د: "d", ذ: "z", ر: "r", ز: "z",
  س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "k", ك: "k", ل: "l", م: "m", ن: "n",
  ه: "h", ة: "a", و: "w", ي: "y", ى: "a", ئ: "e", ؤ: "o", ء: "",
};

/** Suggests a page link from a business name, Arabic or English. */
export function suggestSlug(name: string) {
  const latin = [...name.trim()].map((c) => AR[c] ?? c).join("");
  const s = normalizeSlug(latin).slice(0, 30).replace(/-$/, "");
  return s.length >= 3 ? s : s ? `${s}-shop` : "";
}
