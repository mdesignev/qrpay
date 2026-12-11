import type { Metadata } from "next";
import Link from "next/link";
import { btn } from "@/components/brand";
import { getPlans, requireMerchant } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { LogoForm, ProfileForm } from "./settings-client";

export const metadata: Metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const session = await requireMerchant();
  const m = session.merchant!;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-5xl">الإعدادات</h1>
      <ProfileForm merchant={m} base={siteUrl()} />
      <LogoForm logoUrl={m.logo_url} name={m.business_name} />
      <section aria-labelledby="plan" className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-white p-5">
        <div>
          <h2 id="plan" className="font-bold">
            الباقة: <span className="ltr">{(await getPlans())[m.plan].name}</span>
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {m.verified ? "حسابك موثّق ✓" : "التوثيق بيتم بعد مراجعة بيانات البيزنس من فريقنا."}
          </p>
        </div>
        <Link href="/dashboard/billing" className={btn.secondary}>
          الاشتراك
        </Link>
      </section>
      <p className="text-sm text-muted">
        مسجّل بـ <span className="ltr">{session.email ?? session.phone}</span>
      </p>
    </div>
  );
}
