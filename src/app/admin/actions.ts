"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { isStaff } from "@/lib/data";
import { demo, demoApplyReview } from "@/lib/demo-store";
import { IS_DEMO } from "@/lib/env";
import { normalizeDigits, toAsciiDigits } from "@/lib/methods";
import { isPlanId } from "@/lib/plans";
import { notifyMerchant } from "@/lib/notify";
import { createClient } from "@/lib/server-db";
import type { FormState } from "@/app/actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function guard() {
  // The SQL functions check staff too; this keeps non-staff from even reaching them.
  if (!(await isStaff())) notFound();
}

export async function reviewPayment(fd: FormData) {
  await guard();
  const id = str(fd, "id");
  const approve = str(fd, "approve") === "1";
  const note = str(fd, "note").slice(0, 200) || null;
  if (IS_DEMO) {
    demoApplyReview(id, approve, note);
  } else {
    const backend = await createClient();
    const { data: req } = await backend.from("payment_requests").select("merchant_id, kind").eq("id", id).maybeSingle();
    const { error } = await backend.rpc("staff_review_payment", { p_id: id, p_approve: approve, p_note: note });
    if (error) throw new Error("REVIEW_FAILED");
    if (req) {
      const r = req as { merchant_id: string; kind: "subscription" | "addon" };
      const what = r.kind === "addon" ? "طلب الإضافة" : "طلب التفعيل";
      await notifyMerchant(
        r.merchant_id,
        approve ? `اتأكد ${what} على QRPAY` : `${what} على QRPAY محتاج مراجعة`,
        approve
          ? [`أكدنا التحويل و${r.kind === "addon" ? "فعّلنا الإضافة" : "فعّلنا صفحتك"}. شكراً لك.`]
          : [`مقدرناش نأكد التحويل بتاع ${what}.`, ...(note ? [`السبب: ${note}`] : []), "تقدر تبعت طلب جديد من لوحة التحكم."],
        r.kind === "addon" ? "/dashboard/addons" : "/dashboard/billing",
      );
    }
  }
  revalidatePath("/", "layout");
}

export async function setVerified(fd: FormData) {
  await guard();
  const id = str(fd, "id");
  const verified = str(fd, "verified") === "1";
  if (IS_DEMO) {
    if (demo().merchant.id === id) demo().merchant.verified = verified;
  } else {
    const backend = await createClient();
    const { error } = await backend.rpc("staff_set_verified", { p_merchant: id, p_verified: verified });
    if (error) throw new Error("VERIFY_FAILED");
  }
  revalidatePath("/", "layout");
}

const money = (v: string) => {
  const n = Number(toAsciiDigits(v).replace(/[,\s]/g, ""));
  return Number.isInteger(n) && n > 0 && n < 1_000_000 ? n : null;
};

export async function updatePlan(_: FormState, fd: FormData): Promise<FormState> {
  await guard();
  const id = str(fd, "id");
  if (!isPlanId(id)) return { error: "خطة مش معروفة." };
  const name = str(fd, "name");
  const tagline = str(fd, "tagline").slice(0, 80);
  const features = str(fd, "features")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 12);
  const limitRaw = toAsciiDigits(str(fd, "method_limit")).trim();
  const limit = limitRaw === "" ? null : Number(limitRaw);
  const monthly = money(str(fd, "monthly"));
  const annual = money(str(fd, "annual"));
  if (name.length < 2 || name.length > 30) return { error: "اسم الخطة من 2 لـ 30 حرف." };
  if (limit !== null && (!Number.isInteger(limit) || limit < 1)) return { error: "عدد المحافظ رقم صحيح أكبر من صفر، أو سيبه فاضي لو من غير حد." };
  if (!monthly || !annual) return { error: "اكتب السعر الشهري والسنوي بالجنيه." };
  const branding = fd.get("branding") === "on";
  const addons = fd.get("addons") === "on";

  if (IS_DEMO) {
    Object.assign(demo().plans[id], {
      name,
      tagline,
      features,
      methodLimit: limit ?? Number.POSITIVE_INFINITY,
      branding,
      addons,
      monthly,
      annual,
    });
  } else {
    const backend = await createClient();
    const { error } = await backend.rpc("staff_update_plan", {
      p_id: id,
      p_name: name,
      p_tagline: tagline,
      p_features: features,
      p_method_limit: limit,
      p_branding: branding,
      p_addons: addons,
      p_monthly: monthly,
      p_annual: annual,
    });
    if (error) return { error: "مقدرناش نحفظ. جرّب تاني." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  await guard();
  const instapay = str(fd, "instapay").toLowerCase();
  const wallet = normalizeDigits(str(fd, "wallet"));
  const holder = str(fd, "holder").slice(0, 80);
  const fawry = fd.get("fawry") === "on";
  const addonPrice = money(str(fd, "addon_price"));
  if (!addonPrice) return { error: "اكتب سعر الإضافة بالجنيه." };
  if (instapay && !/^[a-z0-9._-]+@instapay$/.test(instapay)) return { error: "عنوان InstaPay لازم يخلص بـ @instapay." };
  if (wallet && !/^01[0125]\d{8}$/.test(wallet)) return { error: "رقم المحفظة 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015." };
  if (IS_DEMO) {
    demo().settings = { instapay, wallet, holder, fawry, addonPrice };
  } else {
    const backend = await createClient();
    for (const [key, value] of [
      ["billing_instapay", instapay],
      ["billing_wallet", wallet],
      ["billing_holder", holder],
      ["fawry_enabled", fawry ? "1" : ""],
      ["addon_price", String(addonPrice)],
    ]) {
      const { error } = await backend.rpc("staff_set_setting", { p_key: key, p_value: value });
      if (error) return { error: "مقدرناش نحفظ. جرّب تاني." };
    }
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
