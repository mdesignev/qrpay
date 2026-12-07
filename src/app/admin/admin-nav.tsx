"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "طلبات الدفع" },
  { href: "/admin/merchants", label: "التجار" },
  { href: "/admin/plans", label: "الخطط والأسعار" },
  { href: "/admin/settings", label: "حساب الاستلام" },
] as const;

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  const on = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <nav aria-label="أقسام الإدارة" className="flex flex-wrap gap-1">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={on(i.href) ? "page" : undefined}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold ${
            on(i.href) ? "bg-sun text-night" : "text-white hover:bg-white/10"
          }`}
        >
          {i.label}
          {i.href === "/admin" && pending > 0 && (
            <span className="rounded-full bg-blue px-2 py-0.5 text-xs text-white">{pending}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
