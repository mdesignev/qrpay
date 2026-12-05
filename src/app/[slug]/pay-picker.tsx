"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/app/actions";
import { MethodBadge, btn } from "@/components/brand";
import { Icon } from "@/components/ui";
import { METHODS, formatHandle } from "@/lib/methods";
import type { PublicPage } from "@/lib/types";

type Props = { slug: string; methods: PublicPage["methods"]; holder: string; cta: string };

const STEP_HINT: Record<string, string> = {
  instapay: "افتح InstaPay وحوّل على العنوان ده",
  vodafone_cash: "افتح فودافون كاش ← تحويل أموال",
  orange_cash: "افتح أورانج كاش ← تحويل أموال",
  etisalat_cash: "افتح اتصالات كاش ← تحويل أموال",
};

export function PayPicker({ slug, methods, holder, cta }: Props) {
  // With a single method there is nothing to choose: show it straight away.
  const [picked, setPicked] = useState<string | null>(methods.length === 1 ? methods[0].id : null);
  const [copied, setCopied] = useState(false);
  const viewed = useRef(false);
  const detail = useRef<HTMLElement>(null);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    track(slug, "view").catch(() => {});
  }, [slug]);

  const sel = methods.find((m) => m.id === picked) ?? null;

  if (methods.length === 0) {
    return (
      <section className="mx-4 -mt-8 rounded-[22px] bg-white p-6 text-center">
        <p className="font-bold">لسه مفيش وسيلة دفع هنا.</p>
        <p className="mt-1 text-sm text-muted">اسأل في المحل.</p>
      </section>
    );
  }

  async function copy() {
    if (!sel) return;
    try {
      await navigator.clipboard.writeText(sel.handle);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* the number stays visible and selectable */
    }
    track(slug, "copy", sel.kind).catch(() => {});
  }

  return (
    <div className="flex flex-col gap-3 px-4">
      <section aria-labelledby="choose" className="-mt-8 rounded-[24px] bg-white p-4 shadow-[0_1px_0_#d5dbf5]">
        <h2 id="choose" className="mb-3 text-center text-lg font-bold">
          {cta}
        </h2>
        <div role="radiogroup" aria-labelledby="choose" className={`grid gap-2.5 ${methods.length > 1 ? "grid-cols-2" : ""}`}>
          {methods.map((m) => {
            const on = m.id === picked;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setPicked(m.id);
                  setCopied(false);
                  track(slug, "method_select", m.kind).catch(() => {});
                  setTimeout(() => detail.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
                }}
                className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-[18px] p-3 text-base font-bold transition active:scale-[0.97] ${
                  on ? "bg-cloud ring-2 ring-blue" : "bg-cloud/60 hover:ring-2 hover:ring-line"
                }`}
              >
                <MethodBadge kind={m.kind} size={40} />
                {METHODS[m.kind].name}
              </button>
            );
          })}
        </div>
      </section>

      {sel ? (
        <section ref={detail} aria-live="polite" className="flex flex-col gap-3 rounded-[24px] bg-white p-4 text-center">
          <p className="ltr select-all font-display text-[28px] font-bold leading-none">{formatHandle(sel.kind, sel.handle)}</p>
          <p className="text-sm text-muted">باسم: {holder}</p>

          {sel.kind === "instapay" && sel.link ? (
            <>
              <a
                href={sel.link}
                rel="noopener noreferrer"
                className={`${btn.primary} min-h-14 text-lg`}
                onClick={() => track(slug, "open_link", sel.kind).catch(() => {})}
              >
                افتح InstaPay وادفع
              </a>
              <button type="button" onClick={copy} className={`${btn.secondary} min-h-12`}>
                <Icon name={copied ? "check" : "copy"} size={20} />
                {copied ? "اتنسخ" : "انسخ العنوان"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={copy}
              className={`${btn.primary} min-h-14 text-lg ${copied ? "bg-mint text-night hover:bg-mint" : ""}`}
            >
              <Icon name={copied ? "check" : "copy"} size={22} />
              {copied ? "اتنسخ! افتح التطبيق وحوّل" : sel.kind === "instapay" ? "انسخ العنوان" : "انسخ الرقم"}
            </button>
          )}
          <p className="text-sm text-ink-2">{STEP_HINT[sel.kind]}</p>
        </section>
      ) : (
        <p className="py-2 text-center text-sm text-muted">اختار الوسيلة اللي معاك</p>
      )}

      <p className="flex items-center justify-center gap-2 rounded-2xl bg-warn-bg px-3 py-2.5 text-center text-[13px] text-warn-ink">
        <span aria-hidden="true">⚠︎</span>
        قبل التأكيد، اتأكد إن اسم المستلم «{holder}»
      </p>
    </div>
  );
}
