import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { DemoBanner, Logo, btn } from "@/components/brand";
import { billingOf } from "@/lib/billing";
import { getPaymentRequests, getPlans, getSession } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { BillingBanner } from "./billing-banner";
import { DashNav } from "./dash-nav";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard");
  if (!session.merchant) redirect("/onboarding");
  const m = session.merchant;
  const billing = billingOf(m);
  const pending = (await getPaymentRequests(m.id)).some((r) => r.status === "pending" && r.kind === "subscription");

  return (
    <>
      <DemoBanner />
      <header className="no-print bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-2">
            <span className="ltr hidden rounded-full bg-cloud px-4 py-2 text-sm font-medium sm:inline">
              {siteUrl().replace(/^https?:\/\//, "")}/{m.slug}
            </span>
            <span className="rounded-full bg-night px-3.5 py-1.5 text-xs font-bold text-sun">{(await getPlans())[m.plan].name}</span>
            <form action={signOut}>
              <button className={btn.ghost}>خروج</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-5 pb-28 pt-8 md:pb-12">
        <DashNav />
        <main id="main" className="min-w-0 flex-1">
          <BillingBanner billing={billing} pending={pending} />
          {children}
        </main>
      </div>
    </>
  );
}
