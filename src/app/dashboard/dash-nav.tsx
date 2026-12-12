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
    href: "/dashboard/look",
    label: "الشكل",
    icon: (
      <>
        <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.6-9-7.6z" />
        <circle cx="7.5" cy="11" r="1" />
        <circle cx="10.5" cy="7" r="1" />
        <circle cx="15" cy="7.5" r="1" />
      </>
    ),
  },
  {
    href: "/dashboard/addons",
    label: "الإضافات",
    icon: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="2" />
        <rect x="13" y="4" width="7" height="7" rx="2" />
        <rect x="4" y="13" width="7" height="7" rx="2" />
        <path d="M16.5 13v7M13 16.5h7" />
      </>
    ),
  },
  {
    href: "/dashboard/billing",
    label: "الاشتراك",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h4" />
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
      <nav aria-label="لوحة التحكم" className="no-print hidden w-52 shrink-0 flex-col gap-1.5 md:flex">
        {ITEMS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={isOn(i.href) ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-full px-4 ${
              isOn(i.href) ? "bg-blue font-bold text-white" : "text-night hover:bg-white"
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
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 border-t border-line-soft bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {ITEMS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={isOn(i.href) ? "page" : undefined}
            className={`group flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${
              isOn(i.href) ? "font-bold text-night" : "text-muted"
            }`}
          >
            <span
              className={`flex h-8 w-10 items-center justify-center rounded-full ${isOn(i.href) ? "bg-sun" : ""}`}
            >
              <Icon>{i.icon}</Icon>
            </span>
            {i.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
