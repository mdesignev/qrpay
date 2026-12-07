"use client";

import { useState } from "react";
import Link from "next/link";
import { PLAN_ORDER, formatEGP, type PlanId, type Plans } from "@/lib/plans";

const look: Record<PlanId, { card: string; cta: string; check: string }> = {
  plus: {
    card: "bg-white text-night",
    cta: "bg-night text-white hover:bg-blue",
    check: "text-blue",
  },
  pro: {
    card: "bg-sun text-night md:-translate-y-4",
    cta: "bg-night text-white hover:bg-blue",
    check: "text-night",
  },
  ultimate: {
    card: "bg-night text-white",
    cta: "bg-sun text-night hover:bg-white",
    check: "text-sun",
  },
};

export function PlansGrid({ plans: PLANS }: { plans: Plans }) {
  const [annual, setAnnual] = useState(false);
  return (
    <div className="flex flex-col gap-10">
      <div role="group" aria-label="مدة الاشتراك" className="flex w-fit gap-1 rounded-full bg-white/15 p-1">
        {[
          { on: false, label: "شهري" },
          { on: true, label: "سنوي: شهرين هدية" },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={annual === o.on}
            onClick={() => setAnnual(o.on)}
            className={`min-h-11 rounded-full px-5 text-sm font-bold transition ${
              annual === o.on ? "bg-white text-night" : "text-white hover:bg-white/10"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id];
          const l = look[id];
          const price = annual ? p.annual : p.monthly;
          return (
            <section key={id} aria-labelledby={`plan-${id}`} className={`relative flex flex-col gap-5 rounded-[30px] p-7 ${l.card}`}>
              {id === "pro" && (
                <span className="sticker absolute -top-4 start-6 rounded-lg bg-blue px-3 py-1 font-display text-lg text-white">
                  المرشّحة
                </span>
              )}
              <div className="flex flex-col gap-1">
                <h2 id={`plan-${id}`} className="font-display text-4xl">
                  {p.name}
                </h2>
                <p className="text-sm opacity-80">{p.tagline}</p>
              </div>
              <p className="flex items-baseline gap-2">
                <span className="font-display text-6xl leading-none">{formatEGP(price)}</span>
                <span className="text-sm font-bold">ج.م / {annual ? "سنة" : "شهر"}</span>
              </p>
              <ul className="flex flex-col gap-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 leading-relaxed">
                    <span aria-hidden="true" className={`font-bold ${l.check}`}>
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={`/login?next=${encodeURIComponent(`/dashboard/billing?plan=${id}`)}`}
                className={`mt-auto inline-flex min-h-14 items-center justify-center rounded-full px-6 text-lg font-bold transition ${l.cta}`}
              >
                اشترك في {p.name}
              </Link>
            </section>
          );
        })}
      </div>
    </div>
  );
}
