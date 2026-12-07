/**
 * Settings for every add-on: types, defaults and validation. Pure functions, used by the server
 * action that saves them and by the editors and pay-page blocks that read them.
 */
import { cleanHandle, type AddonKey, type SocialSettings } from "./addons";
import { normalizeDigits, toAsciiDigits } from "./methods";

type Result<T> = { value: T } | { error: string };
const ok = <T,>(value: T): Result<T> => ({ value });
const fail = (error: string): Result<never> => ({ error });

const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const b = (v: unknown) => v === true;
const mobile = (v: unknown) => normalizeDigits(s(v)).replace(/\D/g, "");
const isMobile = (v: string) => /^01[0125]\d{8}$/.test(v);
const price = (v: unknown): number | null => {
  const n = Number(toAsciiDigits(String(v ?? "")).replace(/[,\s]/g, ""));
  return String(v ?? "").trim() === "" || !Number.isFinite(n) || n < 0 ? null : Math.round(n * 100) / 100;
};
const id = (v: unknown) => (typeof v === "string" && /^[a-z0-9]{4,16}$/.test(v) ? v : Math.random().toString(36).slice(2, 10));
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
const httpsUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
};

// ───────────── social ─────────────
function social(raw: Record<string, unknown>): Result<SocialSettings> {
  const out: SocialSettings = {};
  for (const k of ["whatsapp", "phone"] as const) {
    const v = mobile(raw[k]);
    if (v && !isMobile(v)) return fail(`${k === "whatsapp" ? "رقم الواتساب" : "رقم الاتصال"} لازم يكون 11 رقم ويبدأ بـ 01.`);
    if (v) out[k] = v;
  }
  for (const k of ["instagram", "facebook", "tiktok"] as const) {
    const v = cleanHandle(s(raw[k], 200));
    if (v && !/^[A-Za-z0-9._-]{1,60}$/.test(v)) return fail("اكتب اسم الحساب بس، زي qahwet.elhara.");
    if (v) out[k] = v;
  }
  return ok(out);
}

// ───────────── hours ─────────────
/** Index 0 = Sunday … 6 = Saturday (JS getDay). Times "HH:MM"; `to` earlier than `from` means past midnight. */
export type DayHours = { open: boolean; from: string; to: string };
export type HoursSettings = { days: DayHours[] };
export const DAY_NAMES = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
/** Egyptian week order: Saturday first. */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];
export const DEFAULT_HOURS: HoursSettings = { days: Array.from({ length: 7 }, () => ({ open: true, from: "09:00", to: "23:00" })) };
const hhmm = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null);
function hours(raw: Record<string, unknown>): Result<HoursSettings> {
  const days = arr(raw.days);
  if (days.length !== 7) return fail("المواعيد ناقصة.");
  const out: DayHours[] = [];
  for (const d of days as Record<string, unknown>[]) {
    const from = hhmm(d?.from);
    const to = hhmm(d?.to);
    if (b(d?.open) && (!from || !to || from === to)) return fail("اكتب وقت فتح وقفل مختلفين لكل يوم شغال.");
    out.push({ open: b(d?.open), from: from ?? "09:00", to: to ?? "23:00" });
  }
  return ok({ days: out });
}

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
/** Cairo wall-clock time, whatever the server's zone. */
export function cairoNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}
export function fmtTime(t: string) {
  const m = mins(t);
  const h = Math.floor(m / 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = m % 60 ? `:${String(m % 60).padStart(2, "0")}` : "";
  return `${h12}${mm} ${h < 12 ? "ص" : "م"}`;
}
/** Open now? Handles shifts that run past midnight (counted from the previous day). */
export function openState(h: HoursSettings, now = cairoNow()) {
  const today = h.days[now.day];
  const yesterday = h.days[(now.day + 6) % 7];
  if (yesterday.open && mins(yesterday.to) < mins(yesterday.from) && now.minutes < mins(yesterday.to)) {
    return { open: true, until: yesterday.to };
  }
  if (today.open) {
    const f = mins(today.from);
    const t = mins(today.to);
    const inside = t > f ? now.minutes >= f && now.minutes < t : now.minutes >= f;
    if (inside) return { open: true, until: today.to };
    if (now.minutes < f) return { open: false, opensDay: now.day, opensAt: today.from };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (now.day + i) % 7;
    if (h.days[d].open) return { open: false, opensDay: d, opensAt: h.days[d].from };
  }
  return { open: false };
}

// ───────────── wifi ─────────────
export type WifiSettings = { ssid: string; password: string; security: "WPA" | "WEP" | "nopass"; hidden: boolean };
function wifi(raw: Record<string, unknown>): Result<WifiSettings> {
  const ssid = s(raw.ssid, 32);
  const security = raw.security === "WEP" ? "WEP" : raw.security === "nopass" ? "nopass" : "WPA";
  const password = security === "nopass" ? "" : s(raw.password, 63);
  if (!ssid) return fail("اكتب اسم الشبكة.");
  if (security === "WPA" && password.length < 8) return fail("باسورد الشبكة 8 حروف على الأقل.");
  return ok({ ssid, password, security, hidden: b(raw.hidden) });
}
const wifiEsc = (v: string) => v.replace(/([\\;,:"])/g, "\\$1");
/** Standard Wi-Fi QR payload that phone cameras join directly. */
export const wifiPayload = (w: WifiSettings) =>
  `WIFI:T:${w.security};S:${wifiEsc(w.ssid)};${w.security === "nopass" ? "" : `P:${wifiEsc(w.password)};`}${w.hidden ? "H:true;" : ""};`;

// ───────────── menu ─────────────
export type MenuItem = { id: string; name: string; price: number | null; desc: string; available: boolean };
export type MenuSection = { id: string; name: string; items: MenuItem[] };
export type MenuSettings = { sections: MenuSection[] };
function menu(raw: Record<string, unknown>): Result<MenuSettings> {
  const sections: MenuSection[] = [];
  let count = 0;
  for (const sec of arr(raw.sections).slice(0, 30) as Record<string, unknown>[]) {
    const name = s(sec?.name, 40);
    const items: MenuItem[] = [];
    for (const it of arr(sec?.items) as Record<string, unknown>[]) {
      const iname = s(it?.name, 60);
      if (!iname) continue;
      if (++count > 300) return fail("المنيو أكتر من 300 صنف.");
      items.push({ id: id(it?.id), name: iname, price: price(it?.price), desc: s(it?.desc, 140), available: it?.available !== false });
    }
    if (!name && items.length === 0) continue;
    if (!name) return fail("كل قسم محتاج اسم.");
    sections.push({ id: id(sec?.id), name, items });
  }
  return ok({ sections });
}

// ───────────── catalog ─────────────
export type Product = { id: string; name: string; price: number | null; desc: string; image: string; available: boolean };
export type CatalogSettings = { whatsapp: string; products: Product[] };
function catalog(raw: Record<string, unknown>): Result<CatalogSettings> {
  const whatsapp = mobile(raw.whatsapp);
  if (whatsapp && !isMobile(whatsapp)) return fail("رقم الواتساب لازم يكون 11 رقم ويبدأ بـ 01.");
  const products: Product[] = [];
  for (const p of arr(raw.products).slice(0, 100) as Record<string, unknown>[]) {
    const name = s(p?.name, 60);
    if (!name) continue;
    const image = s(p?.image, 500);
    products.push({
      id: id(p?.id),
      name,
      price: price(p?.price),
      desc: s(p?.desc, 300),
      image: image && httpsUrl(image) ? image : "",
      available: p?.available !== false,
    });
  }
  return ok({ whatsapp, products });
}

// ───────────── offers ─────────────
export type OfferSettings = { title: string; details: string; code: string; ends: string };
function offers(raw: Record<string, unknown>): Result<OfferSettings> {
  const title = s(raw.title, 60);
  const ends = s(raw.ends, 10);
  if (!title) return fail("اكتب عنوان العرض.");
  if (ends && !/^\d{4}-\d{2}-\d{2}$/.test(ends)) return fail("تاريخ النهاية مش مظبوط.");
  return ok({ title, details: s(raw.details, 200), code: s(raw.code, 20).toUpperCase(), ends });
}
/** Shown until the end of its last day, Cairo time. */
export function offerLive(o: OfferSettings, now = new Date()) {
  if (!o.title) return false;
  if (!o.ends) return true;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(now);
  return today <= o.ends;
}

// ───────────── tips ─────────────
export type TipsSettings = { label: string; handle: string; amounts: number[] };
function tips(raw: Record<string, unknown>): Result<TipsSettings> {
  const typed = toAsciiDigits(s(raw.handle, 60)).replace(/\s/g, "").toLowerCase();
  const asPhone = normalizeDigits(typed);
  const handle = isMobile(asPhone) ? asPhone : typed;
  const okHandle = isMobile(handle) || /^[a-z0-9._-]+@instapay$/.test(handle);
  if (!okHandle) return fail("اكتب رقم محفظة الفريق أو عنوان InstaPay بتاعه.");
  const amounts = (typeof raw.amounts === "string" ? raw.amounts.split(/[,،\s]+/) : arr(raw.amounts))
    .map((a) => price(a))
    .filter((a): a is number => a !== null && a > 0)
    .slice(0, 4);
  if (amounts.length === 0) return fail("اكتب مبلغ واحد على الأقل.");
  return ok({ label: s(raw.label, 40) || "بقشيش للفريق", handle, amounts });
}

// ───────────── card links ─────────────
export type CardLinksSettings = { links: { label: string; url: string }[] };
function cardLinks(raw: Record<string, unknown>): Result<CardLinksSettings> {
  const links: CardLinksSettings["links"] = [];
  for (const l of arr(raw.links).slice(0, 5) as Record<string, unknown>[]) {
    const label = s(l?.label, 40);
    const urlRaw = s(l?.url, 500);
    if (!label && !urlRaw) continue;
    const url = httpsUrl(urlRaw);
    if (!label || !url) return fail("كل رابط محتاج اسم ورابط يبدأ بـ https://");
    links.push({ label, url });
  }
  if (links.length === 0) return fail("ضيف رابط واحد على الأقل.");
  return ok({ links });
}

// ───────────── vcard ─────────────
export type VcardSettings = { name: string; title: string; phone: string; email: string; website: string; address: string };
function vcard(raw: Record<string, unknown>): Result<VcardSettings> {
  const phone = mobile(raw.phone);
  const email = s(raw.email, 80);
  const website = s(raw.website, 200);
  if (!s(raw.name, 60)) return fail("اكتب الاسم اللي هيتحفظ.");
  if (phone && !isMobile(phone)) return fail("رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("الإيميل مش مظبوط.");
  if (website && !httpsUrl(website)) return fail("الموقع لازم يبدأ بـ https://");
  return ok({ name: s(raw.name, 60), title: s(raw.title, 60), phone, email, website, address: s(raw.address, 160) });
}
const vEsc = (v: string) => v.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
export function vcardText(v: VcardSettings, org: string) {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${vEsc(v.name)}`,
    `N:${vEsc(v.name)};;;;`,
    `ORG:${vEsc(org)}`,
    v.title && `TITLE:${vEsc(v.title)}`,
    v.phone && `TEL;TYPE=CELL:+2${v.phone}`,
    v.email && `EMAIL:${vEsc(v.email)}`,
    v.website && `URL:${vEsc(v.website)}`,
    v.address && `ADR;TYPE=WORK:;;${vEsc(v.address)};;;;`,
    "END:VCARD",
  ]
    .filter(Boolean)
    .join("\r\n");
}

// ───────────── whatsapp order / booking ─────────────
export type WhatsappOrderSettings = { whatsapp: string; note: string };
function whatsappOrder(raw: Record<string, unknown>): Result<WhatsappOrderSettings> {
  const whatsapp = mobile(raw.whatsapp);
  if (!isMobile(whatsapp)) return fail("اكتب رقم الواتساب اللي الطلبات هتوصله.");
  return ok({ whatsapp, note: s(raw.note, 120) });
}
export type BookingSettings = { whatsapp: string; kind: "table" | "appointment"; daysAhead: number; note: string };
function booking(raw: Record<string, unknown>): Result<BookingSettings> {
  const whatsapp = mobile(raw.whatsapp);
  if (!isMobile(whatsapp)) return fail("اكتب رقم الواتساب اللي الحجوزات هتوصله.");
  const daysAhead = Math.min(60, Math.max(1, Math.round(Number(toAsciiDigits(String(raw.daysAhead ?? "14"))) || 14)));
  return ok({ whatsapp, kind: raw.kind === "appointment" ? "appointment" : "table", daysAhead, note: s(raw.note, 120) });
}
export const waLink = (number: string, text: string) => `https://wa.me/2${number}?text=${encodeURIComponent(text)}`;

// ───────────── reviews ─────────────
export type ReviewsSettings = { googleUrl: string; threshold: number };
function reviews(raw: Record<string, unknown>): Result<ReviewsSettings> {
  const url = httpsUrl(s(raw.googleUrl, 500));
  if (!url || !/(google\.[a-z.]+|goo\.gl|g\.page)\//.test(url)) return fail("حط رابط التقييم من صفحة محلك على جوجل ماب.");
  const threshold = [3, 4, 5].includes(Number(raw.threshold)) ? Number(raw.threshold) : 4;
  return ok({ googleUrl: url, threshold });
}

// ───────────── proof / invoice ─────────────
export type ProofSettings = { note: string };
export type InvoiceSettings = Record<string, never>;

// ───────────── bilingual ─────────────
export type BilingualSettings = { name_en: string; cta_en: string; holder_en: string };
function bilingual(raw: Record<string, unknown>): Result<BilingualSettings> {
  const name_en = s(raw.name_en, 80);
  if (!name_en) return fail("اكتب اسم البيزنس بالإنجليزي.");
  return ok({ name_en, cta_en: s(raw.cta_en, 40) || "Pay with your wallet", holder_en: s(raw.holder_en, 80) });
}

export const PARSERS: Record<AddonKey, (raw: Record<string, unknown>) => Result<unknown>> = {
  social,
  hours,
  wifi,
  menu,
  catalog,
  offers,
  tips,
  card_links: cardLinks,
  vcard,
  whatsapp_order: whatsappOrder,
  booking,
  reviews,
  proof: (raw) => ok({ note: s(raw.note, 160) }),
  invoice: () => ok({}),
  bilingual,
};

export type AddonSettingsMap = {
  social: SocialSettings;
  hours: HoursSettings;
  wifi: WifiSettings;
  menu: MenuSettings;
  catalog: CatalogSettings;
  offers: OfferSettings;
  tips: TipsSettings;
  card_links: CardLinksSettings;
  vcard: VcardSettings;
  whatsapp_order: WhatsappOrderSettings;
  booking: BookingSettings;
  reviews: ReviewsSettings;
  proof: ProofSettings;
  invoice: InvoiceSettings;
  bilingual: BilingualSettings;
};
