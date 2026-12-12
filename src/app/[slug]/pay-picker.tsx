"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { track } from "@/app/actions";
import { MethodBadge } from "@/components/brand";
import { Icon } from "@/components/ui";
import { inkOn } from "@/lib/color";
import { WALLET_USSD, dialHref, formatHandle, parseAmount, transferUssd } from "@/lib/methods";
import { DEFAULT_PAGE_THEME, SHAPE_CLASS, type PageTheme } from "@/lib/page-theme";
import { PAY_T, type Lang } from "@/lib/pay-i18n";
import type { PublicPage } from "@/lib/types";

gsap.registerPlugin(useGSAP);

type Props = {
  slug: string;
  methods: PublicPage["methods"];
  holder: string;
  cta: string;
  ink: string;
  lang?: Lang;
  theme?: PageTheme;
  /** Amount fixed by an invoice, or suggested by the link (?amount=). */
  amount?: number | null;
  /** Invoice amounts can't be changed by the payer. */
  lockAmount?: boolean;
  /** Dashboard preview: no analytics, links don't leave the page. */
  preview?: boolean;
};

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Last four characters only: enough to tell two wallets apart before opening one. */
function tail(kind: string, handle: string) {
  if (kind === "instapay") return handle;
  return `•••• ${handle.slice(-4)}`;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export function PayPicker({
  slug,
  methods,
  holder,
  cta,
  ink,
  lang = "ar",
  theme = DEFAULT_PAGE_THEME,
  amount: initialAmount = null,
  lockAmount = false,
  preview = false,
}: Props) {
  const t = PAY_T[lang];
  const shape = SHAPE_CLASS[theme.shape];
  const accentInk = inkOn(theme.accent);
  const buttonInk = inkOn(theme.button);
  const [amountText, setAmountText] = useState(initialAmount ? fmt(initialAmount) : "");
  const amount = parseAmount(amountText);
  const log = (...a: Parameters<typeof track>) => {
    if (!preview) track(...a).catch(() => {});
  };
  // With a single method there is nothing to choose: open it straight away.
  const [open, setOpen] = useState<string | null>(methods.length === 1 ? methods[0].id : null);
  const [copied, setCopied] = useState(false);
  const viewed = useRef(false);
  const scope = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (viewed.current || preview) return;
    viewed.current = true;
    track(slug, "view").catch(() => {});
  }, [slug, preview]);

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
      <section className={`mx-5 bg-white p-6 text-center text-night ${shape.card}`}>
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
    log(slug, "copy", m.kind);
  }

  return (
    <div ref={scope} className="flex flex-col gap-3 px-5">
      <h2 id="choose" className="text-center text-lg font-bold" style={{ color: ink }}>
        {cta}
      </h2>

      {/* One amount for every wallet: Vodafone Cash gets it filled into the transfer, the rest show it. */}
      {!lockAmount && methods.some((m) => m.kind !== "instapay") && (
        <div className={`flex items-center gap-2 bg-white p-2 ps-4 text-night ${shape.pill}`}>
          <label htmlFor="pay-amount" className="shrink-0 text-sm font-bold">
            {t.amountLabel}
          </label>
          <input
            id="pay-amount"
            inputMode="decimal"
            autoComplete="off"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            placeholder="0"
            aria-describedby="pay-amount-hint"
            className={`ltr min-h-11 w-full bg-cloud px-3 text-center font-num text-xl font-bold focus:outline-none focus:ring-2 focus:ring-blue ${shape.pill}`}
          />
          <span className="shrink-0 pe-2 text-sm font-bold">{t.egp}</span>
        </div>
      )}
      {!lockAmount && methods.some((m) => m.kind !== "instapay") && (
        <p id="pay-amount-hint" className="-mt-1 text-center text-xs" style={{ color: ink }}>
          {t.amountHint}
        </p>
      )}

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
                    log(slug, "method_select", m.kind);
                  }}
                  className={`flex min-h-16 w-full items-center gap-3 bg-white px-3 text-start text-night transition hover:ring-4 active:scale-[0.98] ${shape.pill}`}
                  style={{ ["--tw-ring-color" as string]: theme.accent }}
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
                className={`relative flex flex-col gap-3 p-5 ${shape.card}`}
                style={{ background: theme.accent, color: accentInk }}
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
                {amount && (
                  <p className="text-center text-lg font-bold">
                    <bdi className="font-num">{fmt(amount)}</bdi> {t.egp}
                  </p>
                )}

                {(() => {
                  const ready = transferUssd(m.kind, m.handle, amount);
                  const menu = WALLET_USSD[m.kind];
                  const primary = `inline-flex min-h-14 items-center justify-center gap-2 px-6 text-center text-lg font-bold transition hover:opacity-90 ${shape.pill}`;
                  const secondary = `inline-flex min-h-14 items-center justify-center gap-2 border-2 px-6 text-center text-lg font-bold hover:bg-white/30 ${shape.pill}`;
                  const solid = { background: theme.button, color: buttonInk };
                  const outline = { borderColor: accentInk };
                  const hasPrimary = !!ready || !!m.link;
                  const go = (e: React.MouseEvent) => {
                    if (preview) e.preventDefault();
                    log(slug, "open_link", m.kind);
                  };
                  return (
                    <>
                      {ready && (
                        <a href={dialHref(ready)} onClick={go} className={primary} style={solid}>
                          {t.transferAmount(fmt(amount!))}
                        </a>
                      )}
                      {m.link && (
                        <a href={m.link} rel="noopener noreferrer" onClick={go} className={ready ? secondary : primary} style={ready ? outline : solid}>
                          {m.kind === "instapay" ? t.openInstapay : t.openApp(t.methods[m.kind])}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => copy(m)}
                        className={hasPrimary ? secondary : primary}
                        style={hasPrimary ? outline : solid}
                      >
                        <Icon name={copied ? "check" : "copy"} size={22} />
                        {m.kind === "instapay" ? t.copyAddress : t.copyNumber}
                      </button>
                      {!ready && menu && (
                        <a href={dialHref(menu)} onClick={go} className={secondary} style={outline}>
                          {t.openWallet}&nbsp;<bdi dir="ltr" className="font-num">{menu}</bdi>
                        </a>
                      )}
                      {ready && <p className="text-center text-sm font-bold">{t.transferReady}</p>}
                    </>
                  );
                })()}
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
