"use client";

import { useActionState } from "react";
import { FormError, btn, field } from "@/components/brand";
import type { Plan } from "@/lib/plans";
import type { FormState } from "@/app/actions";
import { updatePlan } from "../actions";

export function PlanForm({ plan }: { plan: Plan }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePlan, undefined);
  const id = (k: string) => `${plan.id}-${k}`;
  return (
    <form action={action} aria-labelledby={id("title")} className="flex flex-col gap-4 rounded-[28px] bg-white p-5">
      <input type="hidden" name="id" value={plan.id} />
      <h2 id={id("title")} className="ltr text-end text-xs font-bold text-muted">
        {plan.id}
      </h2>
      <label className={field.label}>
        اسم الخطة
        <input name="name" defaultValue={plan.name} required maxLength={30} className={`${field.input} font-display text-2xl`} />
      </label>
      <label className={field.label}>
        سطر تحت الاسم
        <input name="tagline" defaultValue={plan.tagline} maxLength={80} className={field.input} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={field.label}>
          شهري (ج.م)
          <input name="monthly" inputMode="numeric" defaultValue={plan.monthly} required className={`${field.input} font-num`} />
        </label>
        <label className={field.label}>
          سنوي (ج.م)
          <input name="annual" inputMode="numeric" defaultValue={plan.annual} required className={`${field.input} font-num`} />
        </label>
      </div>
      <label className={field.label}>
        عدد المحافظ
        <input
          name="method_limit"
          inputMode="numeric"
          defaultValue={Number.isFinite(plan.methodLimit) ? plan.methodLimit : ""}
          placeholder="فاضي = من غير حد"
          className={`${field.input} font-num`}
        />
      </label>
      <label className={field.label}>
        المميزات (كل ميزة في سطر)
        <textarea name="features" defaultValue={plan.features.join("\n")} rows={5} className={`${field.input} py-3 leading-relaxed`} />
      </label>
      <div className="flex flex-col gap-2">
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" name="branding" defaultChecked={plan.branding} className="h-5 w-5 accent-blue" />
          علامة QRPAY على صفحة التاجر
        </label>
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input type="checkbox" name="addons" defaultChecked={plan.addons} className="h-5 w-5 accent-blue" />
          متجر الإضافات مفتوح
        </label>
      </div>
      <FormError message={state?.error} />
      {state?.ok && (
        <p role="status" className="font-bold text-[#0E7A4F]">
          اتحفظ. الأسعار الجديدة بتظهر للتجار على طول.
        </p>
      )}
      <button className={btn.primary} disabled={pending}>
        {pending ? "بنحفظ…" : "احفظ الخطة"}
      </button>
    </form>
  );
}
