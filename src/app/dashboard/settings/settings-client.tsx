"use client";

import { useActionState, useState } from "react";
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
  const [file, setFile] = useState("");
  return (
    <form action={action} className="flex flex-col gap-4 rounded-[24px] bg-white p-5">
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
        <div className="flex flex-1 flex-col gap-1.5">
          {/* The native file button speaks the browser's language; this one speaks Arabic. */}
          <input
            id="logo-file"
            name="logo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="peer sr-only"
            onChange={(e) => setFile(e.currentTarget.files?.[0]?.name ?? "")}
          />
          <label
            htmlFor="logo-file"
            className="inline-flex min-h-11 w-fit cursor-pointer items-center rounded-full border-2 border-night px-5 text-sm font-bold peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue hover:bg-cloud"
          >
            اختار صورة
          </label>
          <span className={field.hint}>{file ? <span className="ltr">{file}</span> : "PNG أو JPG، أقل من 1 ميجا"}</span>
        </div>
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
