import Link from "next/link";
import { IS_DEMO } from "@/lib/env";
import { METHODS, type MethodKind } from "@/lib/methods";

/** QRPAY mark: three QR finder squares; the fourth corner is the payer (sun dot). */
export function Mark({ size = 32, ink = "#0B1A8C", className }: { size?: number; ink?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect x="4" y="4" width="22" height="22" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x="11.5" y="11.5" width="7" height="7" rx="2" fill={ink} />
      <rect x="38" y="4" width="22" height="22" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x="45.5" y="11.5" width="7" height="7" rx="2" fill={ink} />
      <rect x="4" y="38" width="22" height="22" rx="6" fill="none" stroke={ink} strokeWidth="6" />
      <rect x="11.5" y="45.5" width="7" height="7" rx="2" fill={ink} />
      <circle cx="49" cy="49" r="10" fill="#FFD60A" />
    </svg>
  );
}

/** The signboard badge: QRPAY in Lalezar on a tilted cobalt plate. `tone="sun"` for cobalt backgrounds. */
export function Logo({ href = "/", tone = "blue" }: { href?: string; tone?: "blue" | "sun" }) {
  return (
    <Link
      href={href}
      aria-label="QRPAY الرئيسية"
      className={`sticker ltr inline-flex min-h-11 items-center rounded-[10px] px-3.5 font-display text-[28px] leading-none ${
        tone === "sun" ? "bg-sun text-night" : "bg-blue text-white"
      }`}
    >
      QRPAY
    </Link>
  );
}

export function MethodBadge({ kind, size = 36 }: { kind: MethodKind; size?: number }) {
  const m = METHODS[kind];
  return (
    <span
      aria-hidden="true"
      className="ltr inline-flex shrink-0 items-center justify-center rounded-[10px] font-num text-[13px] font-bold text-night"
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
      وضع العرض التجريبي: البيانات وهمية ومش بتتحفظ. حط <span className="ltr">DATABASE_URL</span> في{" "}
      <span className="ltr">.env.local</span> عشان تشتغل بجد.
    </div>
  );
}

export const btn = {
  primary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-blue px-6 text-base font-bold text-white transition hover:bg-blue-dark disabled:opacity-60",
  sun: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-sun px-6 text-base font-bold text-night transition hover:bg-white disabled:opacity-60",
  secondary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-night bg-white px-6 text-base font-bold text-night transition hover:bg-cloud",
  ghost: "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold text-blue hover:bg-white",
  danger: "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold text-danger hover:bg-red-50",
};

export const field = {
  label: "flex flex-col gap-1.5 text-sm font-bold text-night",
  input:
    "min-h-12 w-full rounded-2xl border-2 border-line bg-white px-3.5 text-base font-normal text-night placeholder:text-muted/70 focus:border-blue focus:outline-none",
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
