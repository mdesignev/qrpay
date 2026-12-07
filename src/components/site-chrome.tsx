import Link from "next/link";
import { DemoBanner, Logo } from "./brand";

/** `tone="cobalt"` sits the header on the landing hero's cobalt band. */
export function SiteHeader({ tone = "cloud" }: { tone?: "cloud" | "cobalt" }) {
  const onBlue = tone === "cobalt";
  const link = `inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold ${
    onBlue ? "text-white hover:bg-white/15" : "text-night hover:bg-white"
  }`;
  return (
    <>
      <DemoBanner />
      <header className={onBlue ? "bg-blue" : "sticky top-0 z-20 bg-cloud/90 backdrop-blur"}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Logo tone={onBlue ? "sun" : "blue"} />
          <nav aria-label="القائمة الرئيسية" className="flex items-center gap-1">
            <Link href="/pricing" className={link}>
              الأسعار
            </Link>
            <Link
              href="/login"
              className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold ${
                onBlue ? "bg-white text-night hover:bg-sun" : "bg-night text-white hover:bg-blue"
              }`}
            >
              دخول
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-night text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm">
        <span>QRPAY بتعرض أرقام محافظك بس. الفلوس عمرها ما بتعدّي علينا.</span>
        <nav aria-label="روابط قانونية" className="flex gap-2">
          <Link href="/legal/terms" className="inline-flex min-h-11 items-center px-2 hover:text-sun">
            الشروط
          </Link>
          <Link href="/legal/privacy" className="inline-flex min-h-11 items-center px-2 hover:text-sun">
            الخصوصية
          </Link>
        </nav>
      </div>
    </footer>
  );
}
