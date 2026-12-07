"use client";

import { useEffect, useState } from "react";
import { inkOn } from "@/lib/color";
import { qrSvg } from "@/lib/qr";

export type QrTemplate = "stand" | "sticker" | "screen";

export const TEMPLATES: { id: QrTemplate; name: string; hint: string }[] = [
  { id: "stand", name: "ستاند كاشير", hint: "A5 طولي" },
  { id: "sticker", name: "ستيكر باب", hint: "مربع 15×15 سم" },
  { id: "screen", name: "شاشة", hint: "16:9 عرضي" },
];

/** Share of the QR's width the centre logo may take. With error correction H (≈30% recoverable)
 *  a 22%-wide plate covers under 5% of the modules and never touches the three finder squares. */
export const LOGO_SHARE = 0.22;

export function QrImage({
  text,
  dark = "#0B1A8C",
  className,
  logo,
  label = "كود QR لصفحة الدفع",
}: {
  label?: string;
  text: string;
  dark?: string;
  className?: string;
  /** Image URL for the centre logo, or a single letter to show on a sun plate. */
  logo?: { src: string | null; initial: string } | null;
}) {
  const [svg, setSvg] = useState<string>("");
  useEffect(() => {
    let live = true;
    qrSvg(text, dark).then((s) => live && setSvg(s));
    return () => {
      live = false;
    };
  }, [text, dark]);
  return (
    <div role="img" aria-label={label} className={`relative ${className ?? ""}`}>
      {/* qrcode returns a self-contained, trusted SVG string. */}
      <div className="h-full w-full [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      {logo && (
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 flex aspect-square -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-[18%] bg-white p-[3%]"
          style={{ width: `${LOGO_SHARE * 100}%` }}
        >
          {logo.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo.src} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-[14%] bg-sun font-display text-[0.9em] leading-none text-night">
              {logo.initial}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

type CardProps = {
  url: string;
  businessName: string;
  ctaText: string;
  color: string;
  logoUrl: string | null;
  showLogo: boolean;
  template: QrTemplate;
  verified: boolean;
  methodNames: string[];
  watermark: boolean;
};

/** The printable QR card. Same markup on screen and in print. */
export function QrCard(p: CardProps) {
  const ink = inkOn(p.color);
  const wide = p.template === "screen";
  const square = p.template === "sticker";
  return (
    <div
      className="qr-card mx-auto flex overflow-hidden rounded-[28px] shadow-[0_1px_0_#d5dbf5]"
      style={{
        background: p.color,
        color: ink,
        width: wide ? 560 : square ? 340 : 300,
        aspectRatio: wide ? "16 / 9" : square ? "1 / 1" : "148 / 210",
        flexDirection: wide ? "row" : "column",
        alignItems: "center",
        justifyContent: "center",
        gap: wide ? 28 : square ? 10 : 14,
        padding: wide ? 28 : 22,
      }}
    >
      <div className="flex flex-col items-center gap-2 text-center" style={{ maxWidth: wide ? 220 : undefined }}>
        <span className="text-lg font-bold leading-tight">{p.businessName}</span>
        {!square && <span className="text-2xl font-bold leading-tight">{p.ctaText}</span>}
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="rounded-2xl bg-white p-2.5">
          <QrImage
            text={p.url}
            logo={p.showLogo ? { src: p.logoUrl, initial: p.businessName.slice(0, 1) } : null}
            className={wide ? "h-[180px] w-[180px]" : square ? "h-[190px] w-[190px]" : "h-[170px] w-[170px]"} />
        </div>
        {square && <span className="text-base font-bold">{p.ctaText}</span>}
        <span className="text-center text-[11px] leading-snug opacity-90">{p.methodNames.join(" · ")}</span>
        {p.verified && <span className="text-[11px] font-bold opacity-90">✓ تاجر موثّق</span>}
        {p.watermark && <span className="ltr font-num text-[10px] opacity-70">by QRPAY</span>}
      </div>
    </div>
  );
}
