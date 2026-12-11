"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestAddon, type FormState } from "@/app/actions";
import { FormError, btn, field } from "@/components/brand";
import type { BillingDest } from "@/lib/billing";
import { formatEGP } from "@/lib/plans";
import { CopyRow, walletLabel } from "../billing/billing-form";

export function AddonBuyForm({ addonKey, name, price, dest }: { addonKey: string; name: string; price: number; dest: BillingDest }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestAddon, undefined);
  if (state?.ok) {
    return (
      <p role="status" className="rounded-[26px] bg-sun p-5 text-lg font-bold">
        وصلنا طلب «{name}». هنأكد التحويل ونفعّلها، وبعدها تقدر تظبطها من هنا.
      </p>
    );
  }
  return (
    <form action={action} aria-labelledby="buy-title" className="flex flex-col gap-4 rounded-[30px] bg-white p-5 sm:p-7">
      <input type="hidden" name="addon" value={addonKey} />
      <input type="hidden" name="method" value="transfer" />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="buy-title" className="font-display text-4xl">
          فعّل {name}
        </h2>
        <Link href="/dashboard/addons" className={btn.ghost}>
          رجوع للمتجر
        </Link>
      </div>
      <div className="flex flex-col gap-2 rounded-[22px] bg-sun p-4">
        <p className="text-lg">
          حوّل <strong className="font-num">{formatEGP(price)} ج.م</strong> (سنة كاملة)
          {dest.holder && <> باسم «{dest.holder}»</>} على واحد من دول:
        </p>
        {dest.instapay && <CopyRow label="InstaPay" value={dest.instapay} />}
        {dest.wallet && <CopyRow label={walletLabel(dest.wallet)} value={dest.wallet} />}
      </div>
      <label className={field.label}>
        الرقم اللي حوّلت منه أو رقم العملية
        <input name="reference" required minLength={3} maxLength={80} className={`${field.input} ltr text-end font-num`} />
      </label>

      <label className={field.label}>
        صورة إثبات التحويل (اختياري)
        <input
          type="file"
          name="proof"
          accept="image/png,image/jpeg,image/webp"
          className="rounded-2xl border-2 border-dashed border-line bg-cloud p-3 text-sm file:me-3 file:rounded-full file:border-0 file:bg-night file:px-4 file:py-2 file:font-bold file:text-white"
        />
        <span className={field.hint}>سكرين شوت من رسالة أو شاشة التحويل بتسرّع التأكيد. PNG أو JPG، أقل من 3 ميجا.</span>
      </label>
      <FormError message={state?.error} />
      <button className={`${btn.primary} min-h-14 text-lg`} disabled={pending}>
        {pending ? "بنبعت…" : `بعت طلب التفعيل (${formatEGP(price)} ج.م)`}
      </button>
    </form>
  );
}
