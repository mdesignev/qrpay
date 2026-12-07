"use client";

import { useActionState, useMemo, useState } from "react";
import { submitFeedback, submitProof } from "@/app/addon-actions";
import type { FormState } from "@/app/actions";
import { QrImage } from "@/components/qr-card";
import { Icon } from "@/components/ui";
import {
  waLink,
  wifiPayload,
  type BookingSettings,
  type MenuSettings,
  type ReviewsSettings,
  type TipsSettings,
  type WifiSettings,
} from "@/lib/addon-schemas";
import { BLOCK_T, type Lang } from "@/lib/pay-i18n";
import { formatEGP } from "@/lib/plans";

const card = "mx-5 flex flex-col gap-3 rounded-[26px] bg-white p-5 text-night";
const pill = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold";

export function CopyButton({ value, lang, className = "" }: { value: string; lang: Lang; className?: string }) {
  const t = BLOCK_T[lang];
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          /* value stays visible */
        }
      }}
      className={`${pill} bg-night text-white hover:bg-blue ${className}`}
    >
      <Icon name={done ? "check" : "copy"} size={18} />
      {done ? t.copied : t.copy}
    </button>
  );
}

// ───────────── tips ─────────────
export function TipsBlock({ s, lang }: { s: TipsSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  const [amount, setAmount] = useState(s.amounts[0]);
  // The default label is ours, so it follows the page language; a merchant's own label is kept as written.
  const label = !s.label || s.label === "بقشيش للفريق" ? t.tips : s.label;
  return (
    <section aria-label={label} className={card}>
      <h2 className="text-lg font-bold">{label}</h2>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {s.amounts.map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={amount === a}
            onClick={() => setAmount(a)}
            className={`${pill} ${amount === a ? "bg-sun" : "bg-cloud hover:bg-line-soft"}`}
          >
            {formatEGP(a)}
          </button>
        ))}
      </div>
      <p>{t.tipSend(formatEGP(amount))}</p>
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-cloud px-4 py-2">
        <span className="ltr font-num text-lg font-bold">{s.handle}</span>
        <CopyButton value={s.handle} lang={lang} />
      </div>
    </section>
  );
}

// ───────────── proof ─────────────
export function ProofBlock({ slug, note, lang }: { slug: string; note: string; lang: Lang }) {
  const t = BLOCK_T[lang];
  const [state, action, pending] = useActionState<FormState, FormData>(submitProof, undefined);
  const [fileName, setFileName] = useState("");
  if (state?.ok)
    return (
      <p role="status" className={`${card} font-bold`}>
        {t.proofDone}
      </p>
    );
  return (
    <form action={action} className={card}>
      <h2 className="text-lg font-bold">{t.proofTitle}</h2>
      {note && <p className="text-sm text-muted">{note}</p>}
      <input type="hidden" name="slug" value={slug} />
      {/* The native file button speaks the browser's language; this one follows the page. */}
      <label className={`${pill} cursor-pointer border-2 border-dashed border-night has-focus-visible:outline-3 has-focus-visible:outline-blue`}>
        <input
          name="file"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          required
          className="sr-only"
          onChange={(e) => setFileName(e.currentTarget.files?.[0]?.name ?? "")}
        />
        {fileName ? <span className="ltr truncate">{fileName}</span> : t.proofFile}
      </label>
      <div className="grid grid-cols-2 gap-2">
        <input name="payer" aria-label={t.proofPayer} placeholder={t.proofPayer} className="min-h-11 rounded-2xl border-2 border-line px-3" />
        <input name="amount" inputMode="decimal" aria-label={t.proofAmount} placeholder={t.proofAmount} className="min-h-11 rounded-2xl border-2 border-line px-3" />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button className={`${pill} bg-blue text-white hover:bg-night`} disabled={pending}>
        {pending ? "…" : t.proofSend}
      </button>
    </form>
  );
}

// ───────────── menu (+ WhatsApp order) ─────────────
export function MenuBlock({
  menu,
  order,
  shop,
  lang,
}: {
  menu: MenuSettings;
  order: { whatsapp: string; note: string } | null;
  shop: string;
  lang: Lang;
}) {
  const t = BLOCK_T[lang];
  const [qty, setQty] = useState<Record<string, number>>({});
  const items = useMemo(() => menu.sections.flatMap((s) => s.items), [menu]);
  const chosen = items.filter((i) => (qty[i.id] ?? 0) > 0);
  const total = chosen.reduce((sum, i) => sum + (i.price ?? 0) * qty[i.id], 0);
  const message = [
    t.orderHello(shop),
    ...chosen.map((i) => `• ${qty[i.id]} × ${i.name}${i.price ? ` (${formatEGP(i.price * qty[i.id])})` : ""}`),
    total ? `${t.orderTotal}: ${formatEGP(total)} ج.م` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const bump = (id: string, d: number) => setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(50, (q[id] ?? 0) + d)) }));

  return (
    <section aria-labelledby="menu-title" className={card}>
      <h2 id="menu-title" className="font-display text-3xl">
        {t.menu}
      </h2>
      {menu.sections.map((sec) => {
        const visible = sec.items.filter((i) => i.available);
        if (visible.length === 0) return null;
        return (
          <details key={sec.id} open className="group rounded-2xl bg-cloud">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-bold">
              {sec.name}
              <span aria-hidden="true" className="transition group-open:rotate-180">
                ▾
              </span>
            </summary>
            <ul className="flex flex-col gap-1 px-4 pb-3">
              {visible.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 border-t border-line-soft py-2 first:border-0">
                  <span className="flex flex-col">
                    <span className="font-bold">{i.name}</span>
                    {i.desc && <span className="text-sm text-muted">{i.desc}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {i.price != null && <span className="font-num font-bold">{formatEGP(i.price)}</span>}
                    {order && (
                      <span className="flex items-center gap-1">
                        {(qty[i.id] ?? 0) > 0 && (
                          <>
                            <button
                              type="button"
                              aria-label={`${t.remove} ${i.name}`}
                              onClick={() => bump(i.id, -1)}
                              className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl font-bold"
                            >
                              −
                            </button>
                            <span aria-live="polite" className="w-5 text-center font-num font-bold">
                              {qty[i.id]}
                            </span>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={`${t.add} ${i.name}`}
                          onClick={() => bump(i.id, 1)}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-sun text-xl font-bold"
                        >
                          +
                        </button>
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
      {order && chosen.length > 0 && (
        <div className="sticky bottom-3 flex flex-col gap-2 rounded-2xl bg-night p-3 text-white">
          {total > 0 && (
            <span className="text-center font-bold">
              {t.orderTotal}: {formatEGP(total)} ج.م
            </span>
          )}
          <a href={waLink(order.whatsapp, message)} target="_blank" rel="noopener noreferrer" className={`${pill} bg-sun text-night`}>
            {t.order}
          </a>
          {order.note && <span className="text-center text-sm">{order.note}</span>}
        </div>
      )}
    </section>
  );
}

// ───────────── booking ─────────────
export function BookingBlock({ s, lang }: { s: BookingSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const max = new Date(today.getTime() + s.daysAhead * 86_400_000);
  const [f, setF] = useState({ date: iso(today), time: "20:00", people: "2", name: "", phone: "" });
  const title = t.booking[s.kind];
  const ready = f.name.trim().length > 1 && /^01\d{9}$/.test(f.phone.replace(/\D/g, ""));
  const text = t.bookText(title, f.date, f.time, s.kind === "table" ? f.people : "", f.name.trim(), f.phone.trim());
  const input = "min-h-11 w-full rounded-2xl border-2 border-line px-3";
  return (
    <section aria-labelledby="book-title" className={card}>
      <h2 id="book-title" className="font-display text-3xl">
        {title}
      </h2>
      {s.note && <p className="text-sm text-muted">{s.note}</p>}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t.date}
          <input type="date" min={iso(today)} max={iso(max)} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={`${input} ltr`} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t.time}
          <input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={`${input} ltr`} />
        </label>
        {s.kind === "table" && (
          <label className="flex flex-col gap-1 text-sm font-bold">
            {t.people}
            <input inputMode="numeric" value={f.people} onChange={(e) => setF({ ...f, people: e.target.value })} className={input} />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t.name}
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" className={input} />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-sm font-bold">
          {t.phone}
          <input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" className={`${input} ltr text-end`} />
        </label>
      </div>
      <a
        href={ready ? waLink(s.whatsapp, text) : undefined}
        aria-disabled={!ready}
        target="_blank"
        rel="noopener noreferrer"
        className={`${pill} ${ready ? "bg-blue text-white hover:bg-night" : "pointer-events-none bg-cloud text-muted"}`}
      >
        {t.book}
      </a>
    </section>
  );
}

// ───────────── reviews ─────────────
export function ReviewsBlock({ slug, s, lang }: { slug: string; s: ReviewsSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  const [rating, setRating] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(submitFeedback, undefined);
  return (
    <section aria-labelledby="rate-title" className={card}>
      <h2 id="rate-title" className="text-lg font-bold">
        {t.rate}
      </h2>
      <div role="radiogroup" aria-labelledby="rate-title" className="flex justify-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={t.stars(n)}
            onClick={() => setRating(n)}
            className={`flex h-12 w-12 items-center justify-center text-3xl ${n <= rating ? "text-[#F5B400]" : "text-line"}`}
          >
            ★
          </button>
        ))}
      </div>
      {rating >= s.threshold && (
        <a href={s.googleUrl} target="_blank" rel="noopener noreferrer" className={`${pill} bg-blue text-white hover:bg-night`}>
          {t.toGoogle}
        </a>
      )}
      {rating > 0 && rating < s.threshold && (state?.ok ? (
        <p role="status" className="font-bold">
          {t.feedbackDone}
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-2">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="rating" value={rating} />
          <label className="flex flex-col gap-1 text-sm font-bold">
            {t.feedback}
            <textarea name="text" required rows={3} maxLength={1000} className="rounded-2xl border-2 border-line p-3 font-normal" />
          </label>
          <input name="contact" aria-label={t.contact} placeholder={t.contact} maxLength={80} className="min-h-11 rounded-2xl border-2 border-line px-3" />
          {state?.error && (
            <p role="alert" className="text-sm text-danger">
              {state.error}
            </p>
          )}
          <button className={`${pill} bg-night text-white`} disabled={pending}>
            {t.sendFeedback}
          </button>
        </form>
      ))}
    </section>
  );
}

// ───────────── wifi ─────────────
export function WifiBlock({ s, lang }: { s: WifiSettings; lang: Lang }) {
  const t = BLOCK_T[lang];
  const [open, setOpen] = useState(false);
  return (
    <section aria-label={t.wifi} className={card}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${pill} bg-cloud hover:bg-line-soft`}>
        <span className="ltr">Wi-Fi</span> · {t.wifiShow}
      </button>
      {open && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-cloud px-4 py-2">
            <span className="flex flex-col">
              <span className="text-xs text-muted">{t.network}</span>
              <span className="ltr font-bold">{s.ssid}</span>
            </span>
          </div>
          {s.security !== "nopass" && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-cloud px-4 py-2">
              <span className="flex min-w-0 flex-col">
                <span className="text-xs text-muted">{t.password}</span>
                <span className="ltr truncate font-num font-bold">{s.password}</span>
              </span>
              <CopyButton value={s.password} lang={lang} />
            </div>
          )}
          <p className="text-center text-sm text-muted">{t.wifiScan}</p>
          <div className="mx-auto rounded-2xl bg-white p-2 ring-2 ring-line-soft">
            <QrImage text={wifiPayload(s)} label={`${t.wifi}: ${s.ssid}`} className="h-40 w-40" />
          </div>
        </div>
      )}
    </section>
  );
}
