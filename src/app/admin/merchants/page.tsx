import type { Metadata } from "next";
import Link from "next/link";
import { billingOf, formatDate, type BillingState } from "@/lib/billing";
import { adminMerchants, adminVisits, getPlans } from "@/lib/data";
import { setVerified } from "../actions";

export const metadata: Metadata = { title: "التجار" };

const STATE: Record<BillingState, { label: string; cls: string }> = {
  unpaid: { label: "لسه مدفعش", cls: "bg-cloud text-ink-2" },
  active: { label: "شغال", cls: "bg-blue text-white" },
  grace: { label: "فترة سماح", cls: "bg-sun text-night" },
  expired: { label: "مقفول", cls: "bg-night text-white" },
};

export default async function AdminMerchantsPage() {
  const [merchants, plans, visits] = await Promise.all([adminMerchants(), getPlans(), adminVisits()]);
  const counts = merchants.reduce<Record<BillingState, number>>(
    (acc, m) => ((acc[billingOf(m).state] += 1), acc),
    { unpaid: 0, active: 0, grace: 0, expired: 0 },
  );
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-5xl">التجار</h1>
      <ul className="flex flex-wrap gap-2" aria-label="ملخص">
        {(Object.keys(STATE) as BillingState[]).map((s) => (
          <li key={s} className={`rounded-full px-4 py-2 text-sm font-bold ${STATE[s].cls}`}>
            {STATE[s].label}: {counts[s]}
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto rounded-[22px] bg-white">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="text-muted">
            <tr className="border-b border-line-soft">
              <th className="p-3 text-start font-medium">التاجر</th>
              <th className="p-3 text-start font-medium">الخطة</th>
              <th className="p-3 text-start font-medium">الاشتراك</th>
              <th className="p-3 text-start font-medium">لحد</th>
              <th className="p-3 text-start font-medium">الزيارات (7 أيام / الكل)</th>
              <th className="p-3 text-start font-medium">التوثيق</th>
            </tr>
          </thead>
          <tbody>
            {merchants.map((m) => {
              const b = billingOf(m);
              return (
                <tr key={m.id} className="border-b border-line-soft last:border-0">
                  <td className="p-3">
                    <span className="block font-bold">{m.business_name}</span>
                    <Link href={`/${m.slug}`} className="ltr text-blue hover:underline">
                      /{m.slug}
                    </Link>
                  </td>
                  <td className="p-3">
                    {plans[m.plan].name} {m.billing_cycle === "annual" ? "سنوي" : "شهري"}
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATE[b.state].cls}`}>{STATE[b.state].label}</span>
                  </td>
                  <td className="p-3">{b.paidUntil ? formatDate(b.paidUntil) : "—"}</td>
                  <td className="p-3 font-num">
                    {visits.byMerchant[m.id]?.last7 ?? 0} / {visits.byMerchant[m.id]?.total ?? 0}
                  </td>
                  <td className="p-3">
                    <form action={setVerified}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="verified" value={m.verified ? "0" : "1"} />
                      <button
                        className={`inline-flex min-h-11 items-center rounded-full px-4 text-xs font-bold ${
                          m.verified ? "bg-cloud text-night hover:bg-line-soft" : "bg-night text-white hover:bg-blue"
                        }`}
                      >
                        {m.verified ? "موثّق ✓ (شيل التوثيق)" : "وثّق التاجر"}
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
