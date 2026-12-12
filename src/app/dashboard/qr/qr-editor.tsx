"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveQrDesign, saveQrStyle, uploadPrintBackground, type UploadState } from "@/app/actions";
import { btn } from "@/components/brand";
import { QrCard, STICKER15, TEMPLATES, type QrTemplate } from "@/components/qr-card";
import { ColorRow } from "@/components/color-row";
import { Icon } from "@/components/ui";
import { contrast } from "@/lib/color";
import {
  DOT_STYLES,
  EYE_BALLS,
  EYE_FRAMES,
  QR_PRESETS,
  dotIconSvg,
  eyeIconSvg,
  normalizeQrStyle,
  renderQrSvg,
  type DotStyle,
  type EyeBall,
  type EyeFrame,
  type QrStyle,
} from "@/lib/qr-style";

const SWATCHES = [
  { name: "كحلي", hex: "#0B1A8C" },
  { name: "كوبالت", hex: "#1D3BFF" },
  { name: "أخضر", hex: "#0E7A4F" },
  { name: "توتي", hex: "#C2185B" },
  { name: "أسود", hex: "#151515" },
];

const DOT_NAMES: Record<DotStyle, string> = {
  square: "مربعات",
  rounded: "ناعمة",
  extra: "مدورة",
  dots: "نقط",
  classy: "شيك",
  "classy-rounded": "شيك ناعم",
};
const FRAME_NAMES: Record<EyeFrame, string> = { square: "مربع", rounded: "ناعم", extra: "مدور", circle: "دايرة", leaf: "ورقة" };
const BALL_NAMES: Record<EyeBall, string> = { square: "مربع", rounded: "ناعم", circle: "دايرة", leaf: "ورقة", diamond: "معيّن" };

type Props = {
  url: string;
  businessName: string;
  initialColor: string;
  initialCta: string;
  initialStyle: QrStyle;
  logoUrl: string | null;
  verified: boolean;
  methodNames: string[];
  watermark: boolean;
};

export function QrEditor(p: Props) {
  const [color, setColor] = useState(p.initialColor);
  const [cta, setCta] = useState(p.initialCta);
  const [style, setStyleRaw] = useState<QrStyle>(p.initialStyle);
  const [template, setTemplate] = useState<QrTemplate>("stand");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const first = useRef(true);
  const set = (patch: Partial<QrStyle>) => setStyleRaw((s) => normalizeQrStyle({ ...s, ...patch }));

  // Smart save: everything is stored a moment after the merchant stops changing it,
  // so the payment page and the dashboard match the printed card without a "save" button.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(async () => {
      const [a, b] = await Promise.all([saveQrStyle({ brand_color: color, cta_text: cta }), saveQrDesign(style)]);
      if (!a?.error && !b?.error) {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [color, cta, style]);

  const [bgState, bgAction, bgPending] = useActionState<UploadState, FormData>(async (prev, fd) => {
    const r = await uploadPrintBackground(prev, fd);
    if (r?.url) setStyleRaw((s) => normalizeQrStyle({ ...s, printBg: r.url }));
    return r;
  }, undefined);

  const lowContrast = contrast(style.fg, style.bg ?? "#FFFFFF") < 3 || (style.gradient !== "none" && contrast(style.fg2, style.bg ?? "#FFFFFF") < 3);

  async function run(name: string, fn: () => Promise<void>) {
    setBusy(name);
    try {
      await fn();
    } catch {
      /* nothing saved; the button simply becomes available again */
    } finally {
      setBusy(null);
    }
  }

  const logo = () => qrLogo(p.logoUrl, p.businessName);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div className="no-print flex items-center justify-between">
        <h1 className="font-display text-5xl">صمّم الـ QR</h1>
        <span role="status" className={`text-sm text-[#0a7a55] transition ${saved ? "opacity-100" : "opacity-0"}`}>
          اتحفظ ✓
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <section
          aria-label="معاينة"
          className="print-area flex items-start justify-center overflow-x-auto rounded-[26px] bg-white p-5 lg:sticky lg:top-4 lg:self-start"
        >
          <QrCard
            url={p.url}
            businessName={p.businessName}
            ctaText={cta}
            color={color}
            logoUrl={p.logoUrl}
            template={template}
            verified={p.verified}
            methodNames={p.methodNames}
            watermark={p.watermark}
            style={style}
          />
        </section>

        <div className="no-print flex flex-col gap-3">
          <Panel title="القالب">
            <div role="radiogroup" aria-label="القالب" className="grid grid-cols-4 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={template === t.id}
                  onClick={() => setTemplate(t.id)}
                  className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-xs font-bold transition ${
                    template === t.id ? "bg-night text-white" : "bg-cloud"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`rounded-[4px] border-2 ${template === t.id ? "border-white" : "border-night"}`}
                    style={{
                      width: t.id === "screen" ? 30 : t.id === "sticker" ? 20 : t.id === "sticker15" ? 15 : 16,
                      height: t.id === "screen" ? 18 : t.id === "sticker" ? 20 : 22,
                    }}
                  />
                  {t.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="أشكال جاهزة">
            <div className="grid grid-cols-6 gap-2">
              {QR_PRESETS.map((pr) => {
                const s = normalizeQrStyle({ ...style, ...pr.style });
                return (
                  <button
                    key={pr.name}
                    type="button"
                    onClick={() => set(pr.style)}
                    className="flex flex-col items-center gap-1 rounded-xl bg-cloud p-1.5 text-[10px] font-bold hover:ring-2 hover:ring-blue"
                  >
                    <span
                      aria-hidden="true"
                      className="block h-10 w-10 [&_svg]:h-full [&_svg]:w-full"
                      dangerouslySetInnerHTML={{ __html: renderQrSvg("QRPAY", { ...s, logo: false }, null, `pr${pr.name.length}${pr.style.dots}`) }}
                    />
                    {pr.name}
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title="شكل النقط">
            <Options
              label="شكل النقط"
              values={DOT_STYLES}
              current={style.dots}
              names={DOT_NAMES}
              icon={(v) => dotIconSvg(v)}
              onPick={(v) => set({ dots: v })}
            />
          </Panel>

          <Panel title="شكل العيون (المربعات اللي في الأركان)">
            <p className="text-xs font-bold text-muted">الإطار</p>
            <Options
              label="إطار العين"
              values={EYE_FRAMES}
              current={style.eyeFrame}
              names={FRAME_NAMES}
              icon={(v) => eyeIconSvg(v, null)}
              onPick={(v) => set({ eyeFrame: v })}
            />
            <p className="text-xs font-bold text-muted">النص</p>
            <Options
              label="نص العين"
              values={EYE_BALLS}
              current={style.eyeBall}
              names={BALL_NAMES}
              icon={(v) => eyeIconSvg(null, v)}
              onPick={(v) => set({ eyeBall: v })}
            />
          </Panel>

          <Panel title="ألوان الكود">
            <ColorRow label="لون النقط" value={style.fg} onChange={(v) => set({ fg: v })} />
            <div role="radiogroup" aria-label="التدرج" className="grid grid-cols-3 gap-2">
              {(
                [
                  ["none", "لون واحد"],
                  ["linear", "تدرج مايل"],
                  ["radial", "تدرج دايري"],
                ] as const
              ).map(([g, name]) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={style.gradient === g}
                  onClick={() => set({ gradient: g })}
                  className={`min-h-11 rounded-xl text-xs font-bold ${style.gradient === g ? "bg-night text-white" : "bg-cloud"}`}
                >
                  {name}
                </button>
              ))}
            </div>
            {style.gradient !== "none" && <ColorRow label="اللون التاني" value={style.fg2} onChange={(v) => set({ fg2: v })} />}
            <ToggleColor
              label="لون مختلف للعيون"
              value={style.eye}
              fallback={style.fg}
              onChange={(v) => set({ eye: v })}
            />
            <ToggleColor
              label="خلفية الكود"
              offLabel="شفافة"
              value={style.bg}
              fallback="#FFFFFF"
              onChange={(v) => set({ bg: v })}
            />
            {lowContrast && (
              <p role="alert" className="rounded-xl bg-warn-bg p-2 text-xs font-bold text-warn-ink">
                الفرق بين لون النقط والخلفية قليل، والكود ممكن مايتقراش. خلّي النقط غامقة على خلفية فاتحة.
              </p>
            )}
          </Panel>

          <Panel title="اللوجو والنص">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">
                شعارك في نص الكود
                {!p.logoUrl && <span className="block text-xs text-muted">مفيش شعار مرفوع، هيظهر أول حرف. ارفعه من الإعدادات.</span>}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={style.logo}
                aria-label="إظهار الشعار"
                onClick={() => set({ logo: !style.logo })}
                className={`relative h-8 w-14 shrink-0 rounded-full transition ${style.logo ? "bg-blue" : "bg-line"}`}
              >
                <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${style.logo ? "start-7" : "start-1"}`} />
              </button>
            </div>
            <div className="flex items-center gap-2">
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
            </div>
          </Panel>

          {template === "sticker15" ? (
            <Panel title="ستيكر 10×15">
              <ColorRow label="لون الورق" value={style.paper} onChange={(v) => set({ paper: v })} />
              <ColorRow label="لون الإطار والكلام" value={style.accent} onChange={(v) => set({ accent: v })} />
              <form action={bgAction} className="flex flex-col gap-2 rounded-xl bg-cloud p-3">
                <span className="text-sm font-bold">خلفية من تصميمك</span>
                <span className="text-xs text-muted">
                  صورة 10×15 (طولي). الكود هيتحط في النص بعرض 7.4 سم، ومركزه على بعد 8.4 سم من فوق.
                </span>
                <input name="background" type="file" accept="image/png,image/jpeg,image/webp" className="text-xs" />
                <div className="flex gap-2">
                  <button className={`${btn.secondary} min-h-11 flex-1`} disabled={bgPending}>
                    {bgPending ? "بنرفع…" : "ارفع الخلفية"}
                  </button>
                  {style.printBg && (
                    <button type="button" className={btn.danger} onClick={() => set({ printBg: null })}>
                      شيل الخلفية
                    </button>
                  )}
                </div>
                {bgState?.error && (
                  <p role="alert" className="text-xs text-danger">
                    {bgState.error}
                  </p>
                )}
              </form>
            </Panel>
          ) : (
            <Panel title="لون الكارت">
              <div role="radiogroup" aria-label="لون الكارت" className="flex items-center justify-between">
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
              <p className="text-xs text-muted">ده كمان لون خلفية صفحة الدفع.</p>
            </Panel>
          )}

          <button type="button" className={`${btn.primary} min-h-16 text-lg`} onClick={() => window.print()}>
            <Icon name="print" />
            اطبع / PDF
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={btn.secondary}
              disabled={!!busy}
              onClick={() => run("png", async () => save("qrpay-code.png", await qrPng(p.url, style, await logo(), 1200)))}
            >
              {busy === "png" ? "…" : "الكود PNG"}
            </button>
            <button
              type="button"
              className={btn.secondary}
              disabled={!!busy}
              onClick={() =>
                run("svg", async () => {
                  const svg = sized(renderQrSvg(p.url, style, await logo(), "qrg"), 1200);
                  save("qrpay-code.svg", URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })));
                })
              }
            >
              {busy === "svg" ? "…" : "الكود SVG"}
            </button>
          </div>
          {template === "sticker15" && (
            <button
              type="button"
              className={btn.sun}
              disabled={!!busy}
              onClick={() =>
                run("sticker", async () =>
                  save(
                    "qrpay-sticker-10x15.png",
                    await stickerPng({ url: p.url, style, logo: await logo(), cta, name: p.businessName, methods: p.methodNames, verified: p.verified, watermark: p.watermark }),
                  ),
                )
              }
            >
              {busy === "sticker" ? "بنجهز…" : "تحميل الستيكر كصورة (للطباعة أو الإرسال)"}
            </button>
          )}
          <p className="text-xs text-muted">جرّب الكود من موبايلك بعد أي تغيير في الشكل أو الألوان قبل ما تطبع كمية.</p>
        </div>
      </div>

      <style>{`@media print { body * { visibility: hidden; } .print-area, .print-area * { visibility: visible; } .print-area { position: absolute; inset: 0; background: #fff; padding: 0; } .qr-card { box-shadow: none !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } ${
        template === "sticker15"
          ? "@page { size: 100mm 150mm; margin: 0; } .print-area { display: block !important; } .qr-card.sticker15 { width: 100mm !important; border-radius: 0 !important; margin: 0 !important; }"
          : ""
      } }`}</style>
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

function Options<T extends string>({
  label,
  values,
  current,
  names,
  icon,
  onPick,
}: {
  label: string;
  values: readonly T[];
  current: T;
  names: Record<T, string>;
  icon: (v: T) => string;
  onPick: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-6 gap-2">
      {values.map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={current === v}
          aria-label={names[v]}
          title={names[v]}
          onClick={() => onPick(v)}
          className={`flex aspect-square items-center justify-center rounded-xl p-2 transition ${
            current === v ? "bg-white ring-2 ring-blue" : "bg-cloud hover:ring-2 hover:ring-line"
          }`}
        >
          <span aria-hidden="true" className="block h-full w-full [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: icon(v) }} />
        </button>
      ))}
    </div>
  );
}


function ToggleColor({
  label,
  offLabel,
  value,
  fallback,
  onChange,
}: {
  label: string;
  offLabel?: string;
  value: string | null;
  fallback: string;
  onChange: (v: string | null) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm">{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={value !== null}
          aria-label={label}
          onClick={() => onChange(value === null ? fallback : null)}
          className={`min-h-9 rounded-lg px-3 text-xs font-bold ${value !== null ? "bg-night text-white" : "bg-cloud text-muted"}`}
        >
          {value !== null ? "مفعّل" : (offLabel ?? "زي النقط")}
        </button>
      </div>
      {value !== null && <ColorRow label="اللون" value={value} onChange={onChange} />}
    </div>
  );
}

// ───────────────────────── downloads ─────────────────────────

function save(name: string, href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  if (href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(href), 5000);
}

const sized = (svg: string, px: number) => svg.replace("<svg ", `<svg width="${px}" height="${px}" `);

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function toDataUrl(src: string) {
  const blob = await (await fetch(src)).blob();
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

/** The logo inlined as a data: URL, so downloaded files carry it with them. */
async function qrLogo(logoUrl: string | null, name: string) {
  if (!logoUrl) return { src: null, initial: name.slice(0, 1) };
  try {
    return { src: await toDataUrl(logoUrl), initial: name.slice(0, 1) };
  } catch {
    return { src: null, initial: name.slice(0, 1) };
  }
}

async function qrImage(url: string, style: QrStyle, logo: { src: string | null; initial: string }, px: number) {
  const svg = sized(renderQrSvg(url, style, logo, "qrg"), px);
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

async function qrPng(url: string, style: QrStyle, logo: { src: string | null; initial: string }, px: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  canvas.getContext("2d")!.drawImage(await qrImage(url, style, logo, px), 0, 0, px, px);
  return canvas.toDataURL("image/png");
}

/** The whole 10×15 sticker at 300 dpi (1181×1772), drawn to match the on-screen preview. */
async function stickerPng(o: {
  url: string;
  style: QrStyle;
  logo: { src: string | null; initial: string };
  cta: string;
  name: string;
  methods: string[];
  verified: boolean;
  watermark: boolean;
}) {
  const W = 1181;
  const H = 1772;
  const u = W / 100; // one container unit (1cqw)
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const s = o.style;
  await Promise.all([document.fonts.load(`${15 * u}px Lalezar`), document.fonts.load(`bold ${6 * u}px Alexandria`)]).catch(() => {});

  ctx.fillStyle = s.paper;
  ctx.fillRect(0, 0, W, H);
  const qrW = (STICKER15.qrMm / STICKER15.wMm) * W;
  const cy = STICKER15.qrCenterY * H;

  if (s.printBg) {
    const bg = await loadImage(s.printBg);
    const k = Math.max(W / bg.width, H / bg.height);
    ctx.drawImage(bg, (W - bg.width * k) / 2, (H - bg.height * k) / 2, bg.width * k, bg.height * k);
  } else {
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 0.8 * u;
    ctx.beginPath();
    ctx.roundRect(4.4 * u, 4.4 * u, W - 8.8 * u, H - 8.8 * u, 5 * u);
    ctx.stroke();
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 0.3 * u;
    ctx.beginPath();
    ctx.roundRect(6.15 * u, 6.15 * u, W - 12.3 * u, H - 12.3 * u, 4 * u);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = s.accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `${15 * u}px Lalezar, sans-serif`;
    ctx.fillText("SCAN", W / 2, 11 * u);
    ctx.font = `${9 * u}px Lalezar, sans-serif`;
    ctx.fillText("TO PAY", W / 2, 24.5 * u);

    ctx.font = `bold ${3.6 * u}px Alexandria, sans-serif`;
    ctx.direction = "rtl";
    const line = o.methods.join(" · ");
    const tw = ctx.measureText(line).width;
    ctx.textBaseline = "middle";
    ctx.fillText(line, W / 2 - 1.8 * u, 41.8 * u);
    ctx.fillStyle = "#E60000";
    ctx.beginPath();
    ctx.arc(W / 2 + tw / 2 + 0.2 * u, 41.8 * u, 1.1 * u, 0, Math.PI * 2);
    ctx.fill();

    // corner brackets
    const b = qrW + 6 * u;
    const bx = (W - b) / 2;
    const by = cy - b / 2;
    const arm = 7 * u;
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 0.9 * u;
    ctx.lineCap = "round";
    const off = 0.45 * u;
    for (const [x, y, dx, dy] of [
      [bx + off, by + off, 1, 1],
      [bx + b - off, by + off, -1, 1],
      [bx + off, by + b - off, 1, -1],
      [bx + b - off, by + b - off, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * arm);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * arm, y);
      ctx.stroke();
    }

    ctx.fillStyle = s.accent;
    ctx.textBaseline = "top";
    ctx.font = `bold ${6 * u}px Alexandria, sans-serif`;
    ctx.fillText(o.cta || "امسح الكود وادفع", W / 2, 128 * u);
    ctx.globalAlpha = 0.8;
    ctx.font = `bold ${3.4 * u}px Alexandria, sans-serif`;
    ctx.fillText(o.name + (o.verified ? " · ✓ تاجر موثّق" : ""), W / 2, 135.5 * u);
    if (o.watermark) {
      ctx.globalAlpha = 0.6;
      ctx.direction = "ltr";
      ctx.font = `${2.4 * u}px Alexandria, sans-serif`;
      ctx.fillText("by QRPAY", W / 2, 140.5 * u);
    }
    ctx.globalAlpha = 1;
  }

  const x = (W - qrW) / 2;
  const y = cy - qrW / 2;
  if (s.bg) {
    ctx.fillStyle = s.bg;
    ctx.beginPath();
    ctx.roundRect(x, y, qrW, qrW, 3 * u);
    ctx.fill();
  }
  const pad = 3 * u;
  ctx.drawImage(await qrImage(o.url, s, o.logo, Math.round(qrW - pad * 2)), x + pad, y + pad, qrW - pad * 2, qrW - pad * 2);
  return canvas.toDataURL("image/png");
}
