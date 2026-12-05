"use client";

import { useState } from "react";
import { field } from "./brand";
import { normalizeSlug } from "@/lib/slug";
import type { Merchant } from "@/lib/types";

const CATEGORIES = ["مطعم / كافيه", "محل / سوبر ماركت", "بيع أونلاين", "عيادة / خدمات طبية", "خدمات وحِرف", "تاني"];

export function ProfileFields({ initial, base }: { initial?: Partial<Merchant>; base: string }) {
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const host = base.replace(/^https?:\/\//, "");
  return (
    <>
      <label className={field.label}>
        اسم البيزنس
        <input name="business_name" defaultValue={initial?.business_name} required maxLength={80} className={field.input} />
      </label>
      <label className={field.label}>
        اسم صاحب الحساب
        <input
          name="account_holder_name"
          defaultValue={initial?.account_holder_name}
          required
          maxLength={80}
          className={field.input}
        />
        <span className={field.hint}>
          الاسم اللي بيظهر للعميل في InstaPay أو المحفظة وهو بيحوّل. بنعرضه عشان العميل يقارنه قبل ما يأكد.
        </span>
      </label>
      <label className={field.label}>
        رابط صفحتك
        <div className="flex items-stretch overflow-hidden rounded-xl border border-line bg-white focus-within:border-blue" dir="ltr">
          <span className="flex items-center bg-cloud px-3 text-sm text-muted">{host}/</span>
          <input
            name="slug"
            value={slug}
            onChange={(e) => setSlug(normalizeSlug(e.target.value))}
            required
            minLength={3}
            maxLength={30}
            pattern="[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?"
            placeholder="my-cafe"
            className="min-h-12 w-full px-3 text-base font-normal focus:outline-none"
          />
        </div>
        <span className={field.hint}>حروف إنجليزي صغيرة وأرقام وشَرطة. ده اللي الـ QR هيفتحه.</span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={field.label}>
          النشاط
          <select name="category" defaultValue={initial?.category ?? ""} className={field.input}>
            <option value="">اختار</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className={field.label}>
          المدينة
          <input name="city" defaultValue={initial?.city ?? ""} maxLength={40} className={field.input} />
        </label>
      </div>
    </>
  );
}
