import type { Metadata } from "next";
import { getAddonPrice, getBillingDest } from "@/lib/data";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "حساب الاستلام" };

export default async function AdminSettingsPage() {
  const [dest, addonPrice] = await Promise.all([getBillingDest(), getAddonPrice()]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-5xl">التحصيل</h1>
        <p className="text-ink-2">التجار بيحوّلوا قيمة الاشتراك على الحساب ده. بيظهر لهم في صفحة الاشتراك بزرار نسخ.</p>
      </div>
      <SettingsForm dest={dest} addonPrice={addonPrice} />
    </div>
  );
}
