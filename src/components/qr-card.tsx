"use client";

import { useId, useMemo } from "react";
import { inkOn } from "@/lib/color";
import { DEFAULT_QR_STYLE, renderQrSvg, type QrStyle } from "@/lib/qr-style";

export { LOGO_SHARE } from "@/lib/qr-style";

export type QrTemplate = "stand" | "sticker" | "screen" | "sticker15";

export const TEMPLATES: { id: QrTemplate; name: string; hint: string }[] = [
  { id: "stand", name: "ستاند كاشير", hint: "A5 طولي" },
  { id: "sticker", name: "ستيكر باب", hint: "مربع 15×15 سم" },
  { id: "sticker15", name: "ستيكر 10×15", hint: "طباعة بخلفية" },
  { id: "screen", name: "شاشة", hint: "16:9 عرضي" },
];

/** Plain look for codes that aren't the merchant's designed one (Wi-Fi, invoices, landing page). */
export const PLAIN_STYLE: QrStyle = { ...DEFAULT_QR_STYLE, dots: "square", eyeFrame: "square", eyeBall: "square", logo: true };

export function QrImage({
  text,
  className,
  logo,
  style = PLAIN_STYLE,
  label = "كود QR لصفحة الدفع",
}: {
  label?: string;
  text: string;
  className?: string;
  /** Image URL for the centre logo, or a single letter to show on a sun plate. */
  logo?: { src: string | null; initial: string } | null;
  style?: QrStyle;
}) {
  const uid = `g${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const src = logo?.src ?? null;
  const initial = logo?.initial ?? "";
  const hasLogo = !!logo;
  const svg = useMemo(
    () => renderQrSvg(text, style, hasLogo ? { src, initial } : null, uid),
    [text, style, hasLogo, src, initial, uid],
  );
  return (
    <div role="img" aria-label={label} className={className}>
      {/* renderQrSvg builds the SVG itself and escapes the only outside values (logo URL, initial). */}
      <div className="h-full w-full [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}

type CardProps = {
  url: string;
  businessName: string;
  ctaText: string;
  color: string;
  logoUrl: string | null;
  template: QrTemplate;
  verified: boolean;
  methodNames: string[];
  watermark: boolean;
  style: QrStyle;
};

/** The printable QR card. Same markup on screen and in print. */
export function QrCard(p: CardProps) {
  if (p.template === "sticker15") return <Sticker15 {...p} />;
  const ink = inkOn(p.color);
  const wide = p.template === "screen";
  const square = p.template === "sticker";
  const logo = p.style.logo ? { src: p.logoUrl, initial: p.businessName.slice(0, 1) } : null;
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
        <div className="rounded-2xl p-2.5" style={{ background: p.style.bg ?? "#FFFFFF" }}>
          <QrImage
            text={p.url}
            style={p.style}
            logo={logo}
            className={wide ? "h-[180px] w-[180px]" : square ? "h-[190px] w-[190px]" : "h-[170px] w-[170px]"}
          />
        </div>
        {square && <span className="text-base font-bold">{p.ctaText}</span>}
        <span className="text-center text-[11px] leading-snug opacity-90">{p.methodNames.join(" · ")}</span>
        {p.verified && <span className="text-[11px] font-bold opacity-90">✓ تاجر موثّق</span>}
        {p.watermark && <span className="ltr font-num text-[10px] opacity-70">by QRPAY</span>}
      </div>
    </div>
  );
}

/** Where the code sits on the 10×15 sticker: 74 mm wide, centred, its middle 56% down the page
 *  (the same spot as a designer's print background with a «place QR here» box). */
export const STICKER15 = { wMm: 100, hMm: 150, qrMm: 74, qrCenterY: 0.56 };

/**
 * 10×15 cm print sticker. With an uploaded background the picture carries the text and only the code
 * is placed on it; otherwise a built-in design: SCAN TO PAY, the wallets, the code, and the shop's name.
 * Sizes are in container units (cqw), so print at 100 mm wide comes out the same as the preview.
 */
function Sticker15(p: CardProps) {
  const s = p.style;
  const logo = s.logo ? { src: p.logoUrl, initial: p.businessName.slice(0, 1) } : null;
  const qrW = (STICKER15.qrMm / STICKER15.wMm) * 100;
  const centreY = STICKER15.qrCenterY * 150;

  return (
    <div
      className="qr-card sticker15 relative mx-auto overflow-hidden rounded-[18px] shadow-[0_1px_0_#d5dbf5]"
      style={{ width: 300, aspectRatio: "100 / 150", containerType: "inline-size", background: s.paper, color: s.accent }}
    >
      {s.printBg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.printBg} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          <div className="absolute rounded-[5cqw] border-[0.8cqw]" style={{ inset: "4cqw", borderColor: s.accent }} />
          <div className="absolute rounded-[4cqw] border-[0.3cqw]" style={{ inset: "6cqw", borderColor: s.accent, opacity: 0.6 }} />
          <div className="ltr absolute inset-x-0 text-center font-display leading-[0.9]" style={{ top: "11cqw" }}>
            <span className="block text-[15cqw]">SCAN</span>
            <span className="block text-[9cqw]">TO PAY</span>
          </div>
          <div className="absolute inset-x-0 flex items-center justify-center gap-[1.5cqw] text-[3.6cqw] font-bold" style={{ top: "40cqw" }}>
            <span aria-hidden="true" className="inline-block h-[2.2cqw] w-[2.2cqw] rounded-full" style={{ background: "#E60000" }} />
            <span>{p.methodNames.join(" · ")}</span>
          </div>
          <Brackets size={qrW + 6} top={centreY} color={s.accent} />
          <div className="absolute inset-x-0 flex flex-col items-center gap-[1cqw] text-center" style={{ top: "128cqw" }}>
            <span className="text-[6cqw] font-bold leading-none">{p.ctaText || "امسح الكود وادفع"}</span>
            <span className="text-[3.4cqw] font-bold opacity-80">
              {p.businessName}
              {p.verified ? " · ✓ تاجر موثّق" : ""}
            </span>
            {p.watermark && <span className="ltr font-num text-[2.4cqw] opacity-60">by QRPAY</span>}
          </div>
        </>
      )}
      <div
        className="absolute rounded-[3cqw] p-[3cqw]"
        style={{
          width: `${qrW}cqw`,
          height: `${qrW}cqw`,
          left: `${(100 - qrW) / 2}cqw`,
          top: `${centreY - qrW / 2}cqw`,
          background: s.bg ?? "transparent",
        }}
      >
        <QrImage text={p.url} style={s} logo={logo} className="h-full w-full" />
      </div>
    </div>
  );
}

function Brackets({ size, top, color }: { size: number; top: number; color: string }) {
  const arm = "7cqw";
  const w = "0.9cqw";
  const box = { width: `${size}cqw`, height: `${size}cqw`, left: `${(100 - size) / 2}cqw`, top: `${top - size / 2}cqw` };
  const c = (b: React.CSSProperties) => (
    <span className="absolute" style={{ width: arm, height: arm, borderColor: color, borderStyle: "solid", borderWidth: 0, ...b }} />
  );
  return (
    <div aria-hidden="true" className="absolute" style={box}>
      {c({ top: 0, left: 0, borderTopWidth: w, borderLeftWidth: w, borderTopLeftRadius: "2cqw" })}
      {c({ top: 0, right: 0, borderTopWidth: w, borderRightWidth: w, borderTopRightRadius: "2cqw" })}
      {c({ bottom: 0, left: 0, borderBottomWidth: w, borderLeftWidth: w, borderBottomLeftRadius: "2cqw" })}
      {c({ bottom: 0, right: 0, borderBottomWidth: w, borderRightWidth: w, borderBottomRightRadius: "2cqw" })}
    </div>
  );
}
