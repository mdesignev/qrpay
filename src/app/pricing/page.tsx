import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { ADDON_PRICE_YEARLY, GRACE_HOURS } from "@/lib/plans";
import { getPlans } from "@/lib/data";
import { PlansGrid } from "./plans-grid";

export const metadata: Metadata = { title: "الأسعار" };

export default async function PricingPage() {
  const plans = await getPlans();
  return (
    <>
      <SiteHeader tone="cobalt" />
      <main id="main" className="flex flex-1 flex-col">
        <section className="bg-blue text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pb-8 pt-8">
            <h1 className="font-display text-[56px] leading-[1.05] sm:text-[76px]">اختار خطتك</h1>
            <p className="max-w-xl text-lg leading-relaxed">
              اشتراك ثابت، ومن غير أي نسبة على تحويلاتك، لأن الفلوس أصلاً مش بتعدّي علينا.
            </p>
          </div>
        </section>
        <section style={{ background: "linear-gradient(var(--color-blue) 0 170px, var(--color-cloud) 170px)" }}>
          <div className="mx-auto max-w-6xl px-5 pb-16">
            <PlansGrid plans={plans} />
          </div>
        </section>
        <section aria-labelledby="notes" className="mx-auto w-full max-w-6xl px-5 pb-20">
          <h2 id="notes" className="sr-only">
            تفاصيل الاشتراك
          </h2>
          <ul className="grid gap-3 text-ink-2 md:grid-cols-2">
            <li className="rounded-[22px] bg-white p-5 leading-relaxed">
              أي إضافة من متجر الإضافات بـ {ADDON_PRICE_YEARLY} ج.م في السنة، ومتاحة في خطة التيميت.
            </li>
            <li className="rounded-[22px] bg-white p-5 leading-relaxed">الأسعار شاملة ضريبة القيمة المضافة 14%.</li>
            <li className="rounded-[22px] bg-white p-5 leading-relaxed">الدفع عن طريق فوري أو تحويل.</li>
            <li className="rounded-[22px] bg-white p-5 leading-relaxed">
              لو التجديد اتأخر، صفحتك بتفضل شغالة {GRACE_HOURS} ساعة لحد ما تدفع.
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
