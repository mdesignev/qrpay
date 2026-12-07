import type { Metadata } from "next";
import { getPlans } from "@/lib/data";
import { PLAN_ORDER } from "@/lib/plans";
import { PlanForm } from "./plan-form";

export const metadata: Metadata = { title: "الخطط والأسعار" };

export default async function AdminPlansPage() {
  const plans = await getPlans();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-5xl">الخطط والأسعار</h1>
        <p className="text-ink-2">
          أي تعديل هنا بيظهر في صفحة الأسعار وصفحة الاشتراك على طول. السعر الجديد بيتطبق على الطلبات الجاية بس، والطلبات اللي اتبعتت قبل كده بتفضل بسعرها.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {PLAN_ORDER.map((id) => (
          <PlanForm key={id} plan={plans[id]} />
        ))}
      </div>
    </div>
  );
}
