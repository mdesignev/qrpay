import type { Metadata } from "next";
import Link from "next/link";
import { billingOf, formatDate } from "@/lib/billing";
import { adminRequests, adminVisits, getAddonCatalog, getPlans } from "@/lib/data";
import { requestLabel } from "@/lib/requests";
import { formatEGP } from "@/lib/plans";
import { reviewPayment } from "./actions";

export const metadata: Metadata = { title: "طلبات الدفع" };

const STATUS = { pending: "مستني", approved: "اتأكد", rejected: "اترفض" } as const;
const when = (iso: string) =>
  new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export default async function AdminRequestsPage() {
  const [pending, all, plans, catalog, visits] = await Promise.all([
    adminRequests("pending"),
    adminRequests("all"),
    getPlans(),
    getAddonCatalog(),
    adminVisits(),
  ]);
  const done = all.filter((r) => r.status !== "pending").slice(0, 20);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-5xl">طلبات الدفع</h1>
        <p className="text-ink-2">
          قارن الرقم والمبلغ بالتحويل اللي وصلك في InstaPay أو المحفظة، وبعدين أكّد. التأكيد بيفعّل الصفحة ويمد الاشتراك على طول.
        </p>
      </div>

      <section aria-labelledby="visits" className="flex flex-col gap-3">
        <h2 id="visits" className="text-xl font-bold">
          زيارات صفحات التجار
        </h2>
        <ul className="grid grid-cols-3 gap-3">
          {[
            { label: "النهارده", n: visits.today },
            { label: "آخر 7 أيام", n: visits.last7 },
            { label: "من الأول", n: visits.total },
          ].map((v) => (
            <li key={v.label} className="flex flex-col gap-1 rounded-[22px] bg-white p-4">
              <span className="text-sm text-muted">{v.label}</span>
              <span className="font-display text-4xl leading-none">{v.n}</span>
            </li>
          ))}
        </ul>
        <Link href="/admin/merchants" className="text-sm text-blue underline-offset-4 hover:underline">
          زيارات كل تاجر في صفحة التجار
        </Link>
      </section>

      {pending.length === 0 ? (
        <p className="rounded-[26px] bg-white p-6 text-lg">مفيش طلبات مستنية دلوقتي.</p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {pending.map((r) => {
            const b = r.merchant ? billingOf(r.merchant) : null;
            return (
              <li key={r.id} className="flex flex-col gap-4 rounded-[28px] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="font-display text-3xl">{r.merchant?.business_name ?? "تاجر"}</span>
                    {r.merchant && (
                      <Link href={`/${r.merchant.slug}`} className="ltr text-end text-sm text-blue underline-offset-4 hover:underline">
                        /{r.merchant.slug}
                      </Link>
                    )}
                  </div>
                  <span className="text-sm text-muted">{when(r.created_at)}</span>
                </div>
                <dl className="grid grid-cols-2 gap-3 rounded-[20px] bg-cloud p-4">
                  <div>
                    <dt className="text-xs text-muted">المبلغ</dt>
                    <dd className="font-num text-2xl font-bold">{formatEGP(r.amount)} ج.م</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">الطلب</dt>
                    <dd className="font-bold">
                      {requestLabel(r, plans, catalog)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{r.method === "fawry" ? "مرجع فوري" : "حوّل من / رقم العملية"}</dt>
                    <dd className="ltr select-all text-end font-num text-lg font-bold">{r.reference}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">حالة الصفحة دلوقتي</dt>
                    <dd className="font-bold">
                      {!b || b.state === "unpaid" ? "لسه متنشرتش" : b.live ? `شغالة لحد ${formatDate(b.paidUntil!)}` : "مقفولة"}
                    </dd>
                  </div>
                </dl>
                {r.proof_path ? (
                  <a href={r.proof_path} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-2 rounded-[20px] bg-cloud p-3">
                    <span className="text-xs text-muted">صورة إثبات التحويل (اضغط للتكبير)</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.proof_path} alt="صورة إثبات التحويل" className="max-h-72 w-full rounded-2xl object-contain" />
                  </a>
                ) : (
                  <p className="text-sm text-muted">التاجر مرفقش صورة إثبات.</p>
                )}
                <form action={reviewPayment} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="flex flex-col gap-1.5 text-sm font-bold">
                    ملاحظة للتاجر (لو هترفض)
                    <input
                      name="note"
                      maxLength={200}
                      placeholder="مثلاً: المبلغ اللي وصل 300 مش 320"
                      className="min-h-11 rounded-2xl border-2 border-line px-4 font-normal"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button name="approve" value="1" className="inline-flex min-h-12 items-center rounded-full bg-blue px-6 font-bold text-white hover:bg-night">
                      أكّد الدفع وفعّل
                    </button>
                    <button name="approve" value="0" className="inline-flex min-h-12 items-center rounded-full border-2 border-danger px-6 font-bold text-danger hover:bg-red-50">
                      ارفض
                    </button>
                  </div>
                </form>
              </li>
            );
          })}
        </ul>
      )}

      {done.length > 0 && (
        <section aria-labelledby="done" className="flex flex-col gap-3">
          <h2 id="done" className="text-xl font-bold">
            آخر الطلبات اللي اتراجعت
          </h2>
          <div className="overflow-x-auto rounded-[22px] bg-white">
            <table className="w-full min-w-[640px] text-start text-sm">
              <thead className="text-muted">
                <tr className="border-b border-line-soft">
                  <th className="p-3 text-start font-medium">التاجر</th>
                  <th className="p-3 text-start font-medium">الطلب</th>
                  <th className="p-3 text-start font-medium">المبلغ</th>
                  <th className="p-3 text-start font-medium">المرجع</th>
                  <th className="p-3 text-start font-medium">الحالة</th>
                  <th className="p-3 text-start font-medium">اتراجع</th>
                </tr>
              </thead>
              <tbody>
                {done.map((r) => (
                  <tr key={r.id} className="border-b border-line-soft last:border-0">
                    <td className="p-3 font-bold">{r.merchant?.business_name}</td>
                    <td className="p-3">
                      {requestLabel(r, plans, catalog)}
                    </td>
                    <td className="p-3 font-num">{formatEGP(r.amount)}</td>
                    <td className="ltr p-3 text-end font-num">{r.reference}</td>
                    <td className={`p-3 font-bold ${r.status === "rejected" ? "text-danger" : ""}`}>{STATUS[r.status]}</td>
                    <td className="p-3 text-muted">{r.reviewed_at ? when(r.reviewed_at) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
