import type { Metadata } from "next";
import { demoReview, demoSetState } from "@/app/actions";
import { billingOf, formatDate } from "@/lib/billing";
import { getAddonCatalog, getBillingDest, getPaymentRequests, getPlans, requireMerchant } from "@/lib/data";
import { requestLabel } from "@/lib/requests";
import { IS_DEMO } from "@/lib/env";
import { formatEGP, isPlanId } from "@/lib/plans";
import { BillingForm } from "./billing-form";

export const metadata: Metadata = { title: "الاشتراك" };

const STATUS = { pending: "بنراجعه", approved: "اتفعّل", rejected: "مرفوض" } as const;

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/billing">) {
  const sp = await searchParams;
  const m = (await requireMerchant()).merchant;
  const requests = await getPaymentRequests(m.id);
  const b = billingOf(m);
  const open = requests.find((r) => r.status === "pending" && r.kind === "subscription");
  const lastSub = requests.find((r) => r.kind === "subscription");
  const lastRejected = lastSub?.status === "rejected" ? lastSub : null;
  const catalog = await getAddonCatalog();
  const PLANS = await getPlans();
  const wanted = isPlanId(sp.plan) ? sp.plan : m.plan;
  const dest = await getBillingDest();

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-5xl">الاشتراك</h1>

      <section
        aria-label="حالة الاشتراك"
        className={`flex flex-col gap-1 rounded-[30px] p-6 ${b.live ? "bg-blue text-white" : "bg-night text-white"}`}
      >
        <span className="font-display text-4xl">
          {PLANS[m.plan].name} {m.billing_cycle === "annual" ? "سنوي" : "شهري"}
        </span>
        <p className="text-lg">
          {b.state === "unpaid" && "صفحتك لسه مش منشورة. أول ما نأكد الدفع، الكود يشتغل."}
          {b.state === "active" && `شغال لحد ${formatDate(b.paidUntil!)}.`}
          {b.state === "grace" && `خلص ${formatDate(b.paidUntil!)}. الصفحة هتتقفل بعد ${b.hoursLeft} ساعة.`}
          {b.state === "expired" && `خلص ${formatDate(b.paidUntil!)}، والصفحة مقفولة لحد ما تجدّد.`}
        </p>
      </section>

      {open ? (
        <section aria-label="طلب الدفع" className="flex flex-col gap-3 rounded-[30px] bg-sun p-6">
          <p className="text-lg font-bold">
            طلبك ({requestLabel(open, PLANS, catalog)}، {formatEGP(open.amount)} ج.م) وصل وبنراجعه.
          </p>
          <p>بنأكد التحويل في العادة خلال ساعات الشغل، وصفحتك بتتفعّل لوحدها بعدها.</p>
          {IS_DEMO && (
            <form action={demoReview} className="flex flex-wrap gap-2 border-t border-night/20 pt-3">
              <input type="hidden" name="id" value={open.id} />
              <span className="w-full text-sm">وضع العرض: جرّب دور فريق QRPAY</span>
              <button name="approve" value="1" className="min-h-11 rounded-full bg-night px-5 text-sm font-bold text-white">
                أكّد الدفع
              </button>
              <button name="approve" value="0" className="min-h-11 rounded-full border-2 border-night px-5 text-sm font-bold">
                ارفض
              </button>
            </form>
          )}
        </section>
      ) : (
        <>
          {lastRejected && (
            <p role="alert" className="rounded-[22px] border-2 border-danger bg-white p-4 text-danger">
              آخر طلب اترفض{lastRejected.note ? `: ${lastRejected.note}` : "."}
            </p>
          )}
          <BillingForm plans={PLANS} initialPlan={wanted} initialCycle={m.billing_cycle} dest={dest} />
        </>
      )}

      {requests.length > 0 && (
        <section aria-labelledby="history" className="flex flex-col gap-2">
          <h2 id="history" className="text-xl font-bold">
            المدفوعات
          </h2>
          <ul className="flex flex-col gap-2">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-white px-5 py-3">
                <span>
                  {requestLabel(r, PLANS, catalog)} · {formatEGP(r.amount)} ج.م ·{" "}
                  {r.method === "fawry" ? "فوري" : "تحويل"}
                </span>
                <span className="text-sm text-muted">
                  {formatDate(new Date(r.created_at))} · {STATUS[r.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {IS_DEMO && (
        <form action={demoSetState} className="flex flex-wrap items-center gap-2 rounded-[22px] border-2 border-dashed border-line p-4 text-sm">
          <span className="w-full font-bold">وضع العرض: شوف حالات الاشتراك</span>
          {[
            ["unpaid", "لسه مدفعش"],
            ["active", "شغال"],
            ["soon", "قرب يخلص"],
            ["grace", "فترة السماح"],
            ["expired", "اتقفل"],
          ].map(([v, l]) => (
            <button key={v} name="state" value={v} className="min-h-11 rounded-full bg-white px-4 font-bold hover:bg-cloud">
              {l}
            </button>
          ))}
        </form>
      )}
    </div>
  );
}
