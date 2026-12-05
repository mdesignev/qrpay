import Link from "next/link";
import { DemoBanner, Logo, btn } from "./brand";

export function SiteHeader() {
  return (
    <>
      <DemoBanner />
      <header className="sticky top-0 z-20 bg-cloud/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Logo />
          <nav aria-label="القائمة الرئيسية" className="flex items-center gap-1">
            <Link href="/pricing" className={btn.ghost}>
              الأسعار
            </Link>
            <Link href="/login" className={`${btn.ghost} bg-white`}>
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
    <footer className="mt-auto">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted">
        <span>© QRPAY · لا نستلم ولا نحتفظ بأي أموال</span>
        <nav aria-label="روابط قانونية" className="flex gap-4">
          <Link href="/legal/terms" className="hover:text-night">
            الشروط
          </Link>
          <Link href="/legal/privacy" className="hover:text-night">
            الخصوصية
          </Link>
        </nav>
      </div>
    </footer>
  );
}
