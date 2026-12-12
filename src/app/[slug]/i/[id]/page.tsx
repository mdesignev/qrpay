import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicInvoice, getPublicPage } from "@/lib/data";
import { formatEGP } from "@/lib/plans";
import { PayView } from "../../pay-view";

export const metadata: Metadata = { title: "فاتورة", robots: { index: false } };

/** «فاتورة QR بمبلغ»: the merchant's pay page with the amount for one order on top. */
export default async function InvoicePage({ params, searchParams }: PageProps<"/[slug]/i/[id]">) {
  const { slug, id } = await params;
  const { lang } = await searchParams;
  const [page, invoice] = await Promise.all([getPublicPage(slug), getPublicInvoice(slug, id)]);
  if (!page || page.locked || !invoice) notFound();
  const en = lang === "en" && !!page.addons?.bilingual;
  return (
    <PayView
      page={page}
      lang={en ? "en" : "ar"}
      amount={invoice.paid ? null : invoice.amount}
      lockAmount
      top={
        <section aria-label={en ? "Amount due" : "المبلغ المطلوب"} className="mx-5 flex flex-col items-center gap-1 rounded-[26px] bg-white p-5 text-center text-night">
          <span className="text-sm font-bold text-muted">
            {invoice.paid ? (en ? "Paid ✓" : "اتدفعت ✓") : en ? "Amount due" : "المبلغ المطلوب"}
          </span>
          <span className="font-display text-6xl leading-none">
            {formatEGP(invoice.amount)} <span className="text-2xl">{en ? "EGP" : "ج.م"}</span>
          </span>
          {invoice.ref && <span className="font-bold">{en ? `Order #${invoice.ref}` : `طلب رقم ${invoice.ref}`}</span>}
          {invoice.note && <span className="text-sm text-muted">{invoice.note}</span>}
        </section>
      }
    />
  );
}
