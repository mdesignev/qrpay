import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { IS_DEMO } from "./env";
import { demo } from "./demo-store";
import { asUser } from "./db";
import { createClient } from "./server-db";
import { ADDONS, isAddonActive, type Addon, type AddonKey, type MerchantAddon } from "./addons";
import { billingOf, envBillingDest, type BillingDest } from "./billing";
import { ADDON_PRICE_YEARLY } from "./plans";
import { PLANS, type PlanId, type Plans } from "./plans";
import type { EventName, InboxItem, Invoice, LockedPage, Merchant, PaymentMethod, PaymentRequest, PublicPage, Stats } from "./types";
import type { MethodKind } from "./methods";

export type Session = { userId: string; email: string | null; phone: string | null; merchant: Merchant | null };

/** Current signed-in merchant (or the demo merchant). null = signed out. */
export async function getSession(): Promise<Session | null> {
  await connection(); // always per-request
  if (IS_DEMO) {
    const d = demo();
    return { userId: d.merchant.id, email: "demo@qrpay.local", phone: null, merchant: d.merchant };
  }
  const backend = await createClient();
  const user = backend.user;
  if (!user) return null;
  const { data } = await backend.from("merchants").select("*").eq("id", user.id).maybeSingle();
  return { userId: user.id, email: user.email, phone: null, merchant: (data as Merchant) ?? null };
}

/**
 * For merchant pages: the session with its merchant, or a redirect. Pages render alongside the
 * dashboard layout, so they can't rely on the layout's own redirect having run first.
 */
export async function requireMerchant(next = "/dashboard"): Promise<Session & { merchant: Merchant }> {
  const s = await getSession();
  if (!s) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!s.merchant) redirect("/onboarding");
  return s as Session & { merchant: Merchant };
}

export async function getMethods(merchantId: string): Promise<PaymentMethod[]> {
  if (IS_DEMO) return [...demo().methods].sort((a, b) => a.position - b.position);
  const backend = await createClient();
  const { data, error } = await backend
    .from("payment_methods")
    .select("*")
    .eq("merchant_id", merchantId)
    .order("position")
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as PaymentMethod[];
}

export async function getStats(): Promise<Stats> {
  if (IS_DEMO) {
    const { events } = demo();
    const day = 86_400_000;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() - (6 - i) * day));
    const recent = events.filter((e) => e.at >= days[0].getTime());
    const counts = new Map<MethodKind, number>();
    recent.forEach((e) => e.kind && counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1));
    return {
      views7d: recent.filter((e) => e.event === "view").length,
      viewsTotal: events.filter((e) => e.event === "view").length,
      daily: days.map((d) => ({
        day: d.toISOString().slice(0, 10),
        views: recent.filter((e) => e.event === "view" && e.at >= d.getTime() && e.at < d.getTime() + day).length,
      })),
      byMethod: [...counts.entries()].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
    };
  }
  const backend = await createClient();
  const { data, error } = await backend.rpc("merchant_stats", { p_days: 7 });
  if (error) throw error;
  const d = data as { views: number; viewsTotal?: number; daily: { day: string; views: number }[]; byMethod: { kind: MethodKind; count: number }[] };
  return { views7d: d.views, viewsTotal: d.viewsTotal ?? d.views, daily: d.daily ?? [], byMethod: d.byMethod ?? [] };
}

export async function getPublicPage(slug: string): Promise<PublicPage | LockedPage | null> {
  if (IS_DEMO) {
    const d = demo();
    if (slug.toLowerCase() !== d.merchant.slug) return null;
    if (!billingOf(d.merchant).live) {
      const { business_name, brand_color } = d.merchant;
      return { locked: true, merchant: { slug: d.merchant.slug, business_name, brand_color } };
    }
    const addons =
      d.merchant.plan === "ultimate"
        ? Object.fromEntries(d.addons.filter((a) => isAddonActive(a)).map((a) => [a.addon_key, a.settings]))
        : {};
    return {
      merchant: d.merchant,
      methods: d.methods.filter((m) => m.is_active).map(({ id, kind, handle, link }) => ({ id, kind, handle, link })),
      addons,
    };
  }
  const backend = await createClient();
  const { data, error } = await backend.rpc("get_public_page", { p_slug: slug });
  if (error || !data) return null;
  return data as PublicPage | LockedPage;
}

export async function getPaymentRequests(merchantId: string): Promise<PaymentRequest[]> {
  if (IS_DEMO) return [...demo().requests].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const backend = await createClient();
  const { data, error } = await backend
    .from("payment_requests")
    .select("*")
    .eq("merchant_id", merchantId)
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) throw error;
  return (data ?? []) as PaymentRequest[];
}

export async function logEvent(slug: string, event: EventName, kind: MethodKind | null) {
  if (IS_DEMO) {
    if (slug === demo().merchant.slug && billingOf(demo().merchant).live) demo().events.push({ event, kind, at: Date.now() });
    return;
  }
  const backend = await createClient();
  await backend.rpc("log_page_event", { p_slug: slug, p_event: event, p_kind: kind });
}

// ───────────────────────── plans & settings (editable in /admin) ─────────────────────────

type PlanRow = {
  id: PlanId;
  name: string;
  tagline: string;
  features: string[];
  method_limit: number | null;
  branding: boolean;
  addons: boolean;
};

export async function getPlans(): Promise<Plans> {
  await connection(); // prices are edited from /admin, so never bake them in at build time
  if (IS_DEMO) return demo().plans;
  const backend = await createClient();
  const [plans, prices] = await Promise.all([
    backend.from("plans").select("*"),
    backend.from("plan_prices").select("plan, cycle, amount"),
  ]);
  if (plans.error || prices.error || !plans.data?.length) return PLANS;
  const price = (id: PlanId, cycle: string, fallback: number) =>
    prices.data.find((r: { plan: string; cycle: string; amount: number }) => r.plan === id && r.cycle === cycle)?.amount ?? fallback;
  const out = structuredClone(PLANS);
  for (const r of plans.data as PlanRow[]) {
    out[r.id] = {
      ...out[r.id],
      name: r.name,
      tagline: r.tagline,
      features: r.features,
      methodLimit: r.method_limit ?? Number.POSITIVE_INFINITY,
      branding: r.branding,
      addons: r.addons,
      monthly: price(r.id, "monthly", out[r.id].monthly),
      annual: price(r.id, "annual", out[r.id].annual),
    };
  }
  return out;
}

export async function getBillingDest(): Promise<BillingDest> {
  const env = envBillingDest();
  const pick = (saved: string | undefined, fallback: string) => (saved && saved.trim() ? saved.trim() : fallback);
  if (IS_DEMO) {
    const st = demo().settings;
    return {
      instapay: pick(st.instapay, env.instapay),
      wallet: pick(st.wallet, env.wallet),
      holder: pick(st.holder, env.holder),
      fawry: st.fawry ?? env.fawry,
    };
  }
  const backend = await createClient();
  const { data } = await backend.from("app_settings").select("key, value");
  const get = (k: string) => data?.find((r: { key: string; value: string }) => r.key === k)?.value;
  return {
    instapay: pick(get("billing_instapay"), env.instapay),
    wallet: pick(get("billing_wallet"), env.wallet),
    holder: pick(get("billing_holder"), env.holder),
    fawry: get("fawry_enabled") === "1" || env.fawry,
  };
}

// ───────────────────────── staff ─────────────────────────

/** In demo mode the demo user is staff, so /admin can be tried. */
export async function isStaff(): Promise<boolean> {
  if (IS_DEMO) return true;
  const backend = await createClient();
  const { data } = await backend.rpc("is_staff");
  return data === true;
}

export type AdminRequest = PaymentRequest & { merchant: Pick<Merchant, "business_name" | "slug" | "paid_until"> | null };

export async function adminRequests(status: "pending" | "all"): Promise<AdminRequest[]> {
  if (IS_DEMO) {
    const d = demo();
    return d.requests
      .filter((r) => status === "all" || r.status === "pending")
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((r) => ({ ...r, merchant: { business_name: d.merchant.business_name, slug: d.merchant.slug, paid_until: d.merchant.paid_until } }));
  }
  const backend = await createClient();
  const { user } = backend;
  // Runs as the signed-in staff member, so the "staff: read" policies decide what is visible.
  const rows = await asUser(user?.id ?? null, (tx) => tx`
    select r.*, json_build_object('business_name', m.business_name, 'slug', m.slug, 'paid_until', m.paid_until) as merchant
    from public.payment_requests r left join public.merchants m on m.id = r.merchant_id
    where ${status === "pending" ? tx`r.status = 'pending'` : tx`true`}
    order by r.created_at ${status === "pending" ? tx`asc` : tx`desc`}
    limit 100`);
  const list = Array.from(rows) as unknown as AdminRequest[];
  // Transfer screenshots are private: staff get links that expire in an hour.
  const paths = list.map((r) => r.proof_path).filter((p): p is string => !!p);
  if (paths.length) {
    const { data: signed } = await backend.storage.from("proofs").createSignedUrls(paths, 3600);
    const byPath = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
    for (const r of list) if (r.proof_path) r.proof_path = byPath.get(r.proof_path) ?? null;
  }
  return list;
}

export type VisitTotals = { total: number; last7: number; today: number; byMerchant: Record<string, { total: number; last7: number }> };

/** Page visits across every merchant, for /admin. Staff read page_events through their own policy. */
export async function adminVisits(): Promise<VisitTotals> {
  if (IS_DEMO) {
    const d = demo();
    const views = d.events.filter((e) => e.event === "view");
    const week = Date.now() - 7 * 86_400_000;
    const midnight = new Date().setHours(0, 0, 0, 0);
    const last7 = views.filter((e) => e.at >= week).length;
    return {
      total: views.length,
      last7,
      today: views.filter((e) => e.at >= midnight).length,
      byMerchant: { [d.merchant.id]: { total: views.length, last7 } },
    };
  }
  const { user } = await createClient();
  const rows = await asUser(user?.id ?? null, (tx) => tx`
    select merchant_id,
           count(*)::int as total,
           count(*) filter (where created_at >= now() - interval '7 days')::int as last7,
           count(*) filter (where created_at >= date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo')::int as today
    from public.page_events where event = 'view' group by merchant_id`);
  const out: VisitTotals = { total: 0, last7: 0, today: 0, byMerchant: {} };
  for (const r of rows as unknown as { merchant_id: string; total: number; last7: number; today: number }[]) {
    out.total += r.total;
    out.last7 += r.last7;
    out.today += r.today;
    out.byMerchant[r.merchant_id] = { total: r.total, last7: r.last7 };
  }
  return out;
}

export async function adminMerchants(): Promise<Merchant[]> {
  if (IS_DEMO) return [demo().merchant];
  const backend = await createClient();
  const { data, error } = await backend.from("merchants").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw error;
  return (data ?? []) as Merchant[];
}

// ───────────────────────── add-ons ─────────────────────────

export async function getAddonCatalog(): Promise<Addon[]> {
  if (IS_DEMO) return demo().catalog;
  const backend = await createClient();
  const { data, error } = await backend.from("addons").select("key, name, description, available").order("sort");
  if (error || !data?.length) return ADDONS;
  return data as Addon[];
}

export async function getMerchantAddons(merchantId: string): Promise<MerchantAddon[]> {
  if (IS_DEMO) return demo().addons;
  const backend = await createClient();
  const { data, error } = await backend
    .from("merchant_addons")
    .select("addon_key, active_until, settings")
    .eq("merchant_id", merchantId);
  if (error) throw error;
  return (data ?? []) as MerchantAddon[];
}

export async function getMerchantAddon(merchantId: string, key: AddonKey) {
  return (await getMerchantAddons(merchantId)).find((a) => a.addon_key === key);
}

export async function getAddonPrice(): Promise<number> {
  if (IS_DEMO) return demo().settings.addonPrice ?? ADDON_PRICE_YEARLY;
  const backend = await createClient();
  const { data } = await backend.from("app_settings").select("value").eq("key", "addon_price").maybeSingle();
  const n = Number(data?.value);
  return Number.isInteger(n) && n > 0 ? n : ADDON_PRICE_YEARLY;
}

// ───────────────────────── add-on content ─────────────────────────

export async function getInbox(merchantId: string): Promise<InboxItem[]> {
  if (IS_DEMO) return [...demo().inbox].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const backend = await createClient();
  const { data, error } = await backend
    .from("addon_inbox")
    .select("*")
    .eq("merchant_id", merchantId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  const items = (data ?? []) as InboxItem[];
  // Proof screenshots live in a private bucket: hand the merchant short-lived links.
  const paths = items.filter((i) => i.file_path).map((i) => i.file_path!);
  if (paths.length) {
    const { data: signed } = await backend.storage.from("proofs").createSignedUrls(paths, 3600);
    const byPath = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
    for (const i of items) if (i.file_path) i.file_path = byPath.get(i.file_path) ?? null;
  }
  return items;
}

export async function getInvoices(merchantId: string): Promise<Invoice[]> {
  if (IS_DEMO) return [...demo().invoices].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const backend = await createClient();
  const { data, error } = await backend
    .from("invoices")
    .select("id, amount, ref, note, paid, created_at")
    .eq("merchant_id", merchantId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []).map((r: Invoice) => ({ ...r, amount: Number(r.amount) })) as Invoice[];
}

/** Public invoice for /[slug]/i/[id]; null unless the invoice add-on is live. */
export async function getPublicInvoice(slug: string, id: string): Promise<Invoice | null> {
  if (IS_DEMO) {
    const d = demo();
    const live =
      slug.toLowerCase() === d.merchant.slug &&
      d.merchant.plan === "ultimate" &&
      billingOf(d.merchant).live &&
      isAddonActive(d.addons.find((a) => a.addon_key === "invoice"));
    return live ? (d.invoices.find((i) => i.id === id) ?? null) : null;
  }
  const backend = await createClient();
  const { data } = await backend.rpc("get_invoice", { p_slug: slug, p_id: id });
  return data ? ({ ...(data as Invoice), amount: Number((data as Invoice).amount) } as Invoice) : null;
}
