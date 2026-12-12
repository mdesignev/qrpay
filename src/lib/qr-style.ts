import QRCode from "qrcode";

// The merchant's QR design: dot and eye shapes, colours, logo and print frame.
// Shared by the dashboard designer, the printable card and the PNG/SVG downloads, so all three match.

export const DOT_STYLES = ["square", "rounded", "extra", "dots", "classy", "classy-rounded"] as const;
export const EYE_FRAMES = ["square", "rounded", "extra", "circle", "leaf"] as const;
export const EYE_BALLS = ["square", "rounded", "circle", "leaf", "diamond"] as const;
export const GRADIENTS = ["none", "linear", "radial"] as const;

export type DotStyle = (typeof DOT_STYLES)[number];
export type EyeFrame = (typeof EYE_FRAMES)[number];
export type EyeBall = (typeof EYE_BALLS)[number];
export type Gradient = (typeof GRADIENTS)[number];

export type QrStyle = {
  dots: DotStyle;
  eyeFrame: EyeFrame;
  eyeBall: EyeBall;
  /** Main colour of the modules. */
  fg: string;
  /** Second gradient colour (used when gradient isn't "none"). */
  fg2: string;
  gradient: Gradient;
  /** Own colour for the three corner eyes; null = same as the dots. */
  eye: string | null;
  /** Background behind the code; null = transparent. */
  bg: string | null;
  logo: boolean;
  /** Print sticker: paper and frame colours, and an optional uploaded background image. */
  paper: string;
  accent: string;
  printBg: string | null;
};

export const DEFAULT_QR_STYLE: QrStyle = {
  dots: "rounded",
  eyeFrame: "rounded",
  eyeBall: "rounded",
  fg: "#0B1A8C",
  fg2: "#1D3BFF",
  gradient: "none",
  eye: null,
  bg: "#FFFFFF",
  logo: true,
  paper: "#F5E9CF",
  accent: "#B49155",
  printBg: null,
};

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toUpperCase() : d);
const hexOrNull = (v: unknown) => (typeof v === "string" && HEX.test(v) ? v.toUpperCase() : null);
const pick = <T extends string>(list: readonly T[], v: unknown, d: T): T => (list.includes(v as T) ? (v as T) : d);

/** Only images we stored ourselves can be a print background (our own /files/ path). */
export function safeImagePath(v: unknown): string | null {
  return typeof v === "string" && /^\/files\/logos\/[A-Za-z0-9._\/-]{1,200}$/.test(v) && !v.includes("..") ? v : null;
}

/** Turns anything (stored JSON, form input) into a valid style, falling back to defaults field by field. */
export function normalizeQrStyle(raw: unknown): QrStyle {
  const x = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_QR_STYLE;
  return {
    dots: pick(DOT_STYLES, x.dots, d.dots),
    eyeFrame: pick(EYE_FRAMES, x.eyeFrame, d.eyeFrame),
    eyeBall: pick(EYE_BALLS, x.eyeBall, d.eyeBall),
    fg: hex(x.fg, d.fg),
    fg2: hex(x.fg2, d.fg2),
    gradient: pick(GRADIENTS, x.gradient, d.gradient),
    eye: hexOrNull(x.eye),
    bg: x.bg === null ? null : hex(x.bg, d.bg!),
    logo: typeof x.logo === "boolean" ? x.logo : d.logo,
    paper: hex(x.paper, d.paper),
    accent: hex(x.accent, d.accent),
    printBg: safeImagePath(x.printBg),
  };
}

/** Ready-made looks, like the presets in online QR designers. */
export const QR_PRESETS: { name: string; style: Partial<QrStyle> }[] = [
  { name: "كلاسيك", style: { dots: "square", eyeFrame: "square", eyeBall: "square", gradient: "none", fg: "#111111", eye: null } },
  { name: "ناعم", style: { dots: "rounded", eyeFrame: "rounded", eyeBall: "rounded", gradient: "none", fg: "#0B1A8C", eye: null } },
  { name: "نقط", style: { dots: "dots", eyeFrame: "circle", eyeBall: "circle", gradient: "none", fg: "#151515", eye: "#E60000" } },
  { name: "شيك", style: { dots: "classy-rounded", eyeFrame: "leaf", eyeBall: "leaf", gradient: "linear", fg: "#0B1A8C", fg2: "#1D3BFF", eye: null } },
  { name: "قهوة", style: { dots: "extra", eyeFrame: "extra", eyeBall: "rounded", gradient: "none", fg: "#3B2A1A", eye: "#B49155" } },
  { name: "ألوان", style: { dots: "dots", eyeFrame: "rounded", eyeBall: "circle", gradient: "radial", fg: "#C2185B", fg2: "#1D3BFF", eye: null } },
];

/** Share of the code's width the centre logo plate takes. With error correction H (≈30% recoverable)
 *  a 22%-wide plate stays well inside what scanners can rebuild, and never touches the corner eyes. */
export const LOGO_SHARE = 0.22;
const MARGIN = 2;

type Grid = { n: number; on: (r: number, c: number) => boolean };

function grid(text: string): Grid {
  const q = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = q.modules.size;
  const data = q.modules.data;
  return { n, on: (r, c) => r >= 0 && c >= 0 && r < n && c < n && !!data[r * n + c] };
}

const inEye = (n: number, r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

/** Rounded rectangle path with its own radius per corner (tl, tr, br, bl). */
function roundRect(x: number, y: number, w: number, h: number, [tl, tr, br, bl]: number[]) {
  const f = (v: number) => +v.toFixed(3);
  return (
    `M${f(x + tl)} ${f(y)}H${f(x + w - tr)}` +
    (tr ? `A${tr} ${tr} 0 0 1 ${f(x + w)} ${f(y + tr)}` : "") +
    `V${f(y + h - br)}` +
    (br ? `A${br} ${br} 0 0 1 ${f(x + w - br)} ${f(y + h)}` : "") +
    `H${f(x + bl)}` +
    (bl ? `A${bl} ${bl} 0 0 1 ${f(x)} ${f(y + h - bl)}` : "") +
    `V${f(y + tl)}` +
    (tl ? `A${tl} ${tl} 0 0 1 ${f(x + tl)} ${f(y)}` : "") +
    "Z"
  );
}

function circle(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
}

function dotPath(style: DotStyle, g: Grid, r: number, c: number) {
  const x = c + MARGIN;
  const y = r + MARGIN;
  if (style === "square") return `M${x} ${y}h1v1h-1Z`;
  if (style === "dots") return circle(x + 0.5, y + 0.5, 0.5);
  const up = g.on(r - 1, c);
  const down = g.on(r + 1, c);
  const left = g.on(r, c - 1);
  const right = g.on(r, c + 1);
  // A corner is rounded only where the module has no neighbour on either side, so runs stay joined.
  const k = style === "extra" ? 0.5 : style === "rounded" ? 0.32 : 0.5;
  const tl = !up && !left ? k : 0;
  const tr = !up && !right ? k : 0;
  const br = !down && !right ? k : 0;
  const bl = !down && !left ? k : 0;
  if (style === "classy") return roundRect(x, y, 1, 1, [tl, 0, br, 0]);
  if (style === "classy-rounded") return roundRect(x, y, 1, 1, [tl ? 0.5 : 0, tr ? 0.2 : 0, br ? 0.5 : 0, bl ? 0.2 : 0]);
  return roundRect(x, y, 1, 1, [tl, tr, br, bl]);
}

function framePath(style: EyeFrame, x: number, y: number) {
  // Outer 7×7 ring, 1 module thick, drawn as outer shape minus inner shape (even-odd).
  switch (style) {
    case "square":
      return roundRect(x, y, 7, 7, [0, 0, 0, 0]) + roundRect(x + 1, y + 1, 5, 5, [0, 0, 0, 0]);
    case "rounded":
      return roundRect(x, y, 7, 7, [1.6, 1.6, 1.6, 1.6]) + roundRect(x + 1, y + 1, 5, 5, [0.8, 0.8, 0.8, 0.8]);
    case "extra":
      return roundRect(x, y, 7, 7, [2.6, 2.6, 2.6, 2.6]) + roundRect(x + 1, y + 1, 5, 5, [1.7, 1.7, 1.7, 1.7]);
    case "circle":
      // A full circle loses the corners scanners look for, so this is a near-circle (squircle) ring.
      return roundRect(x, y, 7, 7, [3, 3, 3, 3]) + roundRect(x + 1, y + 1, 5, 5, [2.1, 2.1, 2.1, 2.1]);
    case "leaf":
      return roundRect(x, y, 7, 7, [2.4, 0.3, 2.4, 0.3]) + roundRect(x + 1, y + 1, 5, 5, [1.5, 0, 1.5, 0]);
  }
}

function ballPath(style: EyeBall, x: number, y: number) {
  const bx = x + 2;
  const by = y + 2;
  switch (style) {
    case "square":
      return roundRect(bx, by, 3, 3, [0, 0, 0, 0]);
    case "rounded":
      return roundRect(bx, by, 3, 3, [0.9, 0.9, 0.9, 0.9]);
    case "circle":
      return circle(bx + 1.5, by + 1.5, 1.5);
    case "leaf":
      return roundRect(bx, by, 3, 3, [1.4, 0, 1.4, 0]);
    case "diamond":
      // Slightly larger than the 3×3 ball, so scanners still find enough dark area in the middle.
      return `M${bx + 1.5} ${by - 0.6}L${bx + 3.6} ${by + 1.5}L${bx + 1.5} ${by + 3.6}L${bx - 0.6} ${by + 1.5}Z`;
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/**
 * The full QR as a self-contained SVG string.
 * `logo` is an image URL (or data: URL) for the centre plate, or a single letter; null leaves the code plain.
 * `uid` names the gradient, so several codes on one page don't share it.
 */
export function renderQrSvg(
  text: string,
  style: QrStyle,
  logo: { src: string | null; initial: string } | null = null,
  uid = "qrg",
) {
  const g = grid(text);
  const n = g.n;
  const size = n + MARGIN * 2;
  const plate = style.logo && logo ? Math.ceil(n * LOGO_SHARE) | 1 : 0; // odd, so it sits on the centre module
  const p0 = (n - plate) / 2;
  const inPlate = (r: number, c: number) => plate > 0 && r >= p0 - 0.5 && r < p0 + plate + 0.5 && c >= p0 - 0.5 && c < p0 + plate + 0.5;

  let dots = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!g.on(r, c) || inEye(n, r, c) || inPlate(r, c)) continue;
      dots += dotPath(style.dots, g, r, c);
    }
  }

  const corners = [
    [MARGIN, MARGIN],
    [MARGIN + n - 7, MARGIN],
    [MARGIN, MARGIN + n - 7],
  ];
  // Mirror the leaf shapes so each eye points to the centre of the code, as designers do.
  const eyeTransform = (i: number, x: number, y: number) => {
    if (i === 0) return "";
    const cx = x + 3.5;
    const cy = y + 3.5;
    return i === 1 ? ` transform="translate(${cx * 2} 0) scale(-1 1)"` : ` transform="translate(0 ${cy * 2}) scale(1 -1)"`;
  };
  const eyes = corners
    .map(([x, y], i) => `<g${eyeTransform(i, x, y)}><path fill-rule="evenodd" d="${framePath(style.eyeFrame, x, y)}"/><path d="${ballPath(style.eyeBall, x, y)}"/></g>`)
    .join("");

  const fill = style.gradient === "none" ? style.fg : `url(#${uid})`;
  const grad =
    style.gradient === "linear"
      ? `<linearGradient id="${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}"><stop offset="0" stop-color="${style.fg}"/><stop offset="1" stop-color="${style.fg2}"/></linearGradient>`
      : style.gradient === "radial"
        ? `<radialGradient id="${uid}" gradientUnits="userSpaceOnUse" cx="${size / 2}" cy="${size / 2}" r="${size * 0.7}"><stop offset="0" stop-color="${style.fg}"/><stop offset="1" stop-color="${style.fg2}"/></radialGradient>`
        : "";

  let centre = "";
  if (plate) {
    const pw = n * LOGO_SHARE;
    const px = MARGIN + (n - pw) / 2;
    centre = `<rect x="${px}" y="${px}" width="${pw}" height="${pw}" rx="${pw * 0.18}" fill="#FFFFFF"/>`;
    const pad = pw * 0.1;
    const inner = pw - pad * 2;
    if (logo!.src) {
      centre += `<image href="${esc(logo!.src)}" x="${px + pad}" y="${px + pad}" width="${inner}" height="${inner}" preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      centre +=
        `<rect x="${px + pad}" y="${px + pad}" width="${inner}" height="${inner}" rx="${inner * 0.14}" fill="#FFD60A"/>` +
        `<text x="${MARGIN + n / 2}" y="${MARGIN + n / 2 + inner * 0.06}" font-family="Lalezar, sans-serif" font-size="${inner * 0.62}" fill="#0B1A8C" text-anchor="middle" dominant-baseline="middle">${esc(logo!.initial)}</text>`;
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="geometricPrecision">` +
    (grad ? `<defs>${grad}</defs>` : "") +
    (style.bg ? `<rect width="${size}" height="${size}" fill="${style.bg}"/>` : "") +
    `<path fill="${fill}" d="${dots}"/>` +
    `<g fill="${style.eye ?? fill}">${eyes}</g>` +
    centre +
    `</svg>`
  );
}

// Small pictures for the designer's option buttons.
const SAMPLE = ["11010", "10111", "01101", "11100", "10011"];

export function dotIconSvg(style: DotStyle, color = "#0B1A8C") {
  const g: Grid = { n: 5, on: (r, c) => SAMPLE[r]?.[c] === "1" };
  let d = "";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (g.on(r, c)) d += dotPath(style, g, r, c);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 1 7 7"><path fill="${color}" d="${d}"/></svg>`;
}

export function eyeIconSvg(frame: EyeFrame | null, ball: EyeBall | null, color = "#0B1A8C") {
  const f = frame ? `<path fill-rule="evenodd" fill="${color}" d="${framePath(frame, 1, 1)}"/>` : "";
  const b = ball ? `<path fill="${color}" d="${ballPath(ball, 1, 1)}"/>` : "";
  const ghost = !frame ? `<path fill-rule="evenodd" fill="${color}" opacity=".18" d="${framePath("square", 1, 1)}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9">${ghost}${f}${b}</svg>`;
}
