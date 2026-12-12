// Catalog of the receiving methods a merchant can add.
// QRPAY only DISPLAYS the merchant's own receiving details — it never holds or moves money.

export type MethodKind = "instapay" | "vodafone_cash" | "orange_cash" | "etisalat_cash";

export type MethodSpec = {
  kind: MethodKind;
  name: string; // Arabic display name
  nameEn: string;
  short: string; // 2-letter badge
  tint: string; // badge background
  handleLabel: string;
  handlePlaceholder: string;
  hint: string; // what the payer does after copying
};

export const METHODS: Record<MethodKind, MethodSpec> = {
  instapay: {
    kind: "instapay",
    name: "InstaPay",
    nameEn: "InstaPay",
    short: "IP",
    tint: "#E3E8FF",
    handleLabel: "عنوان الدفع (IPA)",
    handlePlaceholder: "name@instapay",
    hint: "افتح تطبيق InstaPay وحوّل على العنوان ده، أو دوس «افتح InstaPay» لو التاجر ضايف لينك دفع.",
  },
  vodafone_cash: {
    kind: "vodafone_cash",
    name: "فودافون كاش",
    nameEn: "Vodafone Cash",
    short: "VC",
    tint: "#FFE1E1",
    handleLabel: "رقم المحفظة",
    handlePlaceholder: "010XXXXXXXX",
    hint: "افتح تطبيق فودافون كاش واختار «تحويل أموال» وحط الرقم ده.",
  },
  orange_cash: {
    kind: "orange_cash",
    name: "أورانج كاش",
    nameEn: "Orange Cash",
    short: "OC",
    tint: "#FFE8D1",
    handleLabel: "رقم المحفظة",
    handlePlaceholder: "012XXXXXXXX",
    hint: "افتح تطبيق أورانج كاش واختار «تحويل أموال» وحط الرقم ده.",
  },
  etisalat_cash: {
    kind: "etisalat_cash",
    name: "اتصالات كاش",
    nameEn: "e& Cash",
    short: "EC",
    tint: "#DDF5E8",
    handleLabel: "رقم المحفظة",
    handlePlaceholder: "011XXXXXXXX",
    hint: "افتح تطبيق اتصالات كاش واختار «تحويل أموال» وحط الرقم ده.",
  },
};

/**
 * The wallet's own USSD menu, so a payer can go from the page to the wallet in one tap after copying
 * the number. Opens the phone's dialer with the code; nothing is dialled until the payer presses call.
 */
export const WALLET_USSD: Partial<Record<MethodKind, string>> = {
  vodafone_cash: "*9#",
  etisalat_cash: "*777#",
  orange_cash: "#7115#",
};

/**
 * A ready transfer: Vodafone Cash's «*9*7*number*amount#» fills in the receiver and the amount, and the
 * payer only confirms with their PIN. The other wallets have no one-step code, so they open the menu.
 * Returns null when there's no amount (the plain menu is used instead).
 */
export function transferUssd(kind: MethodKind, handle: string, amount: number | null): string | null {
  if (kind !== "vodafone_cash" || !amount || !/^01\d{9}$/.test(handle)) return null;
  return `*9*7*${handle}*${amount}#`;
}

/** Payer-typed amount → whole or decimal pounds, or null. Accepts Arabic digits. */
export function parseAmount(raw: string): number | null {
  const v = toAsciiDigits(raw).replace(/[,\s]/g, "");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(v)) return null;
  const n = Number(v);
  return n >= 1 && n <= 100_000 ? n : null;
}

export const dialHref = (code: string) => `tel:${code.replace(/#/g, "%23")}`;

export const METHOD_KINDS = Object.keys(METHODS) as MethodKind[];

const EG_MOBILE = /^01[0125]\d{8}$/;
const IPA = /^[a-z0-9._-]{3,40}@instapay$/i;
// Only the wallets' official hosts are accepted for payment links, so a hijacked
// account can't point customers at a look-alike page.
const INSTAPAY_LINK_HOSTS = ["ipn.eg", "www.ipn.eg", "instapay.eg", "www.instapay.eg"];
// Vodafone Cash's merchant links (vf.eg/vfcash?...) open the app on the merchant's wallet.
const VFCASH_LINK_HOSTS = ["vf.eg", "www.vf.eg"];

/** Wallets that can have an official "open the app" link. */
export const LINK_KINDS: MethodKind[] = ["instapay", "vodafone_cash"];

/** Arabic-Indic and Persian digits → ASCII. For amounts and counts (normalizeDigits is for phone numbers). */
export function toAsciiDigits(input: string) {
  return input
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/٫/g, ".");
}

export function normalizeDigits(input: string) {
  // Arabic-Indic and Persian digits → ASCII, strip spaces/dashes.
  return input
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\s-]/g, "")
    .replace(/^\+?20/, "0");
}

export function validateHandle(kind: MethodKind, raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const value = kind === "instapay" ? raw.trim().toLowerCase() : normalizeDigits(raw);
  if (kind === "instapay") {
    if (IPA.test(value) || EG_MOBILE.test(normalizeDigits(value))) {
      return { ok: true, value: IPA.test(value) ? value : normalizeDigits(value) };
    }
    return { ok: false, error: "اكتب عنوان InstaPay زي name@instapay أو رقم الموبايل المسجّل عليه." };
  }
  if (!EG_MOBILE.test(value)) return { ok: false, error: "رقم المحفظة لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015." };
  return { ok: true, value };
}

export function validateInstapayLink(raw: string): { ok: true; value: string | null } | { ok: false; error: string } {
  const v = raw.trim();
  if (!v) return { ok: true, value: null };
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" || !INSTAPAY_LINK_HOSTS.includes(u.hostname)) {
      return { ok: false, error: "لينك الدفع لازم يكون لينك InstaPay رسمي (ipn.eg)." };
    }
    return { ok: true, value: u.toString() };
  } catch {
    return { ok: false, error: "اللينك ده مش صحيح." };
  }
}

/** The official app link for a wallet, checked against that wallet's own hosts. */
export function validatePayLink(kind: MethodKind, raw: string): { ok: true; value: string | null } | { ok: false; error: string } {
  if (kind === "instapay") return validateInstapayLink(raw);
  const v = raw.trim();
  if (!v || kind !== "vodafone_cash") return { ok: true, value: null };
  try {
    const u = new URL(v);
    if (!["https:", "http:"].includes(u.protocol) || !VFCASH_LINK_HOSTS.includes(u.hostname)) {
      return { ok: false, error: "لينك فودافون كاش لازم يكون اللينك الرسمي (vf.eg)." };
    }
    return { ok: true, value: u.toString() };
  } catch {
    return { ok: false, error: "اللينك ده مش صحيح." };
  }
}

export function formatHandle(kind: MethodKind, handle: string) {
  if (kind !== "instapay" && /^\d{11}$/.test(handle)) {
    return `${handle.slice(0, 3)} ${handle.slice(3, 7)} ${handle.slice(7)}`;
  }
  return handle;
}

/**
 * Smart detection from one free-text field:
 *  - "...@instapay" → InstaPay
 *  - 010 → Vodafone Cash, 011 → e& Cash, 012 → Orange Cash (prefix is a guess: numbers can be ported,
 *    so the UI always lets the merchant change the detected wallet).
 */
export function detectKind(raw: string): MethodKind | null {
  const v = raw.trim().toLowerCase();
  if (v.includes("@")) return "instapay";
  const d = normalizeDigits(v);
  if (/^010/.test(d)) return "vodafone_cash";
  if (/^011/.test(d)) return "etisalat_cash";
  if (/^012/.test(d)) return "orange_cash";
  return null;
}
