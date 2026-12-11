import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { btn } from "@/components/brand";
import { isAddonActive, isAddonKey } from "@/lib/addons";
import { getAddonCatalog, getInvoices, getMerchantAddon, requireMerchant } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { CatalogEditor, FlatEditor, HoursEditor, LinksEditor, MenuEditor } from "./editors";
import { FLAT_FIELDS } from "./flat-fields";
import { InvoiceManager } from "./invoices";

export async function generateMetadata({ params }: PageProps<"/dashboard/addons/[key]">): Promise<Metadata> {
  const { key } = await params;
  const a = (await getAddonCatalog()).find((x) => x.key === key);
  return { title: a?.name ?? "إضافة" };
}

const HELP: Record<string, string> = {
  whatsapp_order: "الزبون بيختار من المنيو والكميات، والطلب بيوصلك رسالة جاهزة على واتساب. محتاجة إضافة المنيو مفعّلة.",
  booking: "الزبون بيختار اليوم والساعة وعدد الأفراد، والحجز بيوصلك رسالة على واتساب.",
  proof: "تحت المحافظ بيظهر زرار «ارفع صورة التحويل». الصور بتوصلك في «الوارد».",
  reviews: "الزبون بيختار عدد النجوم. التقييم العالي بيروح لجوجل، والأقل بيوصلك إنت في «الوارد».",
  invoice: "اعمل كود لطلب واحد بمبلغ محدد. الزبون بيمسحه ويشوف المبلغ ومحافظك.",
  vcard: "زرار «احفظ رقمنا» على صفحتك بيضيف بياناتك لجهات الاتصال على موبايل الزبون.",
  bilingual: "زرار English بيظهر فوق صفحتك، والزبون يقلب بين اللغتين.",
};

export default async function AddonSettingsPage({ params }: PageProps<"/dashboard/addons/[key]">) {
  const { key } = await params;
  if (!isAddonKey(key)) notFound();
  const m = (await requireMerchant()).merchant;
  const addon = await getMerchantAddon(m.id, key);
  if (m.plan !== "ultimate" || !isAddonActive(addon)) redirect("/dashboard/addons");
  const meta = (await getAddonCatalog()).find((a) => a.key === key)!;
  const value = (addon!.settings ?? {}) as Record<string, never>;
  const flat = FLAT_FIELDS[key];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Link href="/dashboard/addons" className="text-sm font-bold text-blue hover:underline">
            متجر الإضافات
          </Link>
          <h1 className="font-display text-5xl">{meta.name}</h1>
          <p className="max-w-2xl text-ink-2">{HELP[key] ?? meta.description}</p>
        </div>
        <Link href={`/${m.slug}`} className={btn.secondary}>
          شوف صفحتك
        </Link>
      </div>
      {key === "hours" ? (
        <HoursEditor value={value} />
      ) : key === "menu" ? (
        <MenuEditor value={value} />
      ) : key === "catalog" ? (
        <CatalogEditor value={value} />
      ) : key === "card_links" ? (
        <LinksEditor value={value} />
      ) : key === "invoice" ? (
        <InvoiceManager base={`${siteUrl()}/${m.slug}`} invoices={await getInvoices(m.id)} />
      ) : flat ? (
        <FlatEditor addon={key} fields={flat} value={value} />
      ) : null}
    </div>
  );
}
