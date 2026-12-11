"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { track } from "@/app/actions";
import { MethodBadge } from "@/components/brand";
import { Icon } from "@/components/ui";
import { WALLET_USSD, dialHref, formatHandle } from "@/lib/methods";
import { PAY_T, type Lang } from "@/lib/pay-i18n";
import type { PublicPage } from "@/lib/types";

gsap.registerPlugin(useGSAP);

type Props = { slug: string; methods: PublicPage["methods"]; holder: string; cta: string; ink: string; lang?: Lang };

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Last four characters only: enough to tell two wallets apart before opening one. */
function tail(kind: string, handle: string) {
  if (kind === "instapay") return handle;
  return `•••• ${handle.slice(-4)}`;
}

export function PayPicker({ slug, methods, holder, cta, ink, lang = "ar" }: Props) {
  const t = PAY_T[lang];
  // With a single method there is nothing to choose: open it straight away.
  const [open, setOpen] = useState<string | null>(methods.length === 1 ? methods[0].id : null);
  const [copied, setCopied] = useState(false);
  const viewed = useRef(false);
  const scope = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    track(slug, "view").catch(() => {});
  }, [slug]);

  // The opened card unfolds from its pill; one short move that shows what changed.
  useGSAP(
    () => {
      if (!open || reduced()) return;
      gsap.from(`[data-panel="${open}"]`, { y: -6, autoAlpha: 0, duration: 0.28, ease: "power2.out" });
    },
    { scope, dependencies: [open] },
  );

  // Copy feedback: a stamp lands on the card, like a cashier's «تم».
  useGSAP(
    () => {
      if (!copied || reduced()) return;
      gsap.fromTo(
        "[data-stamp]",
        { scale: 1.6, rotate: -14, autoAlpha: 0 },
        { scale: 1, rotate: -4, autoAlpha: 1, duration: 0.42, ease: "back.out(2.4)" },
      );
    },
    { scope, dependencies: [copied] },
  );

  if (methods.length === 0) {
    return (
      <section className="mx-5 rounded-[26px] bg-white p-6 text-center text-night">
        <p className="font-bold">{t.empty}</p>
        <p className="mt-1 text-sm text-muted">{t.askShop}</p>
      </section>
    );
  }

  async function copy(m: PublicPage["methods"][number]) {
    try {
      await navigator.clipboard.writeText(m.handle);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      /* the handle stays visible and selectable */
    }
    track(slug, "copy", m.kind).catch(() => {});
  }

  return (
    <div ref={scope} className="flex flex-col gap-3 px-5">
      <h2 id="choose" className="text-center text-lg font-bold" style={{ color: ink }}>
        {cta}
      </h2>

      <ul aria-labelledby="choose" className="flex flex-col gap-3">
        {methods.map((m) => {
          const isOpen = m.id === open;
          if (!isOpen) {
            return (
              <li key={m.id}>
                <button
                  type="button"
                  aria-expanded={false}
                  aria-controls={`panel-${m.id}`}
                  onClick={() => {
                    setOpen(m.id);
                    setCopied(false);
                    track(slug, "method_select", m.kind).catch(() => {});
                  }}
                  className="flex min-h-16 w-full items-center gap-3 rounded-full bg-white px-3 text-start text-night transition hover:ring-4 hover:ring-sun active:scale-[0.98]"
                >
                  <MethodBadge kind={m.kind} size={40} />
                  <span className="flex-1 text-lg font-bold">{t.methods[m.kind]}</span>
                  <span className="ltr pe-2 font-num text-sm text-muted">{tail(m.kind, m.handle)}</span>
                </button>
              </li>
            );
          }
          return (
            <li key={m.id}>
              <section
                id={`panel-${m.id}`}
                data-panel={m.id}
                aria-label={t.methods[m.kind]}
                className="relative flex flex-col gap-3 rounded-[28px] bg-sun p-5 text-night"
              >
                <div className="flex items-center gap-3">
                  <MethodBadge kind={m.kind} size={40} />
                  <span className="text-lg font-bold">{t.methods[m.kind]}</span>
                </div>
                <p className="ltr select-all text-center font-num text-[30px] font-bold leading-tight break-all">
                  {formatHandle(m.kind, m.handle)}
                </p>
                <p className="text-center text-sm">
                  {t.holder} {holder}
                </p>

                {m.kind === "instapay" && m.link && (
                  <a
                    href={m.link}
                    rel="noopener noreferrer"
                    onClick={() => track(slug, "open_link", m.kind).catch(() => {})}
                    className="inline-flex min-h-14 items-center justify-center rounded-full bg-night px-6 text-lg font-bold text-white hover:bg-blue"
                  >
                    {t.openInstapay}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => copy(m)}
                  className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-6 text-lg font-bold transition ${
                    m.kind === "instapay" && m.link
                      ? "border-2 border-night hover:bg-white/50"
                      : "bg-night text-white hover:bg-blue"
                  }`}
                >
                  <Icon name={copied ? "check" : "copy"} size={22} />
                  {m.kind === "instapay" ? t.copyAddress : t.copyNumber}
                </button>
                {WALLET_USSD[m.kind] && (
                  <a
                    href={dialHref(WALLET_USSD[m.kind]!)}
                    onClick={() => track(slug, "open_link", m.kind).catch(() => {})}
                    className="inline-flex min-h-14 items-center justify-center rounded-full border-2 border-night px-6 text-lg font-bold hover:bg-white/50"
                  >
                    {t.openWallet}&nbsp;<bdi dir="ltr" className="font-num">{WALLET_USSD[m.kind]}</bdi>
                  </a>
                )}
                <p className="text-center text-sm">{t.hints[m.kind]}</p>

                {copied && (
                  <span
                    data-stamp
                    aria-hidden="true"
                    className="pointer-events-none absolute end-4 top-4 -rotate-[4deg] rounded-xl bg-blue px-3 py-1 font-display text-xl text-white"
                  >
                    {t.copied}
                  </span>
                )}
                <p role="status" className="sr-only">
                  {copied ? t.copiedSr : ""}
                </p>
              </section>
            </li>
          );
        })}
      </ul>

      <p className="flex items-center justify-center gap-2 px-2 text-center text-[13px] leading-relaxed" style={{ color: ink }}>
        <span aria-hidden="true">⚠︎</span>
        {t.checkName(holder)}
      </p>
    </div>
  );
}
