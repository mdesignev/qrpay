import type { Metadata } from "next";
import Link from "next/link";
import { btn } from "@/components/brand";
import { QrImage } from "@/components/qr-card";
import { Icon, TileLink } from "@/components/ui";
import { billingOf } from "@/lib/billing";
import { getMethods, getPlans, getStats, requireMerchant } from "@/lib/data";
import { IS_DEMO, siteUrl } from "@/lib/env";
import { METHODS } from "@/lib/methods";
import { payUrl } from "@/lib/qr";
import { normalizeQrStyle } from "@/lib/qr-style";
import { ShareTile } from "./share-tile";

export const metadata: Metadata = { title: "الرئيسية" };

export default async function DashboardHome({ searchParams }: PageProps<"/dashboard">) {
  const welcome = (await searchParams).welcome === "1";
  const m = (await requireMerchant()).merchant;
  const [methods, stats] = await Promise.all([getMethods(m.id), getStats()]);
  const pageUrl = `${siteUrl()}/${m.slug}`;
  const max = Math.max(1, ...stats.daily.map((d) => d.views));
  const top = stats.byMethod[0];
  const limit = (await getPlans())[m.plan].methodLimit;

  return (
    <div className="flex flex-col gap-4">
      {welcome && (
        <div role="status" className="flex items-center gap-3 rounded-[24px] bg-sun p-4 font-bold text-night">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
            <Icon name="check" />
          </span>
          {billingOf(m).live ? (
            "صفحتك جاهزة! نزّل الكود واطبعه وحطّه قدام زباينك."
          ) : (
            <span>
              صفحتك جاهزة. فاضل خطوة واحدة:{" "}
              <Link href="/dashboard/billing" className="underline underline-offset-4">
                اشترك عشان تتنشر
              </Link>
              .
            </span>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* Hero: the merchant's QR on a cobalt signboard */}
        <section className="flex flex-col gap-5 rounded-[30px] bg-blue p-5 text-white sm:flex-row sm:items-center sm:p-6">
          <div className="sticker shrink-0 self-start rounded-[22px] bg-sun p-2.5">
            <div className="rounded-2xl bg-white p-2">
              <QrImage
                text={payUrl(siteUrl(), m.slug)}
                style={normalizeQrStyle(m.qr_style)}
                logo={{ src: m.logo_url, initial: m.business_name.slice(0, 1) }}
                className="h-28 w-28 text-2xl sm:h-32 sm:w-32"
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-display text-[40px] leading-[1.05]">{m.business_name}</h1>
            <p className="ltr truncate text-end text-sm">{pageUrl.replace(/^https?:\/\//, "")}</p>
            <p className="text-sm">{methods.filter((x) => x.is_active).length} وسيلة دفع شغالة</p>
          </div>
        </section>

        {/* One compact stats card instead of a dashboard wall */}
        <section aria-labelledby="week" className="flex items-end justify-between gap-4 rounded-[30px] bg-white p-5">
          <div className="flex flex-col gap-1">
            <h2 id="week" className="text-sm text-muted">
              الأسبوع ده {IS_DEMO && <span className="text-xs">(تجريبي)</span>}
            </h2>
            <p>
              <span className="font-display text-5xl leading-none">{stats.views7d}</span>{" "}
              <span className="text-sm text-ink-2">زيارة للصفحة</span>
            </p>
            <p className="text-sm text-ink-2">
              من الأول: <span className="font-num font-bold">{stats.viewsTotal}</span> زيارة
            </p>
            {top && <p className="text-sm text-ink-2">الأكتر استخداماً: {METHODS[top.kind].name}</p>}
          </div>
          <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
            {stats.daily.map((d, i) => (
              <span
                key={d.day}
                className={`w-3 rounded-full ${i === stats.daily.length - 1 ? "bg-sun" : "bg-blue"}`}
                style={{ height: `${Math.max(8, (d.views / max) * 100)}%` }}
              />
            ))}
          </div>
        </section>
      </div>

      {methods.length === 0 && (
        <Link href="/dashboard/wallets" className={`${btn.primary} min-h-14`}>
          <Icon name="plus" size={20} />
          ضيف أول محفظة
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <TileLink href="/dashboard/qr" icon="print" title="صمّم واطبع الكود" sub="شكل الكود، ستيكر 10×15، PNG وSVG" tone="blue" />
        <TileLink href="/dashboard/look" icon="eye" title="شكل صفحة الدفع" sub="الألوان والزراير والروابط" />
        <ShareTile url={pageUrl} name={m.business_name} />
        <TileLink
          href="/dashboard/wallets"
          icon="wallet"
          title="المحافظ"
          sub={`${methods.length} من ${Number.isFinite(limit) ? limit : "∞"}`}
        />
        <TileLink href={`/${m.slug}`} icon="eye" title="شوف صفحتك" sub="زي ما الزبون بيشوفها" />
      </div>
    </div>
  );
}
