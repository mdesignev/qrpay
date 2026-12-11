"use client";

import { useActionState, useState } from "react";
import { requestPayment, type FormState } from "@/app/actions";
import { FormError, btn, field } from "@/components/brand";
import { Icon } from "@/components/ui";
import { PLAN_ORDER, formatEGP, type PlanId, type Plans } from "@/lib/plans";
import type { BillingCycle } from "@/lib/types";

import type { BillingDest as Dest } from "@/lib/billing";

const WALLET_BY_PREFIX: Record<string, string> = { "010": "فودافون كاش", "011": "اتصالات كاش", "012": "أورانج كاش", "015": "WE Pay" };
export const walletLabel = (n: string) => `محفظة ${WALLET_BY_PREFIX[n.slice(0, 3)] ?? ""}`.trim();

export function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2">
      <div className="flex min-w-0 flex-col">
        <span className="text-xs text-muted">{label}</span>
        <span className="ltr truncate text-end font-num text-lg font-bold">{value}</span>
      </div>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          } catch {
            /* value stays visible */
          }
        }}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-night px-4 text-sm font-bold text-white hover:bg-blue"
      >
        <Icon name={done ? "check" : "copy"} size={18} />
        {done ? "اتنسخ" : "انسخ"}
      </button>
    </div>
  );
}

export function BillingForm({
  plans: PLANS,
  initialPlan,
  initialCycle,
  dest,
}: {
  plans: Plans;
  initialPlan: PlanId;
  initialCycle: BillingCycle;
  dest: Dest;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPayment, undefined);
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [method, setMethod] = useState<"transfer" | "fawry">("transfer");
  const amount = cycle === "annual" ? PLANS[plan].annual : PLANS[plan].monthly;

  if (state?.ok) {
    return (
      <p role="status" className="rounded-[26px] bg-sun p-5 text-lg font-bold">
        وصلنا طلبك. هنأكد التحويل ونفعّل صفحتك، وهيوصلك إشعار.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6 rounded-[30px] bg-white p-5 sm:p-7">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-bold">الخطة</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {PLAN_ORDER.map((id) => (
            <label
              key={id}
              className="flex cursor-pointer flex-col gap-1 rounded-[22px] border-2 border-line p-4 has-checked:border-blue has-checked:bg-[#E8ECFF] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue"
            >
              <input
                type="radio"
                name="plan"
                value={id}
                checked={plan === id}
                onChange={() => setPlan(id)}
                className="sr-only"
              />
              <span className="font-display text-3xl">{PLANS[id].name}</span>
              <span className="text-sm text-muted">{PLANS[id].tagline}</span>
              <span className="mt-1 font-bold">
                {formatEGP(cycle === "annual" ? PLANS[id].annual : PLANS[id].monthly)} ج.م / {cycle === "annual" ? "سنة" : "شهر"}
              </span>
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="مدة الاشتراك">
          {(["monthly", "annual"] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cycle === c}
              onClick={() => setCycle(c)}
              className={`min-h-11 rounded-full px-5 text-sm font-bold ${cycle === c ? "bg-night text-white" : "bg-cloud text-night hover:bg-line-soft"}`}
            >
              {c === "monthly" ? "شهري" : "سنوي: شهرين هدية"}
            </button>
          ))}
        </div>
        <input type="hidden" name="cycle" value={cycle} />
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-bold">ادفع إزاي</legend>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-12 cursor-pointer items-center rounded-full border-2 border-line px-5 font-bold has-checked:border-blue has-checked:bg-[#E8ECFF] has-focus-visible:outline-3 has-focus-visible:outline-blue">
            <input type="radio" name="method" value="transfer" checked={method === "transfer"} onChange={() => setMethod("transfer")} className="sr-only" />
            تحويل InstaPay أو محفظة
          </label>
          <label
            className={`inline-flex min-h-12 items-center rounded-full border-2 border-line px-5 font-bold has-checked:border-blue has-checked:bg-[#E8ECFF] has-focus-visible:outline-3 has-focus-visible:outline-blue ${
              dest.fawry ? "cursor-pointer" : "cursor-not-allowed opacity-60"
            }`}
          >
            <input
              type="radio"
              name="method"
              value="fawry"
              disabled={!dest.fawry}
              checked={method === "fawry"}
              onChange={() => setMethod("fawry")}
              className="sr-only"
            />
            فوري {!dest.fawry && <span className="ms-1 text-sm font-normal">(قريبًا)</span>}
          </label>
        </div>

        <div className="flex flex-col gap-2 rounded-[22px] bg-sun p-4">
          <p className="text-lg">
            حوّل <strong className="font-num">{formatEGP(amount)} ج.م</strong>
            {dest.holder && <> باسم «{dest.holder}»</>} على واحد من دول:
          </p>
          {method === "transfer" ? (
            <>
              {dest.instapay && <CopyRow label="InstaPay" value={dest.instapay} />}
              {dest.wallet && <CopyRow label={walletLabel(dest.wallet)} value={dest.wallet} />}
            </>
          ) : (
            <p>ادفع في أي منفذ فوري، وهات الرقم المرجعي من الإيصال.</p>
          )}
        </div>
      </fieldset>

      <label className={field.label}>
        {method === "fawry" ? "الرقم المرجعي في إيصال فوري" : "الرقم اللي حوّلت منه أو رقم العملية"}
        <input name="reference" required minLength={3} maxLength={80} className={`${field.input} ltr text-end font-num`} inputMode="text" />
        <span className={field.hint}>بنستخدمه بس عشان نلاقي تحويلك ونأكده.</span>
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
        {pending ? "بنبعت…" : `بعت طلب التفعيل (${formatEGP(amount)} ج.م)`}
      </button>
    </form>
  );
}
