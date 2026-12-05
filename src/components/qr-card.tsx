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

export function QrImage({ text, dark = "#0B1230", className }: { text: string; dark?: string; className?: string }) {
  const [svg, setSvg] = useState<string>("");
  useEffect(() => {
    let live = true;
    qrSvg(text, dark).then((s) => live && setSvg(s));
    return () => {
      live = false;
    };
  }, [text, dark]);
  return (
    <div
      role="img"
      aria-label="كود QR لصفحة الدفع"
      className={className}
      // qrcode returns a self-contained, trusted SVG string.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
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
        {p.showLogo &&
          (p.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.logoUrl} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1" />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[10px] text-muted">
              الشعار
            </span>
          ))}
        <span className="text-lg font-bold leading-tight">{p.businessName}</span>
        {!square && <span className="text-2xl font-bold leading-tight">{p.ctaText}</span>}
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="rounded-2xl bg-white p-2.5">
          <QrImage text={p.url} className={wide ? "h-[180px] w-[180px]" : square ? "h-[190px] w-[190px]" : "h-[170px] w-[170px]"} />
        </div>
        {square && <span className="text-base font-bold">{p.ctaText}</span>}
        <span className="text-center text-[11px] leading-snug opacity-90">{p.methodNames.join(" · ")}</span>
        {p.verified && <span className="text-[11px] font-bold opacity-90">✓ تاجر موثّق</span>}
        {p.watermark && <span className="ltr font-display text-[10px] opacity-70">by QRPAY</span>}
      </div>
    </div>
  );
}
