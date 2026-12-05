import "server-only";
import { connection } from "next/server";
import { IS_DEMO } from "./env";
import { demo } from "./demo-store";
import { createClient } from "./supabase/server";
import type { EventName, Merchant, PaymentMethod, PublicPage, Stats } from "./types";
import type { MethodKind } from "./methods";

export type Session = { userId: string; email: string | null; phone: string | null; merchant: Merchant | null };

/** Current signed-in merchant (or the demo merchant). null = signed out. */
export async function getSession(): Promise<Session | null> {
  await connection(); // always per-request
  if (IS_DEMO) {
    const d = demo();
    return { userId: d.merchant.id, email: "demo@qrpay.local", phone: null, merchant: d.merchant };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("merchants").select("*").eq("id", user.id).maybeSingle();
  return { userId: user.id, email: user.email ?? null, phone: user.phone ?? null, merchant: (data as Merchant) ?? null };
}

export async function getMethods(merchantId: string): Promise<PaymentMethod[]> {
  if (IS_DEMO) return [...demo().methods].sort((a, b) => a.position - b.position);
  const supabase = await createClient();
  const { data, error } = await supabase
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
      daily: days.map((d) => ({
        day: d.toISOString().slice(0, 10),
        views: recent.filter((e) => e.event === "view" && e.at >= d.getTime() && e.at < d.getTime() + day).length,
      })),
      byMethod: [...counts.entries()].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("merchant_stats", { p_days: 7 });
  if (error) throw error;
  const d = data as { views: number; daily: { day: string; views: number }[]; byMethod: { kind: MethodKind; count: number }[] };
  return { views7d: d.views, daily: d.daily ?? [], byMethod: d.byMethod ?? [] };
}

export async function getPublicPage(slug: string): Promise<PublicPage | null> {
  if (IS_DEMO) {
    const d = demo();
    if (slug.toLowerCase() !== d.merchant.slug) return null;
    return {
      merchant: d.merchant,
      methods: d.methods.filter((m) => m.is_active).map(({ id, kind, handle, link }) => ({ id, kind, handle, link })),
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_page", { p_slug: slug });
  if (error || !data) return null;
  return data as PublicPage;
}

export async function logEvent(slug: string, event: EventName, kind: MethodKind | null) {
  if (IS_DEMO) {
    if (slug === demo().merchant.slug) demo().events.push({ event, kind, at: Date.now() });
    return;
  }
  const supabase = await createClient();
  await supabase.rpc("log_page_event", { p_slug: slug, p_event: event, p_kind: kind });
}
