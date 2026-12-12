"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { IS_DEMO } from "@/lib/env";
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
import { METHOD_KINDS, toAsciiDigits, validateHandle, validatePayLink, type MethodKind } from "@/lib/methods";
import { normalizePageTheme, type PageTheme } from "@/lib/page-theme";
import { normalizeQrStyle, type QrStyle } from "@/lib/qr-style";
import { isPlanId } from "@/lib/plans";
import { normalizeSlug, validateSlug } from "@/lib/slug";
import { sendSignInCode, signOut as endSession, verifySignInCode } from "@/lib/auth";
import { notifyStaff } from "@/lib/notify";
import { createClient } from "@/lib/server-db";
import type { EventName } from "@/lib/types";

export type FormState = { error?: string; ok?: boolean; step?: "code"; target?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

function safeNext(raw: string) {
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
}

// ───────────────────────── auth ─────────────────────────

export async function sendCode(_: FormState, fd: FormData): Promise<FormState> {
  if (IS_DEMO) redirect("/dashboard");
  const email = str(fd, "target").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return { error: "اكتب إيميل صحيح." };
  const { error } = await sendSignInCode(email);
  if (error === "RATE_LIMIT") return { error: "طلبت كود كتير في الساعة دي. استنى شوية وجرّب تاني." };
  if (error) return { error: "مقدرناش نبعت الكود دلوقتي. جرّب تاني بعد دقيقة." };
  return { step: "code", target: email };
}

export async function verifyCode(_: FormState, fd: FormData): Promise<FormState> {
  if (IS_DEMO) redirect("/dashboard");
  const target = str(fd, "target").toLowerCase();
  const token = toAsciiDigits(str(fd, "code")).replace(/\s/g, "");
  const next = safeNext(str(fd, "next"));
  if (!/^\d{6}$/.test(token)) return { step: "code", target, error: "الكود 6 أرقام." };
  const { error } = await verifySignInCode(target, token);
  if (error) return { step: "code", target, error: "الكود غلط أو انتهت صلاحيته." };
  redirect(next);
}

export async function signOut() {
  if (!IS_DEMO) await endSession();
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
  const backend = await createClient();
  const { error } = await backend.from("merchants").insert({ id: session.userId, ...parsed.value });
  if (error) {
    if (error.code === "23505") return { error: "الرابط ده مستخدم، اختار رابط تاني." };
    return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };
  }
  await notifyStaff(`تاجر جديد: ${parsed.value.business_name}`, [
    `${parsed.value.business_name} عمل حساب جديد على QRPAY.`,
    `الرابط: qrpay/${parsed.value.slug}`,
  ], "/admin/merchants");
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
    const backend = await createClient();
    const { error } = await backend.from("merchants").update(patch).eq("id", session.userId);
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
  const backend = await createClient();
  const { error } = await backend.from("merchants").update({ brand_color, cta_text }).eq("id", session.userId);
  if (error) return { error: "حصلت مشكلة في الحفظ." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function uploadLogo(_: FormState, fd: FormData): Promise<FormState> {
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "اختار صورة." };
  if (file.size > 1_000_000) return { error: "الصورة لازم تكون أقل من 1 ميجا." };
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { error: "استخدم PNG أو JPG أو WEBP." };
  if (IS_DEMO) return { error: "رفع الشعار بيشتغل بعد ربط قاعدة البيانات." };
  const session = await getSession();
  if (!session?.merchant) return { error: "سجّل دخول الأول." };
  const backend = await createClient();
  const ext = file.type.split("/")[1];
  const path = `${session.userId}/logo-${Date.now()}.${ext}`;
  const up = await backend.storage.from("logos").upload(path, file, { upsert: true, contentType: file.type });
  if (up.error) return { error: "مقدرناش نرفع الصورة." };
  const { data } = backend.storage.from("logos").getPublicUrl(path);
  await backend.from("merchants").update({ logo_url: data.publicUrl }).eq("id", session.userId);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ───────────────────────── payment methods ─────────────────────────

export async function addMethod(_: FormState, fd: FormData): Promise<FormState> {
  const kind = str(fd, "kind") as MethodKind;
  if (!METHOD_KINDS.includes(kind)) return { error: "اختار وسيلة الدفع." };
  const handle = validateHandle(kind, str(fd, "handle"));
  if (!handle.ok) return { error: handle.error };
  const link = validatePayLink(kind, str(fd, "link"));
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
    const backend = await createClient();
    const { data: existing } = await backend.from("payment_methods").select("id").eq("merchant_id", session.userId);
    const count = existing?.length ?? 0;
    const { error } = await backend.from("payment_methods").insert({
      merchant_id: session.userId,
      kind,
      handle: handle.value,
      link: link.value,
      position: count,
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
    const backend = await createClient();
    await backend.from("payment_methods").delete().eq("id", id);
  }
  revalidatePath("/", "layout");
}

export async function toggleMethod(id: string, active: boolean) {
  if (IS_DEMO) {
    const m = demo().methods.find((x) => x.id === id);
    if (m) m.is_active = active;
  } else {
    const backend = await createClient();
    await backend.from("payment_methods").update({ is_active: active }).eq("id", id);
  }
  revalidatePath("/", "layout");
}

/** Sets or clears a wallet's official app link (InstaPay ipn.eg, Vodafone Cash vf.eg). */
export async function updateMethodLink(id: string, raw: string): Promise<FormState> {
  if (IS_DEMO) {
    const m = demo().methods.find((x) => x.id === id);
    if (!m) return { error: "المحفظة مش موجودة." };
    const link = validatePayLink(m.kind, raw);
    if (!link.ok) return { error: link.error };
    m.link = link.value;
  } else {
    const backend = await createClient();
    const { data: m } = await backend.from("payment_methods").select("kind").eq("id", id).maybeSingle();
    if (!m) return { error: "المحفظة مش موجودة." };
    const link = validatePayLink((m as { kind: MethodKind }).kind, raw);
    if (!link.ok) return { error: link.error };
    const { error } = await backend.from("payment_methods").update({ link: link.value }).eq("id", id);
    if (error) return { error: "حصلت مشكلة في الحفظ." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// ───────────────────────── QR design and page look ─────────────────────────

export async function saveQrDesign(input: Partial<QrStyle>): Promise<FormState> {
  const qr_style = normalizeQrStyle(input);
  if (IS_DEMO) {
    demo().merchant.qr_style = qr_style;
    return { ok: true };
  }
  const session = await getSession();
  if (!session?.merchant) return { error: "سجّل دخول الأول." };
  const backend = await createClient();
  const { error } = await backend.from("merchants").update({ qr_style }).eq("id", session.userId);
  if (error) return { error: "حصلت مشكلة في الحفظ." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function savePageTheme(input: Partial<PageTheme> & { brand_color?: string; cta_text?: string }): Promise<FormState> {
  const page_theme = normalizePageTheme(input);
  const patch: Record<string, unknown> = { page_theme };
  if (input.brand_color && /^#[0-9a-f]{6}$/i.test(input.brand_color)) patch.brand_color = input.brand_color;
  const cta = input.cta_text?.trim().slice(0, 40);
  if (cta && cta.length >= 2) patch.cta_text = cta;
  if (IS_DEMO) {
    Object.assign(demo().merchant, patch);
    return { ok: true };
  }
  const session = await getSession();
  if (!session?.merchant) return { error: "سجّل دخول الأول." };
  const backend = await createClient();
  const { error } = await backend.from("merchants").update(patch).eq("id", session.userId);
  if (error) return { error: "حصلت مشكلة في الحفظ." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** A background picture for the printed sticker (the QR goes in its middle). Stored with the logos. */
export type UploadState = { error?: string; ok?: boolean; url?: string } | undefined;

export async function uploadPrintBackground(_: UploadState, fd: FormData): Promise<UploadState> {
  const file = fd.get("background");
  if (!(file instanceof File) || file.size === 0) return { error: "اختار صورة." };
  if (file.size > 3_000_000) return { error: "الصورة لازم تكون أقل من 3 ميجا." };
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { error: "استخدم PNG أو JPG أو WEBP." };
  if (IS_DEMO) return { error: "رفع الخلفية بيشتغل بعد ربط قاعدة البيانات." };
  const session = await getSession();
  if (!session?.merchant) return { error: "سجّل دخول الأول." };
  const backend = await createClient();
  const ext = file.type.split("/")[1];
  const path = `${session.userId}/print-bg-${Date.now()}.${ext}`;
  const up = await backend.storage.from("logos").upload(path, file, { upsert: true, contentType: file.type });
  if (up.error) return { error: "مقدرناش نرفع الصورة." };
  const { data } = backend.storage.from("logos").getPublicUrl(path);
  const qr_style = { ...normalizeQrStyle(session.merchant.qr_style), printBg: data.publicUrl };
  await backend.from("merchants").update({ qr_style: normalizeQrStyle(qr_style) }).eq("id", session.userId);
  revalidatePath("/dashboard", "layout");
  return { ok: true, url: data.publicUrl };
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
  const backend = await createClient();
  const { data } = await backend.rpc("is_slug_available", { p_slug: slug });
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
  const backend = await createClient();
  const { error } = await backend.from("merchants").insert({ id: session.userId, ...parsed.value });
  if (error) {
    if (error.code === "23505") return { error: "الرابط ده مستخدم، اختار رابط تاني." };
    return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };
  }
  await notifyStaff(`تاجر جديد: ${parsed.value.business_name}`, [
    `${parsed.value.business_name} عمل حساب جديد على QRPAY.`,
    `الرابط: qrpay/${parsed.value.slug}`,
  ], "/admin/merchants");
  if (methods.length) {
    await backend.from("payment_methods").insert(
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

  const proof = fd.get("proof");
  const hasProof = proof instanceof File && proof.size > 0;
  if (hasProof) {
    if (proof.size > 3_000_000) return { error: "صورة الإثبات لازم تكون أقل من 3 ميجا." };
    if (!["image/png", "image/jpeg", "image/webp"].includes(proof.type)) return { error: "ارفع صورة الإثبات PNG أو JPG." };
  }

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
      proof_path: hasProof ? `data:${proof.type};base64,${Buffer.from(await proof.arrayBuffer()).toString("base64")}` : null,
    });
    revalidatePath("/dashboard", "layout");
    return { ok: true };
  }

  const session = await getSession();
  if (!session?.merchant) redirect("/onboarding");
  const backend = await createClient();
  let proof_path: string | null = null;
  if (hasProof) {
    // Private bucket, in the merchant's own folder; staff open it through a signed link.
    proof_path = `${session.userId}/billing-${crypto.randomUUID()}.${proof.type === "image/jpeg" ? "jpg" : proof.type.split("/")[1]}`;
    const up = await backend.storage.from("proofs").upload(proof_path, proof, { contentType: proof.type });
    if (up.error) return { error: "مقدرناش نرفع صورة الإثبات. جرّب صورة تانية." };
  }
  // amount is overwritten by the fill_request_amount trigger; 0 only satisfies the column.
  const { error } = await backend
    .from("payment_requests")
    .insert({ merchant_id: session.userId, plan, cycle, method, reference, amount: 0, proof_path });
  if (error) {
    if (error.code === "23505") return { error: "عندك طلب لسه بنراجعه." };
    return { error: "مقدرناش نسجّل الطلب. جرّب تاني." };
  }
  await notifyStaff(`طلب تفعيل جديد: ${session.merchant.business_name}`, [
    `${session.merchant.business_name} (qrpay/${session.merchant.slug}) بعت طلب تفعيل.`,
    `الخطة: ${plan}، ${cycle === "annual" ? "سنوي" : "شهري"}، طريقة الدفع: ${method === "fawry" ? "فوري" : "تحويل"}.`,
    `المرجع: ${reference}`,
    proof_path ? "مرفق صورة إثبات التحويل." : "من غير صورة إثبات.",
  ]);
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
  const proof = fd.get("proof");
  const hasProof = proof instanceof File && proof.size > 0;
  if (hasProof) {
    if (proof.size > 3_000_000) return { error: "صورة الإثبات لازم تكون أقل من 3 ميجا." };
    if (!["image/png", "image/jpeg", "image/webp"].includes(proof.type)) return { error: "ارفع صورة الإثبات PNG أو JPG." };
  }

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
      proof_path: hasProof ? `data:${proof.type};base64,${Buffer.from(await proof.arrayBuffer()).toString("base64")}` : null,
    });
  } else {
    const backend = await createClient();
    let proof_path: string | null = null;
    if (hasProof) {
      proof_path = `${session.userId}/billing-${crypto.randomUUID()}.${proof.type === "image/jpeg" ? "jpg" : proof.type.split("/")[1]}`;
      const up = await backend.storage.from("proofs").upload(proof_path, proof, { contentType: proof.type });
      if (up.error) return { error: "مقدرناش نرفع صورة الإثبات. جرّب صورة تانية." };
    }
    const { error } = await backend
      .from("payment_requests")
      .insert({ merchant_id: session.userId, kind: "addon", addon_key: key, method, reference, amount: 0, proof_path });
    if (error) {
      if (error.code === "23505") return { error: "طلب الإضافة دي لسه بنراجعه." };
      return { error: "مقدرناش نسجّل الطلب. جرّب تاني." };
    }
    await notifyStaff(`طلب إضافة جديد: ${session.merchant.business_name}`, [
      `${session.merchant.business_name} (qrpay/${session.merchant.slug}) طلب إضافة «${addon.name}».`,
      `المرجع: ${reference}`,
      proof_path ? "مرفق صورة إثبات التحويل." : "من غير صورة إثبات.",
    ]);
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
