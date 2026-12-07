"use client";

import { useActionState, useState, useTransition } from "react";
import { saveAddon, uploadAddonImage } from "@/app/addon-actions";
import type { FormState } from "@/app/actions";
import { FormError, btn, field } from "@/components/brand";
import { Icon } from "@/components/ui";
import {
  DAY_NAMES,
  DEFAULT_HOURS,
  WEEK_ORDER,
  type CardLinksSettings,
  type CatalogSettings,
  type HoursSettings,
  type MenuSettings,
} from "@/lib/addon-schemas";
import type { AddonKey } from "@/lib/addons";
import type { Field } from "./flat-fields";

const rid = () => Math.random().toString(36).slice(2, 10);

function Shell({
  addon,
  data,
  children,
  wide,
}: {
  addon: AddonKey;
  /** When set, sent as JSON instead of the form's own fields. */
  data?: unknown;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAddon, undefined);
  return (
    <form action={action} className={`flex flex-col gap-4 rounded-[28px] bg-white p-5 sm:p-6 ${wide ? "" : "max-w-xl"}`}>
      <input type="hidden" name="addon" value={addon} />
      {data !== undefined && <input type="hidden" name="data" value={JSON.stringify(data)} />}
      {children}
      <FormError message={state?.error} />
      {state?.ok && (
        <p role="status" className="font-bold text-[#0E7A4F]">
          اتحفظ، وظهر على صفحتك.
        </p>
      )}
      <button className={`${btn.primary} self-start`} disabled={pending}>
        {pending ? "بنحفظ…" : "احفظ"}
      </button>
    </form>
  );
}

// ───────────── plain fields ─────────────

export function FlatEditor({ addon, fields, value }: { addon: AddonKey; fields: Field[]; value: Record<string, unknown> }) {
  return (
    <Shell addon={addon}>
      {fields.map((f) => {
        const v = value[f.name];
        const dv = Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v);
        if (f.type === "checkbox")
          return (
            <label key={f.name} className="flex min-h-11 items-center gap-3 font-bold">
              <input type="checkbox" name={f.name} defaultChecked={v === true} className="h-5 w-5 accent-blue" />
              {f.label}
            </label>
          );
        const cls = `${field.input} ${f.ltr ? "ltr text-end" : ""}`;
        return (
          <label key={f.name} className={field.label}>
            {f.label}
            {f.type === "select" ? (
              <select name={f.name} defaultValue={dv || f.options?.[0]?.value} className={cls}>
                {f.options!.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea name={f.name} defaultValue={dv} placeholder={f.placeholder} rows={3} className={`${cls} py-3`} />
            ) : (
              <input
                name={f.name}
                type={f.type === "tel" ? "text" : (f.type ?? "text")}
                inputMode={f.type === "tel" ? "tel" : undefined}
                defaultValue={dv}
                placeholder={f.placeholder}
                className={cls}
              />
            )}
            {f.hint && <span className={field.hint}>{f.hint}</span>}
          </label>
        );
      })}
    </Shell>
  );
}

// ───────────── hours ─────────────

export function HoursEditor({ value }: { value: Partial<HoursSettings> }) {
  const [days, setDays] = useState(value.days?.length === 7 ? value.days : DEFAULT_HOURS.days);
  const set = (i: number, patch: Partial<(typeof days)[number]>) => setDays((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <Shell addon="hours" data={{ days }}>
      <ul className="flex flex-col gap-2">
        {WEEK_ORDER.map((i) => (
          <li key={i} className="flex flex-wrap items-center gap-3 rounded-2xl bg-cloud px-4 py-2">
            <label className="flex min-h-11 w-28 items-center gap-2 font-bold">
              <input type="checkbox" checked={days[i].open} onChange={(e) => set(i, { open: e.target.checked })} className="h-5 w-5 accent-blue" />
              {DAY_NAMES[i]}
            </label>
            {days[i].open ? (
              <span className="flex items-center gap-2">
                <input
                  type="time"
                  aria-label={`${DAY_NAMES[i]}: بيفتح`}
                  value={days[i].from}
                  onChange={(e) => set(i, { from: e.target.value })}
                  className="ltr min-h-11 rounded-xl border-2 border-line bg-white px-2"
                />
                <span>لحد</span>
                <input
                  type="time"
                  aria-label={`${DAY_NAMES[i]}: بيقفل`}
                  value={days[i].to}
                  onChange={(e) => set(i, { to: e.target.value })}
                  className="ltr min-h-11 rounded-xl border-2 border-line bg-white px-2"
                />
              </span>
            ) : (
              <span className="text-muted">إجازة</span>
            )}
          </li>
        ))}
      </ul>
      <p className={field.hint}>لو بتقفل بعد نص الليل، اكتب وقت القفل عادي (مثلاً 2:00 ص).</p>
    </Shell>
  );
}

// ───────────── menu ─────────────

export function MenuEditor({ value }: { value: Partial<MenuSettings> }) {
  const [sections, setSections] = useState<MenuSettings["sections"]>(
    value.sections?.length ? value.sections : [{ id: rid(), name: "", items: [{ id: rid(), name: "", price: null, desc: "", available: true }] }],
  );
  const setSec = (si: number, patch: Partial<MenuSettings["sections"][number]>) =>
    setSections((s) => s.map((x, j) => (j === si ? { ...x, ...patch } : x)));
  const setItem = (si: number, ii: number, patch: Partial<MenuSettings["sections"][number]["items"][number]>) =>
    setSec(si, { items: sections[si].items.map((x, j) => (j === ii ? { ...x, ...patch } : x)) });
  return (
    <Shell addon="menu" data={{ sections }} wide>
      {sections.map((sec, si) => (
        <fieldset key={sec.id} className="flex flex-col gap-3 rounded-[22px] border-2 border-line-soft p-4">
          <legend className="sr-only">قسم {si + 1}</legend>
          <div className="flex items-center gap-2">
            <input
              aria-label="اسم القسم"
              value={sec.name}
              onChange={(e) => setSec(si, { name: e.target.value })}
              placeholder="اسم القسم (مثلاً: مشروبات سخنة)"
              className={`${field.input} font-bold`}
            />
            <button
              type="button"
              onClick={() => setSections((s) => s.filter((_, j) => j !== si))}
              className={btn.danger}
              aria-label={`امسح قسم ${sec.name || si + 1}`}
            >
              امسح القسم
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {sec.items.map((it, ii) => (
              <li key={it.id} className="grid gap-2 rounded-2xl bg-cloud p-3 sm:grid-cols-[2fr_1fr_3fr_auto_auto] sm:items-center">
                <input aria-label="اسم الصنف" value={it.name} onChange={(e) => setItem(si, ii, { name: e.target.value })} placeholder="الصنف" className={field.input} />
                <input
                  aria-label="السعر"
                  inputMode="decimal"
                  value={it.price ?? ""}
                  onChange={(e) => setItem(si, ii, { price: e.target.value === "" ? null : (e.target.value as unknown as number) })}
                  placeholder="السعر"
                  className={`${field.input} ltr text-end font-num`}
                />
                <input aria-label="وصف" value={it.desc} onChange={(e) => setItem(si, ii, { desc: e.target.value })} placeholder="وصف قصير (اختياري)" className={field.input} />
                <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
                  <input type="checkbox" checked={it.available} onChange={(e) => setItem(si, ii, { available: e.target.checked })} className="h-5 w-5 accent-blue" />
                  متاح
                </label>
                <button
                  type="button"
                  aria-label={`امسح ${it.name || "الصنف"}`}
                  onClick={() => setSec(si, { items: sec.items.filter((_, j) => j !== ii) })}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-danger hover:bg-red-50"
                >
                  <Icon name="trash" size={20} />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setSec(si, { items: [...sec.items, { id: rid(), name: "", price: null, desc: "", available: true }] })}
            className={`${btn.ghost} self-start`}
          >
            <Icon name="plus" size={18} />
            ضيف صنف
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => setSections((s) => [...s, { id: rid(), name: "", items: [{ id: rid(), name: "", price: null, desc: "", available: true }] }])}
        className={`${btn.secondary} self-start`}
      >
        ضيف قسم
      </button>
      <p className={field.hint}>شيل علامة «متاح» من أي صنف خلص، وهيختفي من الصفحة لحد ما ترجّعها.</p>
    </Shell>
  );
}

// ───────────── catalog ─────────────

function ImagePick({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  return (
    <div className="flex items-center gap-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-16 w-16 rounded-xl object-cover" />
      ) : (
        <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-xs text-muted">من غير صورة</span>
      )}
      <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-night px-4 text-sm font-bold has-focus-visible:outline-3 has-focus-visible:outline-blue">
        {busy ? "بنرفع…" : value ? "غيّر الصورة" : "ضيف صورة"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (!f) return;
            const fd = new FormData();
            fd.set("file", f);
            start(async () => {
              const r = await uploadAddonImage(fd);
              setErr(r.error ?? "");
              if (r.url) onChange(r.url);
            });
          }}
        />
      </label>
      {err && <span className="text-sm text-danger">{err}</span>}
    </div>
  );
}

export function CatalogEditor({ value }: { value: Partial<CatalogSettings> }) {
  const [whatsapp, setWhatsapp] = useState(value.whatsapp ?? "");
  const [products, setProducts] = useState<CatalogSettings["products"]>(
    value.products?.length ? value.products : [{ id: rid(), name: "", price: null, desc: "", image: "", available: true }],
  );
  const set = (i: number, patch: Partial<CatalogSettings["products"][number]>) =>
    setProducts((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <Shell addon="catalog" data={{ whatsapp, products }} wide>
      <label className={`${field.label} max-w-sm`}>
        رقم الواتساب للاستفسار
        <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" placeholder="01xxxxxxxxx" className={`${field.input} ltr text-end`} />
      </label>
      <ul className="grid gap-3 lg:grid-cols-2">
        {products.map((p, i) => (
          <li key={p.id} className="flex flex-col gap-2 rounded-[22px] bg-cloud p-4">
            <ImagePick value={p.image} onChange={(url) => set(i, { image: url })} />
            <div className="grid grid-cols-[2fr_1fr] gap-2">
              <input aria-label="اسم المنتج" value={p.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="اسم المنتج" className={field.input} />
              <input
                aria-label="السعر"
                inputMode="decimal"
                value={p.price ?? ""}
                onChange={(e) => set(i, { price: e.target.value === "" ? null : (e.target.value as unknown as number) })}
                placeholder="السعر"
                className={`${field.input} ltr text-end font-num`}
              />
            </div>
            <textarea aria-label="المواصفات" value={p.desc} onChange={(e) => set(i, { desc: e.target.value })} placeholder="المواصفات" rows={2} className={`${field.input} py-2`} />
            <div className="flex items-center justify-between">
              <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
                <input type="checkbox" checked={p.available} onChange={(e) => set(i, { available: e.target.checked })} className="h-5 w-5 accent-blue" />
                متاح
              </label>
              <button type="button" onClick={() => setProducts((x) => x.filter((_, j) => j !== i))} className={btn.danger}>
                امسح
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setProducts((x) => [...x, { id: rid(), name: "", price: null, desc: "", image: "", available: true }])}
        className={`${btn.secondary} self-start`}
      >
        ضيف منتج
      </button>
    </Shell>
  );
}

// ───────────── card links ─────────────

export function LinksEditor({ value }: { value: Partial<CardLinksSettings> }) {
  const [links, setLinks] = useState(value.links?.length ? value.links : [{ label: "", url: "" }]);
  const set = (i: number, patch: Partial<(typeof links)[number]>) => setLinks((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <Shell addon="card_links" data={{ links }}>
      <ul className="flex flex-col gap-2">
        {links.map((l, i) => (
          <li key={i} className="grid gap-2 rounded-2xl bg-cloud p-3 sm:grid-cols-[1fr_2fr_auto]">
            <input aria-label="اسم الرابط" value={l.label} onChange={(e) => set(i, { label: e.target.value })} placeholder="ادفع بالفيزا" className={field.input} />
            <input aria-label="الرابط" value={l.url} onChange={(e) => set(i, { url: e.target.value })} placeholder="https://" className={`${field.input} ltr text-end`} />
            <button type="button" onClick={() => setLinks((x) => x.filter((_, j) => j !== i))} className={btn.danger}>
              امسح
            </button>
          </li>
        ))}
      </ul>
      {links.length < 5 && (
        <button type="button" onClick={() => setLinks((x) => [...x, { label: "", url: "" }])} className={`${btn.ghost} self-start`}>
          <Icon name="plus" size={18} />
          ضيف رابط
        </button>
      )}
      <p className={field.hint}>روابط الدفع اللي بتعملها من Paymob أو Fawry أو البنك. الفلوس بتروح لحسابك عندهم، مش لينا.</p>
    </Shell>
  );
}
