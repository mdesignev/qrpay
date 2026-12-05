import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { DemoBanner, Logo, btn } from "@/components/brand";
import { getSession } from "@/lib/data";
import { PLANS } from "@/lib/plans";
import { DashNav } from "./dash-nav";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard");
  if (!session.merchant) redirect("/onboarding");
  const m = session.merchant;

  return (
    <>
      <DemoBanner />
      <header className="no-print border-b border-line-soft bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-2">
            <span className="hidden text-sm font-bold sm:inline">{m.business_name}</span>
            <span className="rounded-full bg-[#E3E8FF] px-2.5 py-0.5 text-xs font-bold text-blue">باقة {PLANS[m.plan].name}</span>
            <form action={signOut}>
              <button className={btn.ghost}>خروج</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-4 pb-28 pt-6 md:pb-12">
        <DashNav />
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </>
  );
}
