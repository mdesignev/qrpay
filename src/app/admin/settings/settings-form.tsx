"use client";

import { useActionState } from "react";
import { FormError, btn, field } from "@/components/brand";
import type { BillingDest } from "@/lib/billing";
import type { FormState } from "@/app/actions";
import { saveSettings } from "../actions";

export function SettingsForm({ dest, addonPrice }: { dest: BillingDest; addonPrice: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, undefined);
  return (
    <form action={action} className="flex max-w-xl flex-col gap-4 rounded-[28px] bg-white p-6">
      <label className={field.label}>
        عنوان InstaPay
        <input name="instapay" defaultValue={dest.instapay} placeholder="name@instapay" className={`${field.input} ltr text-end font-num`} />
      </label>
      <label className={field.label}>
        رقم المحفظة
        <input name="wallet" inputMode="tel" defaultValue={dest.wallet} placeholder="01xxxxxxxxx" className={`${field.input} ltr text-end font-num`} />
      </label>
      <label className={field.label}>
        الاسم اللي بيظهر في التحويل
        <input name="holder" defaultValue={dest.holder} className={`${field.input} ltr text-end`} />
        <span className={field.hint}>التاجر بيقارنه بالاسم اللي بيظهرله في التطبيق قبل ما يأكد.</span>
      </label>
      <label className={field.label}>
        سعر الإضافة في السنة (ج.م)
        <input name="addon_price" inputMode="numeric" defaultValue={addonPrice} required className={`${field.input} font-num`} />
      </label>
      <label className="flex min-h-11 items-center gap-3 font-bold">
        <input type="checkbox" name="fawry" defaultChecked={dest.fawry} className="h-5 w-5 accent-blue" />
        الدفع بفوري متاح (بعد ربط حساب FawryPay)
      </label>
      <FormError message={state?.error} />
      {state?.ok && (
        <p role="status" className="font-bold text-[#0E7A4F]">
          اتحفظ.
        </p>
      )}
      <button className={btn.primary} disabled={pending}>
        {pending ? "بنحفظ…" : "احفظ"}
      </button>
    </form>
  );
}
