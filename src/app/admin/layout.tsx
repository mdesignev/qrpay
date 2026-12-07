import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Logo } from "@/components/brand";
import { adminRequests, getSession, isStaff } from "@/lib/data";
import { AdminNav } from "./admin-nav";

export const metadata: Metadata = { title: { default: "الإدارة", template: "%s · إدارة QRPAY" }, robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  // Non-staff get the same 404 as a page that doesn't exist: /admin isn't advertised.
  if (!(await isStaff())) notFound();
  const pending = (await adminRequests("pending")).length;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-night text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <Logo href="/admin" tone="sun" />
            <span className="font-display text-2xl">الإدارة</span>
          </div>
          <AdminNav pending={pending} />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        {children}
      </main>
    </div>
  );
}
