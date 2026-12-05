"use client";

import { useActionState } from "react";
import { updateMerchant, uploadLogo, type FormState } from "@/app/actions";
import { FormError, btn, field } from "@/components/brand";
import { ProfileFields } from "@/components/profile-fields";
import type { Merchant } from "@/lib/types";

export function ProfileForm({ merchant, base }: { merchant: Merchant; base: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateMerchant, undefined);
  return (
    <form action={action} className="flex flex-col gap-5 rounded-[20px] bg-white p-5">
      <h2 className="font-bold">بيانات البيزنس</h2>
      <ProfileFields initial={merchant} base={base} />
      <input type="hidden" name="cta_text" value={merchant.cta_text} />
      <input type="hidden" name="brand_color" value={merchant.brand_color} />
      <FormError message={state?.error} />
      {state?.ok && (
        <p role="status" className="text-sm font-bold text-[#0a7a55]">
          اتحفظ ✓
        </p>
      )}
      <button className={btn.primary} disabled={pending}>
        {pending ? "بنحفظ…" : "حفظ"}
      </button>
    </form>
  );
}

export function LogoForm({ logoUrl, name }: { logoUrl: string | null; name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(uploadLogo, undefined);
  return (
    <form action={action} className="flex flex-col gap-4 rounded-[20px] bg-white p-5">
      <h2 className="font-bold">الشعار</h2>
      <div className="flex flex-wrap items-center gap-4">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={`شعار ${name}`} className="h-16 w-16 rounded-2xl border border-line object-contain p-1" />
        ) : (
          <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cloud text-2xl font-bold">
            {name.slice(0, 1)}
          </span>
        )}
        <label className={`${field.label} flex-1`}>
          صورة PNG أو JPG، أقل من 1 ميجا
          <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="text-sm font-normal" />
        </label>
      </div>
      <FormError message={state?.error} />
      {state?.ok && (
        <p role="status" className="text-sm font-bold text-[#0a7a55]">
          اترفع ✓
        </p>
      )}
      <button className={btn.secondary} disabled={pending}>
        {pending ? "بنرفع…" : "رفع الشعار"}
      </button>
    </form>
  );
}
