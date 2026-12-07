"use client";

import { useActionState } from "react";
import { createInvoice, setInvoicePaid, type InvoiceState } from "@/app/addon-actions";
import { FormError, btn, field } from "@/components/brand";
import { QrImage } from "@/components/qr-card";
import { formatEGP } from "@/lib/plans";
import type { Invoice } from "@/lib/types";

export function InvoiceManager({ base, invoices }: { base: string; invoices: Invoice[] }) {
  const [state, action, pending] = useActionState<InvoiceState, FormData>(createInvoice, undefined);
  const latest = state?.id ? invoices.find((i) => i.id === state.id) : null;
  return (
    <div className="flex flex-col gap-5">
      <form action={action} className="flex max-w-xl flex-col gap-4 rounded-[28px] bg-white p-6">
        <div className="grid grid-cols-2 gap-3">
          <label className={field.label}>
            المبلغ (ج.م)
            <input name="amount" inputMode="decimal" required className={`${field.input} ltr text-end font-num text-xl`} />
          </label>
          <label className={field.label}>
            رقم الطلب (اختياري)
            <input name="ref" maxLength={40} className={`${field.input} ltr text-end`} />
          </label>
        </div>
        <label className={field.label}>
          ملاحظة (اختياري)
          <input name="note" maxLength={200} placeholder="2 قهوة تركي + كرواسون" className={field.input} />
        </label>
        <FormError message={state?.error} />
        <button className={`${btn.primary} self-start`} disabled={pending}>
          {pending ? "بنعمل الكود…" : "اعمل كود للفاتورة"}
        </button>
      </form>

      {latest && (
        <section aria-label="الفاتورة الجديدة" className="flex flex-wrap items-center gap-5 rounded-[28px] bg-sun p-5">
          <div className="rounded-2xl bg-white p-3">
            <QrImage text={`${base}/i/${latest.id}`} className="h-40 w-40" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-display text-4xl">{formatEGP(latest.amount)} ج.م</span>
            {latest.ref && <span>طلب رقم {latest.ref}</span>}
            <span className="ltr text-end text-sm">{`${base.replace(/^https?:\/\//, "")}/i/${latest.id}`}</span>
            <p className="text-sm">خلّي الزبون يمسح الكود من الشاشة، أو ابعتله الرابط.</p>
          </div>
        </section>
      )}

      {invoices.length > 0 && (
        <ul className="flex flex-col gap-2">
          {invoices.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-white px-5 py-3">
              <span className="flex flex-col">
                <span className="font-num text-lg font-bold">{formatEGP(inv.amount)} ج.م</span>
                <span className="text-sm text-muted">
                  {[inv.ref && `طلب ${inv.ref}`, inv.note].filter(Boolean).join(" · ") || inv.id}
                </span>
              </span>
              <form action={setInvoicePaid}>
                <input type="hidden" name="id" value={inv.id} />
                <input type="hidden" name="paid" value={inv.paid ? "0" : "1"} />
                <button
                  className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold ${
                    inv.paid ? "bg-[#DFF6E8] text-[#0B5A33]" : "border-2 border-night hover:bg-cloud"
                  }`}
                >
                  {inv.paid ? "اتدفعت ✓" : "علّمها اتدفعت"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
