import Link from "next/link";
import { IS_DEMO } from "@/lib/env";
import { METHODS, type MethodKind } from "@/lib/methods";

/** QRPAY mark: three QR finder squares; the fourth corner is the payer (mint dot). */
export function Mark({ size = 32, ink = "#0B1230", className }: { size?: number; ink?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect x="4" y="4" width="22" height="22" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x="11.5" y="11.5" width="7" height="7" rx="2" fill={ink} />
      <rect x="38" y="4" width="22" height="22" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x="45.5" y="11.5" width="7" height="7" rx="2" fill={ink} />
      <rect x="4" y="38" width="22" height="22" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x="11.5" y="45.5" width="7" height="7" rx="2" fill={ink} />
      <circle cx="49" cy="49" r="10" fill="#2DE1A6" />
    </svg>
  );
}

export function Logo({ ink = "#0B1230", href = "/" }: { ink?: string; href?: string }) {
  return (
    <Link href={href} className="ltr inline-flex items-center gap-2" aria-label="QRPAY الرئيسية">
      <Mark size={28} ink={ink} />
      <span className="font-display text-xl font-bold tracking-tight" style={{ color: ink }}>
        QRPAY
      </span>
    </Link>
  );
}

export function MethodBadge({ kind, size = 36 }: { kind: MethodKind; size?: number }) {
  const m = METHODS[kind];
  return (
    <span
      aria-hidden="true"
      className="ltr inline-flex shrink-0 items-center justify-center rounded-[10px] font-display text-[13px] font-bold text-night"
      style={{ width: size, height: size, background: m.tint }}
    >
      {m.short}
    </span>
  );
}

export function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <div role="note" className="no-print bg-warn-bg border-b border-warn-line px-4 py-2 text-center text-sm text-warn-ink">
      وضع العرض التجريبي: البيانات وهمية ومش بتتحفظ. اربط Supabase من ملف <span className="ltr">.env.local</span> عشان
      تشتغل بجد.
    </div>
  );
}

export const btn = {
  primary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] bg-blue px-5 text-base font-bold text-white transition hover:bg-blue-dark disabled:opacity-60",
  secondary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] border border-line bg-white px-5 text-base font-bold text-night transition hover:border-blue",
  ghost: "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-blue hover:bg-cloud",
  danger: "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-danger hover:bg-red-50",
};

export const field = {
  label: "flex flex-col gap-1.5 text-sm font-bold text-night",
  input:
    "min-h-12 w-full rounded-xl border border-line bg-white px-3.5 text-base font-normal text-night placeholder:text-muted/70 focus:border-blue focus:outline-none",
  hint: "text-xs font-normal text-muted",
};

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-danger">
      {message}
    </p>
  );
}
