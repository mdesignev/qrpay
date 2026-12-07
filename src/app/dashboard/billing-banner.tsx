"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RENEW_SOON_DAYS, formatDate, type Billing } from "@/lib/billing";

/** One line at the top of every dashboard page while the subscription needs attention. */
export function BillingBanner({ billing, pending }: { billing: Billing; pending: boolean }) {
  const path = usePathname();
  const { state } = billing;
  // The billing page already says all of this in its status card.
  if (path.startsWith("/dashboard/billing")) return null;
  if (state === "active" && billing.daysLeft > RENEW_SOON_DAYS) return null;
  if (pending) {
    return (
      <Note tone="info" href={null}>
        استلمنا طلب الدفع وبنراجعه. هنفعّل صفحتك أول ما نتأكد من التحويل.
      </Note>
    );
  }
  if (state === "unpaid")
    return (
      <Note tone="lock" href="/dashboard/billing" cta="اشترك">
        صفحتك لسه مش منشورة. اشترك عشان الزباين يقدروا يدفعوا من الكود.
      </Note>
    );
  if (state === "expired")
    return (
      <Note tone="lock" href="/dashboard/billing" cta="جدّد">
        اشتراكك خلص وصفحتك اتقفلت. الكود المطبوع بيقول للزبون إن الصفحة متوقفة.
      </Note>
    );
  if (state === "grace")
    return (
      <Note tone="urgent" href="/dashboard/billing" cta="جدّد دلوقتي">
        اشتراكك خلص. صفحتك هتتقفل بعد {billing.hoursLeft} ساعة لو مجدّدتش.
      </Note>
    );
  return (
    <Note tone="info" href="/dashboard/billing" cta="جدّد">
      اشتراكك بيخلص {formatDate(billing.paidUntil!)}، بعد {billing.daysLeft} {billing.daysLeft === 1 ? "يوم" : "أيام"}.
    </Note>
  );
}

function Note({
  tone,
  href,
  cta,
  children,
}: {
  tone: "info" | "urgent" | "lock";
  href: string | null;
  cta?: string;
  children: React.ReactNode;
}) {
  const look = tone === "lock" ? "bg-night text-white" : tone === "urgent" ? "bg-sun text-night" : "bg-white text-night";
  const button = tone === "lock" ? "bg-sun text-night hover:bg-white" : "bg-night text-white hover:bg-blue";
  return (
    <div role="status" className={`no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[24px] px-5 py-3 ${look}`}>
      <p className="font-bold leading-relaxed">{children}</p>
      {href && cta && (
        <Link href={href} className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold ${button}`}>
          {cta}
        </Link>
      )}
    </div>
  );
}
