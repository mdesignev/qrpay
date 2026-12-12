"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { savePageTheme } from "@/app/actions";
import { PayPicker } from "@/app/[slug]/pay-picker";
import { ColorRow } from "@/components/color-row";
import { Icon } from "@/components/ui";
import { inkOn } from "@/lib/color";
import { LINK_KINDS } from "@/lib/methods";
import {
  LOGO_CLASS,
  normalizePageTheme,
  pageBackground,
  type BackgroundKind,
  type ButtonShape,
  type LogoShape,
  type PageTheme,
} from "@/lib/page-theme";
import type { PaymentMethod } from "@/lib/types";
import { LinkField } from "../wallets/wallets-client";

const LOOKS: { name: string; color: string; theme: Partial<PageTheme> }[] = [
  { name: "QRPAY", color: "#0B1A8C", theme: { background: "solid", accent: "#FFD60A", button: "#0B1A8C", shape: "pill" } },
  { name: "ليل", color: "#151515", theme: { background: "gradient", bg2: "#3A3A3A", accent: "#FFFFFF", button: "#151515", shape: "rounded" } },
  { name: "قهوة", color: "#3B2A1A", theme: { background: "dots", accent: "#F5E9CF", button: "#B49155", shape: "rounded" } },
  { name: "نعناع", color: "#0E7A4F", theme: { background: "gradient", bg2: "#2DE1A6", accent: "#FFFFFF", button: "#0E7A4F", shape: "pill" } },
  { name: "ورد", color: "#C2185B", theme: { background: "gradient", bg2: "#FF8A65", accent: "#FFF1F5", button: "#C2185B", shape: "pill" } },
  { name: "فودافون", color: "#E60000", theme: { background: "solid", accent: "#FFFFFF", button: "#E60000", shape: "square" } },
];

type Props = {
  merchant: { slug: string; business_name: string; account_holder_name: string; city: string | null; logo_url: string | null; verified: boolean };
  initialColor: string;
  initialCta: string;
  initialTheme: PageTheme;
  methods: PaymentMethod[];
};

export function LookEditor(p: Props) {
  const [color, setColor] = useState(p.initialColor);
  const [cta, setCta] = useState(p.initialCta);
  const [theme, setThemeRaw] = useState(p.initialTheme);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const first = useRef(true);
  const set = (patch: Partial<PageTheme>) => setThemeRaw((t) => normalizePageTheme({ ...t, ...patch }));

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(async () => {
      const r = await savePageTheme({ ...theme, brand_color: color, cta_text: cta });
      setError(r?.error);
      if (!r?.error) {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [theme, color, cta]);

  const ink = inkOn(color);
  const active = p.methods.filter((m) => m.is_active);
  const sample =
    active.length > 0
      ? active.map(({ id, kind, handle, link }) => ({ id, kind, handle, link }))
      : [{ id: "sample", kind: "vodafone_cash" as const, handle: "01000000000", link: null }];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-5xl">شكل صفحة الدفع</h1>
        <span role="status" className={`text-sm transition ${error ? "text-danger" : "text-[#0a7a55]"} ${saved || error ? "opacity-100" : "opacity-0"}`}>
          {error ?? "اتحفظ ✓"}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        {/* Live preview: the same wallet picker the payer sees, without analytics or leaving the page. */}
        <section aria-label="معاينة صفحة الدفع" className="flex justify-center rounded-[26px] bg-white p-4 lg:sticky lg:top-4 lg:self-start">
          <div
            className="flex w-full max-w-[360px] flex-col gap-4 overflow-hidden rounded-[30px] pb-6 pt-8 shadow-[0_0_0_8px_#0B1A8C14]"
            style={{ background: pageBackground(color, theme), color: ink }}
          >
            <header className="flex flex-col items-center gap-2 px-5 text-center">
              {p.merchant.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.merchant.logo_url} alt="" className={`h-16 w-16 bg-white object-contain p-2 ${LOGO_CLASS[theme.logoShape]}`} />
              ) : (
                <span aria-hidden="true" className={`flex h-16 w-16 items-center justify-center bg-sun font-display text-3xl text-night ${LOGO_CLASS[theme.logoShape]}`}>
                  {p.merchant.business_name.slice(0, 1)}
                </span>
              )}
              <span className="font-display text-[34px] leading-[1.1]">{p.merchant.business_name}</span>
              <span className="flex flex-wrap items-center justify-center gap-2 text-xs">
                {p.merchant.verified ? (
                  <span className="rounded-full bg-white px-3 py-1 font-bold text-night">✓ تاجر موثّق</span>
                ) : (
                  <span className="rounded-full border border-current px-3 py-1">لسه مش موثّق</span>
                )}
                {p.merchant.city && theme.showCity && <span>{p.merchant.city}</span>}
              </span>
            </header>
            <PayPicker
              key={sample.map((m) => m.id).join()}
              slug={p.merchant.slug}
              methods={sample}
              holder={p.merchant.account_holder_name}
              cta={cta}
              ink={ink}
              theme={theme}
              preview
            />
          </div>
        </section>

        <div className="flex flex-col gap-3">
          <Panel title="أشكال جاهزة">
            <div className="grid grid-cols-3 gap-2">
              {LOOKS.map((l) => (
                <button
                  key={l.name}
                  type="button"
                  onClick={() => {
                    setColor(l.color);
                    set(l.theme);
                  }}
                  className="flex min-h-14 items-center gap-2 rounded-xl bg-cloud px-2 text-xs font-bold hover:ring-2 hover:ring-blue"
                >
                  <span
                    aria-hidden="true"
                    className="h-8 w-8 shrink-0 rounded-full"
                    style={{ background: pageBackground(l.color, normalizePageTheme(l.theme)), boxShadow: `inset 0 0 0 4px ${l.theme.accent}` }}
                  />
                  {l.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="الخلفية">
            <ColorRow label="لون الخلفية" value={color} onChange={setColor} />
            <Choice<BackgroundKind>
              label="نوع الخلفية"
              value={theme.background}
              options={[
                ["solid", "لون واحد"],
                ["gradient", "تدرج"],
                ["dots", "نقط"],
              ]}
              onPick={(v) => set({ background: v })}
            />
            {theme.background === "gradient" && <ColorRow label="لون التدرج التاني" value={theme.bg2} onChange={(v) => set({ bg2: v })} />}
            <p className="text-xs text-muted">لون الخلفية هو نفسه لون كارت الـ QR المطبوع.</p>
          </Panel>

          <Panel title="الكارت والزراير">
            <ColorRow label="لون كارت المحفظة المفتوحة" value={theme.accent} onChange={(v) => set({ accent: v })} />
            <ColorRow label="لون الزرار الأساسي" value={theme.button} onChange={(v) => set({ button: v })} />
            <Choice<ButtonShape>
              label="شكل الزراير"
              value={theme.shape}
              options={[
                ["pill", "كبسولة"],
                ["rounded", "حواف ناعمة"],
                ["square", "مربعة"],
              ]}
              onPick={(v) => set({ shape: v })}
            />
          </Panel>

          <Panel title="الشعار والكلام">
            <Choice<LogoShape>
              label="شكل الشعار"
              value={theme.logoShape}
              options={[
                ["circle", "دايرة"],
                ["rounded", "مربع ناعم"],
                ["square", "مربع"],
              ]}
              onPick={(v) => set({ logoShape: v })}
            />
            <div className="flex items-center gap-2">
              <label htmlFor="look-cta" className="shrink-0 text-sm text-muted">
                العنوان فوق المحافظ
              </label>
              <input
                id="look-cta"
                value={cta}
                maxLength={40}
                onChange={(e) => setCta(e.target.value)}
                className="min-h-11 w-full rounded-xl bg-cloud px-3 font-bold focus:outline-none focus:ring-2 focus:ring-blue"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm">إظهار المدينة</span>
              <button
                type="button"
                role="switch"
                aria-checked={theme.showCity}
                aria-label="إظهار المدينة"
                onClick={() => set({ showCity: !theme.showCity })}
                className={`relative h-8 w-14 shrink-0 rounded-full transition ${theme.showCity ? "bg-blue" : "bg-line"}`}
              >
                <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${theme.showCity ? "start-7" : "start-1"}`} />
              </button>
            </div>
            <Link href="/dashboard/settings" className="text-sm font-bold text-blue">
              تغيير الشعار أو اسم المحل أو رابط الصفحة ←
            </Link>
          </Panel>

          <Panel title="الروابط">
            <p className="text-xs text-muted">
              لو حطيت اللينك الرسمي للمحفظة، العميل هيلاقي زرار يفتح التطبيق على طول. لينك فودافون كاش تلاقيه في تطبيق فودافون كاش للتجار (كود الـ QR بتاعك).
            </p>
            {p.methods.filter((m) => LINK_KINDS.includes(m.kind)).length === 0 ? (
              <p className="text-sm">ضيف محفظة InstaPay أو فودافون كاش الأول.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {p.methods
                  .filter((m) => LINK_KINDS.includes(m.kind))
                  .map((m) => (
                    <li key={m.id} className="rounded-xl bg-cloud p-3">
                      <LinkField method={m} />
                    </li>
                  ))}
              </ul>
            )}
            <div className="flex flex-col gap-1 text-sm font-bold text-blue">
              <Link href="/dashboard/wallets">إضافة أو ترتيب المحافظ ←</Link>
              <Link href="/dashboard/addons">روابط السوشيال والدفع بالكارت (إضافات) ←</Link>
            </div>
          </Panel>

          <Link href={`/${p.merchant.slug}`} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-blue px-6 font-bold text-white">
            <Icon name="eye" />
            شوف صفحتك الحقيقية
          </Link>
        </div>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl bg-white p-4">
      <h2 className="text-sm font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-2">
      {options.map(([v, name]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onPick(v)}
          className={`min-h-11 rounded-xl text-xs font-bold ${value === v ? "bg-night text-white" : "bg-cloud"}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

