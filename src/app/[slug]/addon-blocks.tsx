import Link from "next/link";
import {
  DAY_NAMES,
  WEEK_ORDER,
  cairoNow,
  fmtTime,
  offerLive,
  openState,
  waLink,
  type CardLinksSettings,
  type CatalogSettings,
  type HoursSettings,
  type OfferSettings,
} from "@/lib/addon-schemas";
import { BLOCK_T, type Lang } from "@/lib/pay-i18n";
import { formatEGP } from "@/lib/plans";
import { CopyButton } from "./addon-widgets";

const card = "mx-5 flex flex-col gap-3 rounded-[26px] bg-white p-5 text-night";
const DAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const time = (t: string, lang: Lang) => (lang === "ar" ? fmtTime(t) : t);

export function HoursPill({ s, lang }: { s: HoursSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  const now = cairoNow();
  const st = openState(s, now);
  const day = (d: number) => (lang === "ar" ? DAY_NAMES[d] : DAY_EN[d]);
  const when = (d: number) => (d === now.day ? t.today : d === (now.day + 1) % 7 ? t.tomorrow : day(d));
  const label = st.open
    ? `${t.openNow} · ${t.until} ${time(st.until!, lang)}`
    : `${t.closed}${st.opensAt ? ` · ${t.opens} ${when(st.opensDay!)} ${time(st.opensAt, lang)}` : ""}`;
  return (
    <details className="group w-full max-w-xs text-sm">
      <summary
        className={`mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full px-4 font-bold ${
          st.open ? "bg-[#DFF6E8] text-[#0B5A33]" : "bg-white text-night"
        }`}
      >
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${st.open ? "bg-[#0E7A4F]" : "bg-danger"}`} />
        {label}
      </summary>
      <ul aria-label={t.week} className="mt-2 flex flex-col gap-1 rounded-2xl bg-white p-3 text-night">
        {WEEK_ORDER.map((d) => (
          <li key={d} className="flex justify-between">
            <span className="font-bold">{day(d)}</span>
            <span>{s.days[d].open ? `${time(s.days[d].from, lang)} – ${time(s.days[d].to, lang)}` : t.dayOff}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function OfferCard({ s, lang }: { s: OfferSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  if (!offerLive(s)) return null;
  return (
    <section aria-label={s.title} className="mx-5 flex flex-col gap-2 rounded-[26px] border-[3px] border-dashed border-night bg-sun p-5 text-night">
      <h2 className="font-display text-3xl leading-tight">{s.title}</h2>
      {s.details && <p>{s.details}</p>}
      {s.code && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white px-4 py-2">
          <span>
            {t.code} <span className="ltr font-num text-lg font-bold">{s.code}</span>
          </span>
          <CopyButton value={s.code} lang={lang} />
        </div>
      )}
      {s.ends && (
        <p className="text-sm">
          {t.until_date} {new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "long" }).format(new Date(s.ends))}
        </p>
      )}
    </section>
  );
}

export function CardLinksBlock({ s, lang }: { s: CardLinksSettings; lang: Lang }) {
  return (
    <nav aria-label={BLOCK_T[lang].payByCard} className="flex flex-col gap-2 px-5">
      {s.links.map((l) => (
        <a
          key={l.url}
          href={l.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 items-center justify-center rounded-full border-2 border-current px-5 text-lg font-bold hover:bg-white hover:text-night"
        >
          {l.label}
        </a>
      ))}
    </nav>
  );
}

export function CatalogBlock({ s, lang }: { s: CatalogSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  const items = s.products.filter((p) => p.available);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="catalog-title" className={card}>
      <h2 id="catalog-title" className="font-display text-3xl">
        {t.catalog}
      </h2>
      <ul className="grid grid-cols-2 gap-3">
        {items.map((p) => (
          <li key={p.id} className="flex flex-col gap-1.5 overflow-hidden rounded-2xl bg-cloud">
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt={p.name} loading="lazy" className="aspect-square w-full object-cover" />
            )}
            <div className="flex flex-1 flex-col gap-1 p-3">
              <span className="font-bold leading-snug">{p.name}</span>
              {p.price != null && <span className="font-num font-bold text-blue">{formatEGP(p.price)} {lang === "en" ? "EGP" : "ج.م"}</span>}
              {p.desc && <span className="line-clamp-3 text-sm text-muted">{p.desc}</span>}
              {s.whatsapp && (
                <a
                  href={waLink(s.whatsapp, t.askText(p.name))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex min-h-11 items-center justify-center rounded-full bg-night px-3 text-sm font-bold text-white"
                >
                  {t.ask}
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function VcardLink({ slug, lang }: { slug: string; lang: Lang }) {
  return (
    <Link
      href={`/${slug}/vcard`}
      prefetch={false}
      className="mx-5 flex min-h-14 items-center justify-center rounded-full bg-white px-5 text-lg font-bold text-night hover:bg-sun"
    >
      {BLOCK_T[lang].saveContact}
    </Link>
  );
}
