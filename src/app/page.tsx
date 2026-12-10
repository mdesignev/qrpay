import Link from "next/link";
import { connection } from "next/server";
import { MethodBadge, btn } from "@/components/brand";
import { HeroMotion } from "@/components/hero-motion";
import { QrImage } from "@/components/qr-card";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { inkOn } from "@/lib/color";
import { IS_DEMO, siteUrl } from "@/lib/env";
import { payUrl } from "@/lib/qr";

/** A pay page in miniature, decorative only: the real one lives at /demo. */
function MiniPay({ color, name, initial }: { color: string; name: string; initial: string }) {
  const ink = inkOn(color);
  return (
    <div aria-hidden="true" className="flex h-full flex-col gap-3 px-4 pt-7" style={{ background: color, color: ink }}>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sun font-display text-2xl text-night">
        {initial}
      </span>
      <span className="text-center font-display text-3xl leading-tight">{name}</span>
      <div className="flex flex-col gap-2 rounded-[22px] bg-sun p-3 text-night">
        <span className="flex items-center gap-2 text-sm font-bold">
          <MethodBadge kind="instapay" size={28} />
          InstaPay
        </span>
        <span className="ltr text-center font-num text-lg font-bold">hara@instapay</span>
        <span className="rounded-full bg-night py-2 text-center text-sm font-bold text-white">انسخ العنوان</span>
      </div>
      <span className="flex items-center gap-2 rounded-full bg-white p-2 text-sm font-bold text-night">
        <MethodBadge kind="vodafone_cash" size={28} />
        فودافون كاش
      </span>
    </div>
  );
}

const steps = [
  { title: "ضيف محافظك", sub: "رقم فودافون كاش أو عنوان InstaPay، وإحنا بنتعرّف على النوع." },
  { title: "اختار لونك ونزّل الكود", sub: "الصفحة بتاخد لون محلك، والكود ملف PDF جاهز للمطبعة." },
  { title: "الزبون يمسح ويحوّل", sub: "التحويل بيروح من محفظته لمحفظتك على طول." },
];

const colors = [
  { color: "#0E7A4F", name: "صيدلية النور", initial: "ص" },
  { color: "#0B1A8C", name: "ورد وبس", initial: "و" },
  { color: "#151515", name: "بيكري 9", initial: "ب" },
];

export default async function Home() {
  // Read at request time so SHOWCASE_SLUG can be set on the server without a rebuild.
  await connection();
  /** A real pay page to show visitors: /demo in demo mode, or SHOWCASE_SLUG once a showcase merchant exists. */
  const showcase = IS_DEMO ? "demo" : (process.env.SHOWCASE_SLUG ?? "");
  return (
    <>
      <SiteHeader tone="cobalt" />
      <main id="main" className="flex flex-1 flex-col">
        <section className="overflow-hidden bg-blue text-white">
          <HeroMotion className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 md:grid-cols-[1.15fr_1fr] md:pb-28 md:pt-14">
            <div className="flex flex-col gap-6">
              <h1 className="font-display text-[56px] leading-[1.05] sm:text-[84px]">
                <span data-hero="line" className="block">
                  صفحة دفع
                </span>
                <span data-hero="line" className="block">
                  بلون محلك
                </span>
              </h1>
              <p data-hero="line" className="max-w-md text-lg leading-relaxed">
                كود واحد على الكاشير، وراه كل محافظك: InstaPay وفودافون كاش وأورانج واتصالات. الزبون يمسح، يختار، وينسخ.
              </p>
              <div data-hero="cta" className="flex flex-wrap gap-3">
                <Link href="/login" className={`${btn.sun} min-h-14 px-8 text-lg`}>
                  ابدأ صفحتك
                </Link>
                {showcase && (
                <Link
                  href={`/${showcase}`}
                  className="inline-flex min-h-14 items-center justify-center rounded-full border-2 border-white px-8 text-lg font-bold hover:bg-white hover:text-night"
                >
                  شوف صفحة حقيقية
                </Link>
                )}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[320px]">
              <div
                data-hero="phone"
                className="h-[560px] rotate-[4deg] overflow-hidden rounded-[44px] border-[10px] border-night bg-night shadow-[0_30px_60px_-20px_rgba(11,26,140,0.6)]"
              >
                <MiniPay color="#C2185B" name="قهوة الحارة" initial="ح" />
              </div>
              <div
                data-hero="sticker"
                className="sticker absolute -bottom-8 -start-2 flex w-44 md:-start-10 flex-col items-center gap-2 rounded-[26px] bg-sun p-4 text-night"
              >
                <span className="font-display text-2xl">امسح وادفع</span>
                <div className="rounded-2xl bg-white p-2">
                  <QrImage text={payUrl(siteUrl(), showcase || "demo")} logo={{ src: null, initial: "ح" }} className="h-28 w-28 text-2xl" />
                </div>
              </div>
            </div>
          </HeroMotion>
        </section>

        <section aria-labelledby="how" className="mx-auto w-full max-w-6xl px-5 py-20">
          <h2 id="how" className="font-display text-5xl">
            3 خطوات وتبقى جاهز
          </h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 rounded-[28px] bg-white p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sun font-display text-2xl text-night">
                  {i + 1}
                </span>
                <span className="text-xl font-bold">{s.title}</span>
                <span className="leading-relaxed text-muted">{s.sub}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="yours" className="bg-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-[1fr_1.4fr]">
            <div className="flex flex-col gap-4">
              <h2 id="yours" className="font-display text-5xl leading-tight">
                كل محل بلونه
              </h2>
              <p className="max-w-sm text-lg leading-relaxed text-ink-2">
                اختار اللون بإيدك أو خده من اللوجو. النص بيتظبط لوحده عشان يفضل مقروء على أي لون.
              </p>
              <Link href="/pricing" className={`${btn.primary} self-start`}>
                شوف الأسعار
              </Link>
            </div>
            <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
              {colors.map((c, i) => (
                <div
                  key={c.name}
                  className={`h-[360px] w-[230px] shrink-0 snap-start overflow-hidden rounded-[30px] md:w-auto ${
                    i === 1 ? "md:-translate-y-6" : ""
                  }`}
                >
                  <MiniPay {...c} />
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
