import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/brand";
import { inkOn } from "@/lib/color";
import { getPublicPage } from "@/lib/data";
import { PayPicker } from "./pay-picker";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) return { title: "الصفحة مش موجودة" };
  return {
    title: `ادفع لـ ${page.merchant.business_name}`,
    description: `ادفع لـ ${page.merchant.business_name} بـ InstaPay أو محفظتك.`,
    robots: { index: false },
  };
}

export default async function PayPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) notFound();
  const { merchant, methods } = page;
  const headerInk = inkOn(merchant.brand_color);

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-cloud">
      <header className="flex flex-col items-center gap-2.5 px-5 pb-14 pt-8 text-center" style={{ background: merchant.brand_color, color: headerInk }}>
        {merchant.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={merchant.logo_url} alt="" className="h-[72px] w-[72px] rounded-[20px] bg-white object-contain p-1.5" />
        ) : (
          <span aria-hidden="true" className="flex h-[72px] w-[72px] items-center justify-center rounded-[20px] bg-white text-2xl font-bold text-night">
            {merchant.business_name.slice(0, 1)}
          </span>
        )}
        <h1 className="text-2xl font-bold">{merchant.business_name}</h1>
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {merchant.verified ? (
            <span className="rounded-full bg-mint px-3 py-0.5 font-bold text-night">✓ تاجر موثّق</span>
          ) : (
            <span className="rounded-full bg-white/20 px-3 py-0.5">لسه مش موثّق</span>
          )}
          {merchant.city && <span className="opacity-85">{merchant.city}</span>}
        </p>
      </header>

      <PayPicker slug={merchant.slug} methods={methods} holder={merchant.account_holder_name} cta={merchant.cta_text} />

      <footer className="mt-auto flex flex-col items-center gap-1 px-4 pb-6 pt-4 text-center text-xs text-muted">
        {merchant.plan === "free" && (
          <Link href="/" className="ltr inline-flex items-center gap-1.5 hover:text-night">
            Powered by <Mark size={14} /> <strong className="font-display">QRPAY</strong>
          </Link>
        )}
        <span>الفلوس بتروح مباشرةً لحساب التاجر. QRPAY لا تستلم أي أموال.</span>
      </footer>
    </main>
  );
}
