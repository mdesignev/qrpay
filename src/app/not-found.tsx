import Link from "next/link";
import { Mark, btn } from "@/components/brand";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Mark size={56} />
      <h1 className="font-display text-4xl">الصفحة دي مش موجودة</h1>
      <p className="max-w-sm text-ink-2">
        لو عملت scan لكود في محل، ممكن يكون الكود اتغيّر. اسأل التاجر، وماتحوّلش لأي رقم مش متأكد منه.
      </p>
      <Link href="/" className={btn.secondary}>
        الرئيسية
      </Link>
    </main>
  );
}
