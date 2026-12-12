import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { inkOn } from "@/lib/color";
import { getPublicPage } from "@/lib/data";
import { parseAmount } from "@/lib/methods";
import { PayView } from "./pay-view";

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

export default async function PayPage({ params, searchParams }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const { lang, amount } = await searchParams;
  const page = await getPublicPage(slug);
  if (!page) notFound();
  if (page.locked) return <PausedPage name={page.merchant.business_name} color={page.merchant.brand_color} />;
  // A shared link can suggest an amount (…/slug?amount=150); the payer can still change it.
  const suggested = typeof amount === "string" ? parseAmount(amount) : null;
  return <PayView page={page} lang={lang === "en" ? "en" : "ar"} amount={suggested} />;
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
