"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AUTH_CHANNEL, IS_DEMO } from "@/lib/env";
import { demo, demoApplyReview } from "@/lib/demo-store";
import type { AddonKey } from "@/lib/addons";
import {
  getAddonCatalog,
  getAddonPrice,
  getBillingDest,
  getPlans,
  getSession,
  logEvent,
} from "@/lib/data";
import { METHOD_KINDS, normalizeDigits, toAsciiDigits, validateHandle, validateInstapayLink, type MethodKind } from "@/lib/methods";
import { isPlanId } from "@/lib/plans";
import { normalizeSlug, validateSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import type { EventName } from "@/lib/types";

export type FormState = { error?: string; ok?: boolean; step?: "code"; target?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function safeNext(raw: string) {
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
}

// ───────────────────────── auth ─────────────────────────

export async function sendCode(_: FormState, fd: FormData): Promise<FormState> {
  if (IS_DEMO) redirect("/dashboard");
  const raw = str(fd, "target");
  const supabase = await createClient();
  if (AUTH_CHANNEL === "phone") {
    const local = normalizeDigits(raw);
    if (!/^01[0125]\d{8}$/.test(local)) return { error: "اكتب رقم موبايل مصري صحيح (11 رقم)." };
    const phone = "+2" + local;
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) return { error: "مقدرناش نبعت الكود دلوقتي. جرّب تاني بعد دقيقة." };
    return { step: "code", target: phone };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return { error: "اكتب إيميل صحيح." };
  const { error } = await supabase.auth.signInWithOtp({ email: raw, options: { shouldCreateUser: true } });
  if (error) return { error: "مقدرناش نبعت الكود دلوقتي. جرّب تاني بعد دقيقة." };
  return { step: "code", target: raw };
}

export async function verifyCode(_: FormState, fd: FormData): Promise<FormState> {
  if (IS_DEMO) redirect("/dashboard");
  const target = str(fd, "target");
  const token = toAsciiDigits(str(fd, "code")).replace(/\s/g, "");
  const next = safeNext(str(fd, "next"));
  const supabase = await createClient();
  const { error } =
    AUTH_CHANNEL === "phone"
      ? await supabase.auth.verifyOtp({ phone: target, token, type: "sms" })
      : await supabase.auth.verifyOtp({ email: target, token, type: "email" });
  if (error) return { step: "code", target, error: "الكود غلط أو انتهت صلاحيته." };
  redirect(next);
}

export async function signOut() {
  if (!IS_DEMO) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

// ───────────────────────── merchant profile ─────────────────────────

function readProfile(fd: FormData) {
  const business_name = str(fd, "business_name");
  const account_holder_name = str(fd, "account_holder_name");
  const slug = normalizeSlug(str(fd, "slug"));
  const category = str(fd, "category") || null;
  const city = str(fd, "city") || null;
  if (business_name.length < 2) return { error: "اكتب اسم البيزنس." } as const;
  if (account_holder_name.length < 2) return { error: "اكتب اسم صاحب الحساب زي ما بيظهر في InstaPay أو المحفظة." } as const;
  const slugError = validateSlug(slug);
  if (slugError) return { error: slugError } as const;
  return { value: { business_name, account_holder_name, slug, category, city } } as const;
}

export async function createMerchant(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = readProfile(fd);
  if ("error" in parsed) return { error: parsed.error };
  if (IS_DEMO) {
    Object.assign(demo().merchant, parsed.value);
    redirect("/dashboard/wallets");
  }
  const session = await getSession();
  if (!session) redirect("/login");
  const supabase = await createClient();
  const { error } = await supabase.from("merchants").insert({ id: session.userId, ...parsed.value });
  if (error) {
    if (error.code === "23505") return { error: "الرابط ده مستخدم، اختار رابط تاني." };
    return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };
  }
  redirect("/dashboard/wallets");
}

export async function updateMerchant(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = readProfile(fd);
  if ("error" in parsed) return { error: parsed.error };
  const cta_text = str(fd, "cta_text") || "ادفع بمحفظتك";
  const brand_color = /^#[0-9a-f]{6}$/i.test(str(fd, "brand_color")) ? str(fd, "brand_color") : "#0B1A8C";
  const patch = { ...parsed.value, cta_text, brand_color };
  if (IS_DEMO) {
    Object.assign(demo().merchant, patch);
  } else {
    const session = await getSession();
    if (!session?.merchant) redirect("/onboarding");
    const supabase = await createClient();
    const { error } = await supabase.from("merchants").update(patch).eq("id", session.userId);
    if (error) {
      if (error.code === "23505") return { error: "الرابط ده مستخدم، اختار رابط تاني." };
      return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };
    }
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveQrStyle(input: { brand_color: string; cta_text: string }): Promise<FormState> {
  const brand_color = /^#[0-9a-f]{6}$/i.test(input.brand_color) ? input.brand_color : "#0B1A8C";
  const cta_text = input.cta_text.trim().slice(0, 40) || "ادفع بمحفظتك";
  if (IS_DEMO) {
    Object.assign(demo().merchant, { brand_color, cta_text });
    return { ok: true };
  }
  const session = await getSession();
  if (!session?.merchant) return { error: "سجّل دخول الأول." };
  const supabase = await createClient();
  const { error } = await supabase.from("merchants").update({ brand_color, cta_text }).eq("id", session.userId);
  if (error) return { error: "حصلت مشكلة في الحفظ." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function uploadLogo(_: FormState, fd: FormData): Promise<FormState> {
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "اختار صورة." };
  if (file.size > 1_000_000) return { error: "الصورة لازم تكون أقل من 1 ميجا." };
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { error: "استخدم PNG أو JPG أو WEBP." };
  if (IS_DEMO) return { error: "رفع الشعار بيشتغل بعد ربط Supabase." };
  const session = await getSession();
  if (!session?.merchant) return { error: "سجّل دخول الأول." };
  const supabase = await createClient();
  const ext = file.type.split("/")[1];
  const path = `${session.userId}/logo-${Date.now()}.${ext}`;
  const up = await supabase.storage.from("logos").upload(path, file, { upsert: true, contentType: file.type });
  if (up.error) return { error: "مقدرناش نرفع الصورة." };
  const { data } = supabase.storage.from("logos").getPublicUrl(path);
  await supabase.from("merchants").update({ logo_url: data.publicUrl }).eq("id", session.userId);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ───────────────────────── payment methods ─────────────────────────

export async function addMethod(_: FormState, fd: FormData): Promise<FormState> {
  const kind = str(fd, "kind") as MethodKind;
  if (!METHOD_KINDS.includes(kind)) return { error: "اختار وسيلة الدفع." };
  const handle = validateHandle(kind, str(fd, "handle"));
  if (!handle.ok) return { error: handle.error };
  const link = kind === "instapay" ? validateInstapayLink(str(fd, "link")) : ({ ok: true, value: null } as const);
  if (!link.ok) return { error: link.error };

  if (IS_DEMO) {
    const d = demo();
    if (d.methods.length >= (await getPlans())[d.merchant.plan].methodLimit) return { error: "LIMIT" };
    d.methods.push({
      id: crypto.randomUUID(),
      merchant_id: d.merchant.id,
      kind,
      handle: handle.value,
      link: link.value,
      position: d.methods.length,
      is_active: true,
    });
  } else {
    const session = await getSession();
    if (!session?.merchant) redirect("/onboarding");
    const supabase = await createClient();
    const { count } = await supabase
      .from("payment_methods")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", session.userId);
    const { error } = await supabase.from("payment_methods").insert({
      merchant_id: session.userId,
      kind,
      handle: handle.value,
      link: link.value,
      position: count ?? 0,
    });
    if (error) return { error: error.message.includes("METHOD_LIMIT_REACHED") ? "LIMIT" : "حصلت مشكلة في الحفظ." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteMethod(id: string) {
  if (IS_DEMO) {
    const d = demo();
    d.methods = d.methods.filter((m) => m.id !== id);
  } else {
    const supabase = await createClient();
    await supabase.from("payment_methods").delete().eq("id", id);
  }
  revalidatePath("/", "layout");
}

export async function toggleMethod(id: string, active: boolean) {
  if (IS_DEMO) {
    const m = demo().methods.find((x) => x.id === id);
    if (m) m.is_active = active;
  } else {
    const supabase = await createClient();
    await supabase.from("payment_methods").update({ is_active: active }).eq("id", id);
  }
  revalidatePath("/", "layout");
}

// ───────────────────────── public page analytics ─────────────────────────

const EVENTS: EventName[] = ["view", "method_select", "copy", "open_link"];

export async function track(slug: string, event: EventName, kind: MethodKind | null = null) {
  if (!EVENTS.includes(event)) return;
  if (kind && !METHOD_KINDS.includes(kind)) return;
  await logEvent(slug.slice(0, 30), event, kind);
}

// ───────────────────────── onboarding journey ─────────────────────────

export async function checkSlug(raw: string): Promise<{ slug: string; ok: boolean; error?: string }> {
  const slug = normalizeSlug(raw);
  const err = validateSlug(slug);
  if (err) return { slug, ok: false, error: err };
  if (IS_DEMO) return { slug, ok: true };
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_slug_available", { p_slug: slug });
  return data === false ? { slug, ok: false, error: "الرابط ده مستخدم، جرّب تاني." } : { slug, ok: true };
}

export type OnboardingInput = {
  business_name: string;
  category: string;
  account_holder_name: string;
  slug: string;
  methods: { kind: MethodKind; handle: string }[];
};

export async function completeOnboarding(input: OnboardingInput): Promise<FormState> {
  const fd = new FormData();
  fd.set("business_name", input.business_name);
  fd.set("account_holder_name", input.account_holder_name);
  fd.set("slug", input.slug);
  fd.set("category", input.category);
  const parsed = readProfile(fd);
  if ("error" in parsed) return { error: parsed.error };

  const methods: { kind: MethodKind; handle: string }[] = [];
  for (const m of input.methods.slice(0, 2)) {
    if (!METHOD_KINDS.includes(m.kind)) continue;
    const h = validateHandle(m.kind, m.handle);
    if (!h.ok) return { error: h.error };
    methods.push({ kind: m.kind, handle: h.value });
  }

  if (IS_DEMO) {
    const d = demo();
    Object.assign(d.merchant, parsed.value);
    d.methods = methods.map((m, i) => ({
      id: crypto.randomUUID(), merchant_id: d.merchant.id, kind: m.kind, handle: m.handle, link: null, position: i, is_active: true,
    }));
    redirect("/dashboard?welcome=1");
  }

  const session = await getSession();
  if (!session) redirect("/login?next=/onboarding");
  const supabase = await createClient();
  const { error } = await supabase.from("merchants").insert({ id: session.userId, ...parsed.value });
  if (error) {
    if (error.code === "23505") return { error: "الرابط ده مستخدم، اختار رابط تاني." };
    return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };
  }
  if (methods.length) {
    await supabase.from("payment_methods").insert(
      methods.map((m, i) => ({ merchant_id: session.userId, kind: m.kind, handle: m.handle, position: i })),
    );
  }
  redirect("/dashboard?welcome=1");
}

// ───────────────────────── subscription ─────────────────────────

/** Merchant reports a payment; staff confirm it. The amount is set from the price table, not the form. */
export async function requestPayment(_: FormState, fd: FormData): Promise<FormState> {
  const plan = str(fd, "plan");
  const cycle = str(fd, "cycle") === "annual" ? "annual" : "monthly";
  const method = str(fd, "method") === "fawry" ? "fawry" : "transfer";
  const reference = toAsciiDigits(str(fd, "reference")).replace(/\s/g, "");
  if (!isPlanId(plan)) return { error: "اختار الخطة." };
  if (method === "fawry" && !(await getBillingDest()).fawry) return { error: "الدفع بفوري لسه مش متاح. استخدم التحويل." };
  if (reference.length < 3 || reference.length > 80)
    return {
      error:
        method === "fawry"
          ? "اكتب الرقم المرجعي اللي في إيصال فوري."
          : "اكتب الرقم اللي حوّلت منه أو رقم العملية اللي في رسالة التحويل.",
    };

  if (IS_DEMO) {
    const d = demo();
    if (d.requests.some((r) => r.status === "pending" && r.kind === "subscription")) return { error: "عندك طلب لسه بنراجعه." };
    const price = (await getPlans())[plan];
    d.requests.push({
      id: crypto.randomUUID(),
      merchant_id: d.merchant.id,
      kind: "subscription",
      plan,
      cycle,
      addon_key: null,
      amount: cycle === "annual" ? price.annual : price.monthly,
      method,
      reference,
      status: "pending",
      note: null,
      created_at: new Date().toISOString(),
      reviewed_at: null,
    });
    revalidatePath("/dashboard", "layout");
    return { ok: true };
  }

  const session = await getSession();
  if (!session?.merchant) redirect("/onboarding");
  const supabase = await createClient();
  // amount is overwritten by the fill_request_amount trigger; 0 only satisfies the column.
  const { error } = await supabase
    .from("payment_requests")
    .insert({ merchant_id: session.userId, plan, cycle, method, reference, amount: 0 });
  if (error) {
    if (error.code === "23505") return { error: "عندك طلب لسه بنراجعه." };
    return { error: "مقدرناش نسجّل الطلب. جرّب تاني." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/**
 * Demo mode only: plays the staff side so the whole cycle can be tried locally.
 * In production, review happens in /admin through public.staff_review_payment().
 */
export async function demoReview(fd: FormData) {
  if (!IS_DEMO) return;
  demoApplyReview(str(fd, "id"), str(fd, "approve") === "1", null);
  revalidatePath("/", "layout");
}

/** Demo mode only: jump the subscription to a state to preview the banners and the paused page. */
export async function demoSetState(fd: FormData) {
  if (!IS_DEMO) return;
  const m = demo().merchant;
  const hour = 3_600_000;
  const state = str(fd, "state");
  m.paid_until =
    state === "unpaid"
      ? null
      : new Date(
          Date.now() + (state === "soon" ? 3 * 24 * hour : state === "grace" ? -10 * hour : state === "expired" ? -72 * hour : 20 * 24 * hour),
        ).toISOString();
  revalidatePath("/", "layout");
}

// ───────────────────────── add-ons ─────────────────────────

export async function requestAddon(_: FormState, fd: FormData): Promise<FormState> {
  const key = str(fd, "addon") as AddonKey;
  const method = str(fd, "method") === "fawry" ? "fawry" : "transfer";
  const reference = toAsciiDigits(str(fd, "reference")).replace(/\s/g, "");
  const session = await getSession();
  if (!session?.merchant) redirect("/onboarding");
  if (session.merchant.plan !== "ultimate") return { error: "الإضافات متاحة في خطة التيميت بس." };
  const addon = (await getAddonCatalog()).find((a) => a.key === key && a.available);
  if (!addon) return { error: "الإضافة دي مش متاحة دلوقتي." };
  if (method === "fawry" && !(await getBillingDest()).fawry) return { error: "الدفع بفوري لسه مش متاح. استخدم التحويل." };
  if (reference.length < 3 || reference.length > 80)
    return { error: "اكتب الرقم اللي حوّلت منه أو رقم العملية اللي في رسالة التحويل." };

  if (IS_DEMO) {
    const d = demo();
    if (d.requests.some((r) => r.status === "pending" && r.addon_key === key)) return { error: "طلب الإضافة دي لسه بنراجعه." };
    d.requests.push({
      id: crypto.randomUUID(),
      merchant_id: d.merchant.id,
      kind: "addon",
      plan: null,
      cycle: null,
      addon_key: key,
      amount: await getAddonPrice(),
      method,
      reference,
      status: "pending",
      note: null,
      created_at: new Date().toISOString(),
      reviewed_at: null,
    });
  } else {
    const supabase = await createClient();
    const { error } = await supabase
      .from("payment_requests")
      .insert({ merchant_id: session.userId, kind: "addon", addon_key: key, method, reference, amount: 0 });
    if (error) {
      if (error.code === "23505") return { error: "طلب الإضافة دي لسه بنراجعه." };
      return { error: "مقدرناش نسجّل الطلب. جرّب تاني." };
    }
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
