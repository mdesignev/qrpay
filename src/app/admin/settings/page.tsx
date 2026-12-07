import type { Metadata } from "next";
import { getBillingDest } from "@/lib/data";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "حساب الاستلام" };

export default async function AdminSettingsPage() {
  const dest = await getBillingDest();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-5xl">حساب الاستلام</h1>
        <p className="text-ink-2">التجار بيحوّلوا قيمة الاشتراك على الحساب ده. بيظهر لهم في صفحة الاشتراك بزرار نسخ.</p>
      </div>
      <SettingsForm dest={dest} />
    </div>
  );
}
