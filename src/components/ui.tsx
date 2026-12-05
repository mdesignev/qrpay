import Link from "next/link";
import type { ReactNode } from "react";

/** Line icons, 24px grid. One set for the whole app. */
export const icons = {
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2v2M18 18h2v2M14 20h2" />
    </>
  ),
  print: (
    <>
      <path d="M7 9V4h10v5" />
      <rect x="4" y="9" width="16" height="7" rx="2" />
      <path d="M7 14h10v6H7z" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M16 12.5h2M3 9h18" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  back: <path d="M9 6l6 6-6 6" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" />
    </>
  ),
  store: (
    <>
      <path d="M4 10v10h16V10" />
      <path d="M3 10l2-6h14l2 6c0 1.7-1.3 3-3 3s-3-1.3-3-3c0 1.7-1.3 3-3 3s-3-1.3-3-3c0 1.7-1.3 3-3 3s-3-1.3-3-3z" />
    </>
  ),
  cup: (
    <>
      <path d="M5 8h12v6a5 5 0 01-5 5h-2a5 5 0 01-5-5z" />
      <path d="M17 10h1.5a2.5 2.5 0 010 5H17M9 3v2M13 3v2" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8h14l-1 12H6z" />
      <path d="M9 8V6a3 3 0 016 0v2" />
    </>
  ),
  health: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  tool: <path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z" />,
  dots: (
    <>
      <circle cx="6" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="12" r="1.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </>
  ),
  home: <path d="M4 11l8-7 8 7v9H4z" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {icons[name]}
    </svg>
  );
}

const tileBase =
  "group flex min-h-24 w-full flex-col items-start justify-between gap-3 rounded-[22px] p-4 text-start transition active:scale-[0.98]";
const tileTone = {
  light: "bg-white text-night hover:ring-2 hover:ring-blue",
  dark: "bg-night text-white hover:bg-[#151e45]",
  blue: "bg-blue text-white hover:bg-blue-dark",
  mint: "bg-mint text-night hover:brightness-95",
};

type TileProps = {
  icon: IconName;
  title: string;
  sub?: string;
  tone?: keyof typeof tileTone;
  selected?: boolean;
};

function TileInner({ icon, title, sub, tone = "light" }: TileProps) {
  return (
    <>
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
          tone === "light" ? "bg-cloud text-blue" : "bg-white/15"
        }`}
      >
        <Icon name={icon} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-base font-bold leading-snug">{title}</span>
        {sub && <span className={`text-xs ${tone === "light" ? "text-muted" : "opacity-80"}`}>{sub}</span>}
      </span>
    </>
  );
}

/** Big tappable card that navigates. */
export function TileLink(p: TileProps & { href: string }) {
  return (
    <Link href={p.href} className={`${tileBase} ${tileTone[p.tone ?? "light"]}`}>
      <TileInner {...p} />
    </Link>
  );
}

/** Big tappable card that acts. */
export function TileButton(p: TileProps & { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={p.onClick}
      aria-pressed={p.selected}
      className={`${tileBase} ${tileTone[p.tone ?? "light"]} ${p.selected ? "ring-2 ring-blue" : ""}`}
    >
      <TileInner {...p} />
    </button>
  );
}

/** Thin progress bar for step-by-step flows. */
export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-label={`الخطوة ${step} من ${total}`}
      className="h-1.5 w-full overflow-hidden rounded-full bg-line-soft"
    >
      <div className="h-full rounded-full bg-blue transition-all duration-300" style={{ width: `${(step / total) * 100}%` }} />
    </div>
  );
}

/** Sticky bottom action area, thumb-friendly on phones. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-cloud via-cloud to-cloud/0 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-6">
      {children}
    </div>
  );
}
