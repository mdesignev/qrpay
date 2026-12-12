import Link from "next/link";
import type {
  BilingualSettings,
  BookingSettings,
  CardLinksSettings,
  CatalogSettings,
  HoursSettings,
  MenuSettings,
  OfferSettings,
  ProofSettings,
  ReviewsSettings,
  TipsSettings,
  WhatsappOrderSettings,
  WifiSettings,
} from "@/lib/addon-schemas";
import type { SocialSettings } from "@/lib/addons";
import { inkOn } from "@/lib/color";
import { getPlans } from "@/lib/data";
import { LOGO_CLASS, normalizePageTheme, pageBackground } from "@/lib/page-theme";
import { PAY_T, type Lang } from "@/lib/pay-i18n";
import type { PublicPage } from "@/lib/types";
import { CardLinksBlock, CatalogBlock, HoursPill, OfferCard, VcardLink } from "./addon-blocks";
import { BookingBlock, MenuBlock, ProofBlock, ReviewsBlock, TipsBlock, WifiBlock } from "./addon-widgets";
import { PayPicker } from "./pay-picker";
import { SocialRow } from "./social-row";

/** The merchant's pay page: header, wallets, and every live add-on in a fixed order. */
export async function PayView({
  page,
  lang,
  top,
  amount = null,
  lockAmount = false,
}: {
  page: PublicPage;
  lang: Lang;
  top?: React.ReactNode;
  amount?: number | null;
  lockAmount?: boolean;
}) {
  const { merchant, methods } = page;
  const theme = normalizePageTheme(merchant.page_theme);
  const a = page.addons ?? {};
  const bi = a.bilingual as BilingualSettings | undefined;
  const L: Lang = bi ? lang : "ar";
  const t = PAY_T[L];
  const ink = inkOn(merchant.brand_color);
  const name = L === "en" && bi?.name_en ? bi.name_en : merchant.business_name;
  const cta = L === "en" ? (bi?.cta_en ?? merchant.cta_text) : merchant.cta_text;
  const holder = L === "en" && bi?.holder_en ? bi.holder_en : merchant.account_holder_name;
  const order = a.whatsapp_order as WhatsappOrderSettings | undefined;
  const menu = a.menu as MenuSettings | undefined;

  return (
    <main
      id="main"
      lang={L}
      dir={t.dir}
      className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 pt-10"
      style={{ background: pageBackground(merchant.brand_color, theme), color: ink }}
    >
      {bi && (
        <Link
          href={L === "ar" ? "?lang=en" : "?"}
          hrefLang={L === "ar" ? "en" : "ar"}
          className="absolute end-4 top-4 inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-bold text-night"
        >
          {t.switchTo}
        </Link>
      )}
      <header className="flex flex-col items-center gap-3 px-5 text-center">
        {merchant.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={merchant.logo_url} alt="" className={`h-20 w-20 bg-white object-contain p-2 ${LOGO_CLASS[theme.logoShape]}`} />
        ) : (
          <span aria-hidden="true" className={`flex h-20 w-20 items-center justify-center bg-sun font-display text-4xl text-night ${LOGO_CLASS[theme.logoShape]}`}>
            {name.slice(0, 1)}
          </span>
        )}
        <h1 className="font-display text-[44px] leading-[1.1]">{name}</h1>
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {merchant.verified ? (
            <span className="rounded-full bg-white px-3 py-1 font-bold text-night">{t.verified}</span>
          ) : (
            <span className="rounded-full border border-current px-3 py-1">{t.unverified}</span>
          )}
          {merchant.city && L === "ar" && theme.showCity && <span>{merchant.city}</span>}
        </p>
        {a.hours && <HoursPill s={a.hours as HoursSettings} lang={L} />}
      </header>

      {top}
      {a.offers && <OfferCard s={a.offers as OfferSettings} lang={L} />}

      <PayPicker
        slug={merchant.slug}
        methods={methods}
        holder={holder}
        cta={cta}
        ink={ink}
        lang={L}
        theme={theme}
        amount={amount}
        lockAmount={lockAmount}
      />

      {a.card_links && <CardLinksBlock s={a.card_links as CardLinksSettings} lang={L} />}
      {a.tips && <TipsBlock s={a.tips as TipsSettings} lang={L} />}
      {a.proof && <ProofBlock slug={merchant.slug} note={(a.proof as ProofSettings).note ?? ""} lang={L} />}
      {a.social && <SocialRow settings={a.social as SocialSettings} lang={L} />}
      {menu && menu.sections?.length > 0 && (
        <MenuBlock menu={menu} order={order?.whatsapp ? order : null} shop={merchant.business_name} lang={L} />
      )}
      {a.catalog && <CatalogBlock s={a.catalog as CatalogSettings} lang={L} />}
      {(a.booking as BookingSettings | undefined)?.whatsapp && <BookingBlock s={a.booking as BookingSettings} lang={L} />}
      {(a.reviews as ReviewsSettings | undefined)?.googleUrl && (
        <ReviewsBlock slug={merchant.slug} s={a.reviews as ReviewsSettings} lang={L} />
      )}
      {(a.wifi as WifiSettings | undefined)?.ssid && <WifiBlock s={a.wifi as WifiSettings} lang={L} />}
      {(a.vcard as { name?: string } | undefined)?.name && <VcardLink slug={merchant.slug} lang={L} />}

      <footer className="mt-auto flex flex-col items-center gap-3 px-5 pb-8 pt-2 text-center text-xs">
        {(await getPlans())[merchant.plan]?.branding && (
          <Link href="/" className="sticker ltr inline-flex min-h-11 items-center rounded-lg bg-sun px-3 font-display text-lg text-night">
            by QRPAY
          </Link>
        )}
        <span>{t.noMoney}</span>
      </footer>
    </main>
  );
}
