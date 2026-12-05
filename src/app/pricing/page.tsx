import type { Metadata } from "next";
import Link from "next/link";
import { btn } from "@/components/brand";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "الأسعار" };

const extras = [
  "كيت طباعة مطبوع ومتوصّل (ستاند أكريليك + ستيكرز)",
  "تصميم QR وصفحة دفع مخصوصة من فريق التصميم",
  "إدخال المنيو أو الكتالوج نيابةً عنك",
];

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-14">
        <h1 className="text-4xl font-bold">باقات بسيطة، من غير عمولة على تحويلاتك</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-2">
          بتدفع اشتراك ثابت. إحنا مش بناخد نسبة من أي تحويل، لأن الفلوس مش بتعدّي علينا أصلاً.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {Object.values(PLANS).map((p) => {
            const featured = p.id === "pro";
            return (
              <section
                key={p.id}
                aria-labelledby={`plan-${p.id}`}
                className={`flex flex-col gap-5 rounded-[24px] p-7 ${featured ? "bg-night text-white" : "bg-white"}`}
              >
                <div>
                  <h2 id={`plan-${p.id}`} className="ltr text-start font-display text-2xl font-bold">
                    {p.name}
                  </h2>
                  <p className={`mt-2 text-xl font-bold ${featured ? "text-mint" : "text-blue"}`}>{p.priceLabel}</p>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span aria-hidden="true" className={featured ? "text-mint" : "text-blue"}>
                        ✓
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={`mt-auto ${featured ? `${btn.primary} bg-mint text-night hover:bg-white` : btn.secondary}`}
                >
                  {p.id === "free" ? "ابدأ مجاناً" : "ابدأ وارقّي بعدين"}
                </Link>
              </section>
            );
          })}
        </div>

        <section aria-labelledby="extras" className="mt-12 rounded-[24px] bg-white p-7">
          <h2 id="extras" className="text-xl font-bold">
            خدمات بتدفعها مرة واحدة
          </h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {extras.map((e) => (
              <li key={e} className="rounded-xl bg-cloud p-4 leading-relaxed">
                {e}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">الأسعار النهائية بتتحدد بعد مراجعة خطة التسعير.</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
