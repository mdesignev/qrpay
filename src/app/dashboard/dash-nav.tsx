"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "الرئيسية", icon: <path d="M4 11l8-7 8 7v9H4z" /> },
  {
    href: "/dashboard/wallets",
    label: "المحافظ",
    icon: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M16 12.5h2M3 9h18" />
      </>
    ),
  },
  {
    href: "/dashboard/qr",
    label: "الـ QR",
    icon: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <path d="M14 14h2v2M18 18h2v2" />
      </>
    ),
  },
  {
    href: "/dashboard/settings",
    label: "الإعدادات",
    icon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
      </>
    ),
  },
];

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function DashNav() {
  const path = usePathname();
  const isOn = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
  return (
    <>
      {/* desktop: side rail */}
      <nav aria-label="لوحة التحكم" className="no-print hidden w-56 shrink-0 flex-col gap-1 md:flex">
        {ITEMS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={isOn(i.href) ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium ${
              isOn(i.href) ? "bg-white font-bold text-blue" : "text-ink-2 hover:bg-white"
            }`}
          >
            <Icon>{i.icon}</Icon>
            {i.label}
          </Link>
        ))}
      </nav>
      {/* phone: bottom bar */}
      <nav
        aria-label="لوحة التحكم"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line-soft bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {ITEMS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={isOn(i.href) ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${
              isOn(i.href) ? "font-bold text-blue" : "text-muted"
            }`}
          >
            <Icon>{i.icon}</Icon>
            {i.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
