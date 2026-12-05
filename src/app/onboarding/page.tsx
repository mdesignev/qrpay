import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DemoBanner } from "@/components/brand";
import { getSession } from "@/lib/data";
import { IS_DEMO, siteUrl } from "@/lib/env";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "جهّز صفحتك" };

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/onboarding");
  if (session.merchant && !IS_DEMO) redirect("/dashboard");
  return (
    <>
      <DemoBanner />
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-5">
        <OnboardingForm base={siteUrl()} />
      </main>
    </>
  );
}
