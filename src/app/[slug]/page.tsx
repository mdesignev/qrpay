import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inkOn } from "@/lib/color";
import { getPlans, getPublicPage } from "@/lib/data";
import { PayPicker } from "./pay-picker";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicPage(slug);
  if (!page) return { title: "الصفحة مش موجودة" };
  if (page.locked) return { title: page.merchant.business_name, robots: { index: false } };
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
  if (page.locked) return <PausedPage name={page.merchant.business_name} color={page.merchant.brand_color} />;
  const { merchant, methods } = page;
  const headerInk = inkOn(merchant.brand_color);

  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 pt-10"
      style={{ background: merchant.brand_color, color: headerInk }}
    >
      <header className="flex flex-col items-center gap-3 px-5 text-center">
        {merchant.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={merchant.logo_url} alt="" className="h-20 w-20 rounded-full bg-white object-contain p-2" />
        ) : (
          <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full bg-sun font-display text-4xl text-night">
            {merchant.business_name.slice(0, 1)}
          </span>
        )}
        <h1 className="font-display text-[44px] leading-[1.1]">{merchant.business_name}</h1>
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {merchant.verified ? (
            <span className="rounded-full bg-white px-3 py-1 font-bold text-night">✓ تاجر موثّق</span>
          ) : (
            <span className="rounded-full border border-current px-3 py-1">لسه مش موثّق</span>
          )}
          {merchant.city && <span>{merchant.city}</span>}
        </p>
      </header>

      <PayPicker
        slug={merchant.slug}
        methods={methods}
        holder={merchant.account_holder_name}
        cta={merchant.cta_text}
        ink={headerInk}
      />

      <footer className="mt-auto flex flex-col items-center gap-3 px-5 pb-8 pt-2 text-center text-xs">
        {(await getPlans())[merchant.plan]?.branding && (
          <Link
            href="/"
            className="sticker ltr inline-flex min-h-11 items-center rounded-lg bg-sun px-3 font-display text-lg text-night"
          >
            by QRPAY
          </Link>
        )}
        <span>الفلوس بتروح مباشرةً لحساب التاجر. QRPAY مش بتستلم أي فلوس.</span>
      </footer>
    </main>
  );
}

/** The printed QR keeps working: it says the page is paused instead of "not found", and shows no wallets. */
function PausedPage({ name, color }: { name: string; color: string }) {
  const ink = inkOn(color);
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center"
      style={{ background: color, color: ink }}
    >
      <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full bg-sun font-display text-4xl text-night">
        {name.slice(0, 1)}
      </span>
      <h1 className="font-display text-[40px] leading-[1.1]">{name}</h1>
      <p className="max-w-xs text-lg leading-relaxed">صفحة الدفع متوقفة مؤقتًا. اسأل في المحل عن طريقة الدفع.</p>
    </main>
  );
}
