import type { Metadata } from "next";
import Link from "next/link";
import { CONFIGURABLE, isAddonActive, type AddonKey } from "@/lib/addons";
import { formatDate } from "@/lib/billing";
import {
  getAddonCatalog,
  getAddonPrice,
  getBillingDest,
  getInbox,
  getMerchantAddons,
  getPaymentRequests,
  getPlans,
  getSession,
} from "@/lib/data";
import { formatEGP } from "@/lib/plans";
import { AddonBuyForm } from "./buy-form";

export const metadata: Metadata = { title: "متجر الإضافات" };

export default async function AddonsPage({ searchParams }: PageProps<"/dashboard/addons">) {
  const sp = await searchParams;
  const m = (await getSession())!.merchant!;
  const [catalog, owned, requests, price, plans] = await Promise.all([
    getAddonCatalog(),
    getMerchantAddons(m.id),
    getPaymentRequests(m.id),
    getAddonPrice(),
    getPlans(),
  ]);
  const ultimate = m.plan === "ultimate";
  const pendingKeys = new Set(requests.filter((r) => r.kind === "addon" && r.status === "pending").map((r) => r.addon_key));
  const ownedBy = new Map(owned.map((a) => [a.addon_key, a]));
  const activeCount = owned.filter((a) => isAddonActive(a)).length;
  const hasInbox = owned.some((a) => (a.addon_key === "proof" || a.addon_key === "reviews") && isAddonActive(a));
  const unseen = hasInbox ? (await getInbox(m.id)).filter((i) => !i.seen).length : 0;

  const buyKey = typeof sp.buy === "string" ? (sp.buy as AddonKey) : null;
  const buying = ultimate && buyKey && CONFIGURABLE[buyKey] && !pendingKeys.has(buyKey) ? catalog.find((a) => a.key === buyKey) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-5xl">متجر الإضافات</h1>
          <p className="text-ink-2">
            أي إضافة بـ {formatEGP(price)} ج.م في السنة، وبتظهر على صفحتك أول ما تتفعّل.
          </p>
        </div>
        {ultimate && hasInbox && (
          <Link href="/dashboard/inbox" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold hover:bg-sun">
            الوارد
            {unseen > 0 && <span className="rounded-full bg-blue px-2 py-0.5 text-xs text-white">{unseen}</span>}
          </Link>
        )}
        {ultimate && (
          <span className="text-sm font-bold">
            {activeCount} مفعّلة{pendingKeys.size > 0 && ` · ${pendingKeys.size} مستنية تأكيد الدفع`}
          </span>
        )}
      </div>

      {!ultimate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] bg-night p-5 text-white">
          <p className="font-bold">الإضافات متاحة في خطة {plans.ultimate.name}. خطتك دلوقتي {plans[m.plan].name}.</p>
          <Link
            href="/dashboard/billing?plan=ultimate"
            className="inline-flex min-h-11 items-center rounded-full bg-sun px-5 text-sm font-bold text-night hover:bg-white"
          >
            اشترك في {plans.ultimate.name}
          </Link>
        </div>
      )}

      {buying && <AddonBuyForm addonKey={buying.key} name={buying.name} price={price} dest={await getBillingDest()} />}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {catalog
          .filter((a) => a.available || ownedBy.has(a.key))
          .map((a) => {
            const mine = ownedBy.get(a.key);
            const active = isAddonActive(mine);
            const pending = pendingKeys.has(a.key);
            const ready = !!CONFIGURABLE[a.key];
            const tone = active ? "bg-blue text-white" : pending ? "border-2 border-dashed border-blue bg-white" : "bg-white";
            return (
              <li key={a.key} className={`flex flex-col gap-3 rounded-[26px] p-5 ${tone} ${!ready && !active ? "opacity-70" : ""}`}>
                <h2 className="font-display text-[28px] leading-tight">{a.name}</h2>
                <p className={`leading-relaxed ${active ? "" : "text-muted"}`}>{a.description}</p>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                  {active ? (
                    <>
                      <span className="rounded-full bg-sun px-3.5 py-1.5 text-sm font-bold text-night">
                        مفعّلة لحد {formatDate(new Date(mine!.active_until!))}
                      </span>
                      {CONFIGURABLE[a.key] && (
                        <Link
                          href={CONFIGURABLE[a.key]!}
                          className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-bold text-night hover:bg-sun"
                        >
                          اظبطها
                        </Link>
                      )}
                    </>
                  ) : pending ? (
                    <span className="text-sm font-bold text-blue">بعتّ إيصال التحويل · مستنية التأكيد</span>
                  ) : !ready ? (
                    <span className="rounded-full bg-cloud px-3.5 py-1.5 text-sm font-bold text-ink-2">قريبًا</span>
                  ) : ultimate ? (
                    <Link
                      href={`/dashboard/addons?buy=${a.key}`}
                      className="inline-flex min-h-11 items-center rounded-full bg-sun px-5 text-[15px] font-bold text-night hover:bg-night hover:text-white"
                    >
                      {mine ? "جدّد" : "فعّل"} · {formatEGP(price)} ج.م
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
