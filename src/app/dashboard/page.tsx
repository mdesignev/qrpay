import type { Metadata } from "next";
import Link from "next/link";
import { btn } from "@/components/brand";
import { QrImage } from "@/components/qr-card";
import { Icon, TileLink } from "@/components/ui";
import { getMethods, getSession, getStats } from "@/lib/data";
import { IS_DEMO, siteUrl } from "@/lib/env";
import { METHODS } from "@/lib/methods";
import { methodLimit } from "@/lib/plans";
import { payUrl } from "@/lib/qr";
import { ShareTile } from "./share-tile";

export const metadata: Metadata = { title: "الرئيسية" };

export default async function DashboardHome({ searchParams }: PageProps<"/dashboard">) {
  const welcome = (await searchParams).welcome === "1";
  const m = (await getSession())!.merchant!;
  const [methods, stats] = await Promise.all([getMethods(m.id), getStats()]);
  const pageUrl = `${siteUrl()}/${m.slug}`;
  const max = Math.max(1, ...stats.daily.map((d) => d.views));
  const top = stats.byMethod[0];
  const limit = methodLimit(m.plan);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {welcome && (
        <div role="status" className="flex items-center gap-3 rounded-[22px] bg-mint p-4 font-bold text-night">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
            <Icon name="check" />
          </span>
          صفحتك جاهزة! اطبع الـ QR وحطّه قدام عملاءك.
        </div>
      )}

      {/* Hero: the merchant's QR, front and centre */}
      <section className="flex items-center gap-4 rounded-[26px] bg-night p-4 text-white sm:p-5">
        <div className="shrink-0 rounded-2xl bg-white p-2">
          <QrImage text={payUrl(siteUrl(), m.slug)} className="h-24 w-24 sm:h-28 sm:w-28" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate text-xl font-bold">{m.business_name}</h1>
          <p className="ltr truncate text-end text-sm text-[#B9C2E8]">{pageUrl.replace(/^https?:\/\//, "")}</p>
          <p className="text-sm text-[#B9C2E8]">
            {methods.filter((x) => x.is_active).length} وسيلة دفع شغالة
          </p>
        </div>
      </section>

      {methods.length === 0 && (
        <Link href="/dashboard/wallets" className={`${btn.primary} min-h-14`}>
          <Icon name="plus" size={20} />
          ضيف أول محفظة
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3">
        <TileLink href="/dashboard/qr" icon="print" title="اطبع الـ QR" sub="ستاند، ستيكر، شاشة" tone="blue" />
        <ShareTile url={pageUrl} name={m.business_name} />
        <TileLink
          href="/dashboard/wallets"
          icon="wallet"
          title="المحافظ"
          sub={`${methods.length} من ${limit > 10 ? "∞" : limit}`}
        />
        <TileLink href={`/${m.slug}`} icon="eye" title="شوف صفحتك" sub="زي ما العميل بيشوفها" />
      </div>

      {/* One compact stats card instead of a dashboard wall */}
      <section aria-labelledby="week" className="flex items-end justify-between gap-4 rounded-[22px] bg-white p-4">
        <div className="flex flex-col gap-1">
          <h2 id="week" className="text-sm text-muted">
            الأسبوع ده {IS_DEMO && <span className="text-xs">(تجريبي)</span>}
          </h2>
          <p>
            <span className="font-display text-3xl font-bold">{stats.views7d}</span>{" "}
            <span className="text-sm text-ink-2">زيارة للصفحة</span>
          </p>
          {top && <p className="text-sm text-ink-2">الأكتر استخداماً: {METHODS[top.kind].name}</p>}
        </div>
        <div className="flex h-14 items-end gap-1" aria-hidden="true">
          {stats.daily.map((d, i) => (
            <span
              key={d.day}
              className={`w-2.5 rounded-full ${i === stats.daily.length - 1 ? "bg-mint" : "bg-blue/70"}`}
              style={{ height: `${Math.max(8, (d.views / max) * 100)}%` }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
