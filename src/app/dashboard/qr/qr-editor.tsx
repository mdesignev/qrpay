"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { saveQrStyle } from "@/app/actions";
import { btn } from "@/components/brand";
import { LOGO_SHARE, QrCard, TEMPLATES, type QrTemplate } from "@/components/qr-card";
import { Icon } from "@/components/ui";

const SWATCHES = [
  { name: "كحلي", hex: "#0B1A8C" },
  { name: "كوبالت", hex: "#1D3BFF" },
  { name: "أخضر", hex: "#0E7A4F" },
  { name: "توتي", hex: "#C2185B" },
  { name: "أسود", hex: "#151515" },
];

type Props = {
  url: string;
  businessName: string;
  initialColor: string;
  initialCta: string;
  logoUrl: string | null;
  verified: boolean;
  methodNames: string[];
  watermark: boolean;
};

export function QrEditor(p: Props) {
  const [color, setColor] = useState(p.initialColor);
  const [cta, setCta] = useState(p.initialCta);
  const [template, setTemplate] = useState<QrTemplate>("stand");
  const [showLogo, setShowLogo] = useState(true);
  const [saved, setSaved] = useState(false);
  const first = useRef(true);

  // Smart save: colour and text are stored a moment after the merchant stops changing them,
  // so the payment page matches the printed card without a "save" button.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(async () => {
      const r = await saveQrStyle({ brand_color: color, cta_text: cta });
      if (!r?.error) {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [color, cta]);

  async function downloadPng() {
    const size = 1024;
    const data = await QRCode.toDataURL(p.url, { errorCorrectionLevel: "H", margin: 2, width: size, color: { dark: "#0B1A8C" } });
    let out = data;
    if (showLogo) {
      try {
        out = await withCentreLogo(data, size, p.logoUrl, p.businessName.slice(0, 1));
      } catch {
        /* logo host refused cross-origin use: fall back to the plain code */
      }
    }
    const a = document.createElement("a");
    a.href = out;
    a.download = "qrpay-code.png";
    a.click();
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="no-print flex items-center justify-between">
        <h1 className="font-display text-5xl">الـ QR بتاعك</h1>
        <span role="status" className={`text-sm text-[#0a7a55] transition ${saved ? "opacity-100" : "opacity-0"}`}>
          اتحفظ ✓
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section aria-label="معاينة" className="print-area flex items-center justify-center overflow-x-auto rounded-[26px] bg-white p-5">
          <QrCard
            url={p.url}
            businessName={p.businessName}
            ctaText={cta}
            color={color}
            logoUrl={p.logoUrl}
            showLogo={showLogo}
            template={template}
            verified={p.verified}
            methodNames={p.methodNames}
            watermark={p.watermark}
          />
        </section>

        <div className="no-print flex flex-col gap-4">
          <div role="radiogroup" aria-label="القالب" className="grid grid-cols-3 gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={template === t.id}
                onClick={() => setTemplate(t.id)}
                className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl text-sm font-bold transition ${
                  template === t.id ? "bg-night text-white" : "bg-white"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`rounded-[4px] border-2 ${template === t.id ? "border-white" : "border-night"}`}
                  style={{ width: t.id === "screen" ? 30 : t.id === "sticker" ? 20 : 16, height: t.id === "screen" ? 18 : t.id === "sticker" ? 20 : 22 }}
                />
                {t.name}
              </button>
            ))}
          </div>

          <div role="radiogroup" aria-label="اللون" className="flex items-center justify-between rounded-2xl bg-white p-3">
            {SWATCHES.map((s) => {
              const on = color.toLowerCase() === s.hex.toLowerCase();
              return (
                <button
                  key={s.hex}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={s.name}
                  onClick={() => setColor(s.hex)}
                  className="h-11 w-11 rounded-full border border-line"
                  style={{ background: s.hex, boxShadow: on ? "0 0 0 3px #fff, 0 0 0 5px #2346FF" : undefined }}
                />
              );
            })}
            <label className="relative h-11 w-11 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-muted" title="لون مخصوص">
              <span className="sr-only">لون مخصوص</span>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
              <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-muted">
                <Icon name="plus" size={18} />
              </span>
            </label>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-white p-2 ps-4">
            <label htmlFor="cta" className="shrink-0 text-sm text-muted">
              النص
            </label>
            <input
              id="cta"
              value={cta}
              maxLength={40}
              onChange={(e) => setCta(e.target.value)}
              className="min-h-11 w-full rounded-xl bg-cloud px-3 font-bold focus:outline-none focus:ring-2 focus:ring-blue"
            />
            <button
              type="button"
              role="switch"
              aria-checked={showLogo}
              aria-label="إظهار الشعار"
              onClick={() => setShowLogo((v) => !v)}
              className={`min-h-11 shrink-0 rounded-xl px-3 text-sm font-bold ${showLogo ? "bg-night text-white" : "bg-cloud text-muted"}`}
            >
              شعار
            </button>
          </div>

          <button type="button" className={`${btn.primary} min-h-16 text-lg`} onClick={() => window.print()}>
            <Icon name="print" />
            اطبع / PDF
          </button>
          <button type="button" className={btn.ghost} onClick={downloadPng}>
            تحميل الكود لوحده (PNG)
          </button>
        </div>
      </div>

      <style>{`@media print { body * { visibility: hidden; } .print-area, .print-area * { visibility: visible; } .print-area { position: absolute; inset: 0; background: #fff; padding: 0; } .qr-card { box-shadow: none !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
    </div>
  );
}

function loadImage(src: string, cors: boolean) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draws the merchant logo (or initial) on a white plate in the QR centre, same proportions as on screen. */
async function withCentreLogo(qrData: string, size: number, logoUrl: string | null, initial: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(await loadImage(qrData, false), 0, 0, size, size);

  const plate = Math.round(size * LOGO_SHARE);
  const x = (size - plate) / 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(x, x, plate, plate, plate * 0.18);
  ctx.fill();

  const pad = plate * 0.1;
  const inner = plate - pad * 2;
  if (logoUrl) {
    const logo = await loadImage(logoUrl, true);
    const k = Math.min(inner / logo.width, inner / logo.height);
    const w = logo.width * k;
    const h = logo.height * k;
    ctx.drawImage(logo, (size - w) / 2, (size - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#FFD60A";
    ctx.beginPath();
    ctx.roundRect(x + pad, x + pad, inner, inner, inner * 0.14);
    ctx.fill();
    ctx.fillStyle = "#0B1A8C";
    ctx.font = `${Math.round(inner * 0.62)}px Lalezar, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initial, size / 2, size / 2 + inner * 0.06);
  }
  return canvas.toDataURL("image/png");
}
