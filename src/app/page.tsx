import Link from "next/link";
import { Mark, MethodBadge, btn } from "@/components/brand";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Icon, type IconName } from "@/components/ui";
import { METHOD_KINDS } from "@/lib/methods";

const steps: { icon: IconName; title: string; sub: string }[] = [
  { icon: "wallet", title: "ضيف محافظك", sub: "في دقيقتين" },
  { icon: "print", title: "اطبع الـ QR", sub: "بهوية البيزنس" },
  { icon: "check", title: "استلم فلوسك", sub: "مباشرةً لحسابك" },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 px-4 pb-12 pt-10 text-center sm:pt-16">
          <div className="flex gap-2" aria-label="InstaPay وفودافون كاش وأورانج كاش واتصالات كاش">
            {METHOD_KINDS.map((k) => (
              <span key={k}>
                <MethodBadge kind={k} size={40} />
              </span>
            ))}
          </div>

          <h1 className="max-w-2xl text-4xl font-bold leading-[1.2] sm:text-6xl">
            كل محافظك في <span className="text-blue">كود واحد</span>
          </h1>
          <p className="max-w-md text-lg text-ink-2">عملاءك يمسحوا ويدفعوا بأي محفظة. من غير كاش ولا فكّة.</p>

          <div className="flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link href="/login" className={`${btn.primary} min-h-14 px-8 text-lg`}>
              ابدأ مجاناً
            </Link>
            <Link href="/demo" className={`${btn.secondary} min-h-14 px-8 text-lg`}>
              جرّب كعميل
            </Link>
          </div>

          <div className="relative mt-4 w-full max-w-xs rounded-[32px] bg-night p-5 text-white shadow-xl" aria-hidden="true">
            <p className="text-xl font-bold">ادفع بمحفظتك</p>
            <div className="mt-4 flex justify-center rounded-3xl bg-white p-6">
              <Mark size={140} />
            </div>
          </div>
        </section>

        <section aria-label="إزاي بيشتغل" className="px-4 pb-16">
          <ol className="mx-auto grid max-w-3xl grid-cols-3 gap-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col items-center gap-2 rounded-[22px] bg-white p-4 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cloud text-blue">
                  <Icon name={s.icon} />
                </span>
                <span className="text-xs text-muted">{i + 1}</span>
                <span className="font-bold leading-snug">{s.title}</span>
                <span className="text-xs text-muted">{s.sub}</span>
              </li>
            ))}
          </ol>
          <p className="mx-auto mt-6 max-w-md text-center text-sm text-muted">
            الفلوس مبتعديش علينا. التحويل بيروح من العميل لحسابك على طول.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
