"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PARSERS } from "@/lib/addon-schemas";
import { isAddonActive, isAddonKey } from "@/lib/addons";
import { getMerchantAddon, getSession } from "@/lib/data";
import { demo } from "@/lib/demo-store";
import { IS_DEMO } from "@/lib/env";
import { toAsciiDigits } from "@/lib/methods";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function ownMerchant() {
  const session = await getSession();
  if (!session?.merchant) redirect("/onboarding");
  return session.merchant;
}

/**
 * One save action for every add-on. Editors send either a JSON `data` field (lists, nested content)
 * or plain fields; checkboxes arrive as "on". The add-on's parser is the only gate on what gets stored.
 */
export async function saveAddon(_: FormState, fd: FormData): Promise<FormState> {
  const key = str(fd, "addon");
  if (!isAddonKey(key)) return { error: "إضافة مش معروفة." };
  const m = await ownMerchant();
  if (m.plan !== "ultimate" || !isAddonActive(await getMerchantAddon(m.id, key))) return { error: "الإضافة دي مش مفعّلة." };

  let raw: Record<string, unknown>;
  const json = fd.get("data");
  if (typeof json === "string") {
    try {
      raw = JSON.parse(json);
    } catch {
      return { error: "حصلت مشكلة في البيانات. جرّب تاني." };
    }
  } else {
    raw = {};
    for (const [k, v] of fd.entries()) if (!k.startsWith("$") && k !== "addon") raw[k] = v === "on" ? true : v;
  }
  const parsed = PARSERS[key](raw);
  if ("error" in parsed) return { error: parsed.error };

  if (IS_DEMO) {
    const a = demo().addons.find((x) => x.addon_key === key);
    if (a) a.settings = parsed.value as Record<string, unknown>;
  } else {
    const supabase = await createClient();
    const { error } = await supabase
      .from("merchant_addons")
      .update({ settings: parsed.value })
      .eq("merchant_id", m.id)
      .eq("addon_key", key);
    if (error) return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Catalog product photo. Returns the public URL for the editor to keep in its state. */
export async function uploadAddonImage(fd: FormData): Promise<{ url?: string; error?: string }> {
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "اختار صورة." };
  if (file.size > 1_500_000) return { error: "الصورة لازم تكون أقل من 1.5 ميجا." };
  if (!IMAGE_TYPES.includes(file.type)) return { error: "استخدم PNG أو JPG أو WEBP." };
  const m = await ownMerchant();
  if (IS_DEMO) return { error: "رفع الصور بيشتغل بعد ربط قاعدة البيانات. تقدر تحفظ المنتج من غير صورة." };
  const supabase = await createClient();
  const path = `${m.id}/catalog-${Date.now()}.${file.type.split("/")[1]}`;
  const up = await supabase.storage.from("logos").upload(path, file, { contentType: file.type });
  if (up.error) return { error: "مقدرناش نرفع الصورة." };
  return { url: supabase.storage.from("logos").getPublicUrl(path).data.publicUrl };
}

// ───────────── invoices ─────────────

export type InvoiceState = { error?: string; ok?: boolean; id?: string } | undefined;

export async function createInvoice(_: InvoiceState, fd: FormData): Promise<InvoiceState> {
  const m = await ownMerchant();
  if (m.plan !== "ultimate" || !isAddonActive(await getMerchantAddon(m.id, "invoice"))) return { error: "الإضافة دي مش مفعّلة." };
  const amount = Number(toAsciiDigits(str(fd, "amount")).replace(/[,\s]/g, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount >= 10_000_000) return { error: "اكتب المبلغ بالجنيه." };
  const ref = str(fd, "ref").slice(0, 40);
  const note = str(fd, "note").slice(0, 200);
  let id: string;
  if (IS_DEMO) {
    id = Math.random().toString(16).slice(2, 10);
    demo().invoices.push({ id, amount: Math.round(amount * 100) / 100, ref, note, paid: false, created_at: new Date().toISOString() });
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("invoices")
      .insert({ merchant_id: m.id, amount, ref, note })
      .select("id")
      .single();
    if (error) return { error: "مقدرناش نعمل الفاتورة. جرّب تاني." };
    id = data.id;
  }
  revalidatePath("/dashboard/addons/invoice");
  return { ok: true, id };
}

export async function setInvoicePaid(fd: FormData) {
  const m = await ownMerchant();
  const id = str(fd, "id");
  const paid = str(fd, "paid") === "1";
  if (IS_DEMO) {
    const inv = demo().invoices.find((i) => i.id === id);
    if (inv) inv.paid = paid;
  } else {
    const supabase = await createClient();
    await supabase.from("invoices").update({ paid }).eq("id", id).eq("merchant_id", m.id);
  }
  revalidatePath("/", "layout");
}

// ───────────── inbox ─────────────

export async function markInboxSeen() {
  const m = await ownMerchant();
  if (IS_DEMO) demo().inbox.forEach((i) => (i.seen = true));
  else {
    const supabase = await createClient();
    await supabase.from("addon_inbox").update({ seen: true }).eq("merchant_id", m.id).eq("seen", false);
  }
  revalidatePath("/dashboard", "layout");
}

// ───────────── payer side (no sign-in) ─────────────

export async function submitFeedback(_: FormState, fd: FormData): Promise<FormState> {
  const slug = str(fd, "slug");
  const rating = Number(str(fd, "rating"));
  const text = str(fd, "text").slice(0, 1000);
  const contact = str(fd, "contact").slice(0, 80);
  if (!(rating >= 1 && rating <= 5)) return { error: "اختار عدد النجوم." };
  if (text.length < 2) return { error: "اكتب ملاحظتك." };
  if (IS_DEMO) {
    const d = demo();
    if (slug !== d.merchant.slug || !isAddonActive(d.addons.find((a) => a.addon_key === "reviews"))) return { error: "مش متاح دلوقتي." };
    d.inbox.push({ id: crypto.randomUUID(), kind: "feedback", payload: { rating, text, contact }, file_path: null, seen: false, created_at: new Date().toISOString() });
    return { ok: true };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_feedback", { p_slug: slug, p_rating: rating, p_text: text, p_contact: contact });
  return error ? { error: "مقدرناش نبعت ملاحظتك دلوقتي." } : { ok: true };
}

export async function submitProof(_: FormState, fd: FormData): Promise<FormState> {
  const slug = str(fd, "slug");
  const payer = str(fd, "payer").slice(0, 80);
  const amount = toAsciiDigits(str(fd, "amount")).replace(/\s/g, "").slice(0, 20);
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "اختار صورة التحويل." };
  if (file.size > 3_000_000) return { error: "الصورة لازم تكون أقل من 3 ميجا." };
  if (!IMAGE_TYPES.includes(file.type)) return { error: "ارفع صورة PNG أو JPG." };
  if (IS_DEMO) {
    const d = demo();
    if (slug !== d.merchant.slug || !isAddonActive(d.addons.find((a) => a.addon_key === "proof"))) return { error: "مش متاح دلوقتي." };
    const dataUrl = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
    d.inbox.push({ id: crypto.randomUUID(), kind: "proof", payload: { payer, amount }, file_path: dataUrl, seen: false, created_at: new Date().toISOString() });
    return { ok: true };
  }
  const supabase = await createClient();
  const { data: page } = await supabase.rpc("get_public_page", { p_slug: slug });
  if (!page || page.locked) return { error: "مش متاح دلوقتي." };
  // The merchant id is not public: the upload path is derived server-side from a dedicated lookup.
  const { data: mid } = await supabase.rpc("proof_folder", { p_slug: slug });
  if (!mid) return { error: "مش متاح دلوقتي." };
  const path = `${mid}/${crypto.randomUUID()}.${file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1]}`;
  const up = await supabase.storage.from("proofs").upload(path, file, { contentType: file.type });
  if (up.error) return { error: "مقدرناش نرفع الصورة." };
  const { error } = await supabase.rpc("submit_proof", { p_slug: slug, p_path: path, p_payer: payer, p_amount: amount });
  return error ? { error: "مقدرناش نبعت الإثبات دلوقتي." } : { ok: true };
}
