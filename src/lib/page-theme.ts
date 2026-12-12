// How the merchant's payment page looks: colours, button shape and logo frame.
// The page background stays merchants.brand_color (also used on the printed card); the rest lives here.

export const BUTTON_SHAPES = ["pill", "rounded", "square"] as const;
export const LOGO_SHAPES = ["circle", "rounded", "square"] as const;
export const BACKGROUNDS = ["solid", "gradient", "dots"] as const;

export type ButtonShape = (typeof BUTTON_SHAPES)[number];
export type LogoShape = (typeof LOGO_SHAPES)[number];
export type BackgroundKind = (typeof BACKGROUNDS)[number];

export type PageTheme = {
  background: BackgroundKind;
  /** Second colour for the gradient background. */
  bg2: string;
  /** Colour of the opened wallet card (the one with the number). */
  accent: string;
  /** Colour of the main buttons (copy, open app). */
  button: string;
  shape: ButtonShape;
  logoShape: LogoShape;
  /** Show the city under the name. */
  showCity: boolean;
};

export const DEFAULT_PAGE_THEME: PageTheme = {
  background: "solid",
  bg2: "#1D3BFF",
  accent: "#FFD60A",
  button: "#0B1A8C",
  shape: "pill",
  logoShape: "circle",
  showCity: true,
};

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toUpperCase() : d);
const pick = <T extends string>(list: readonly T[], v: unknown, d: T): T => (list.includes(v as T) ? (v as T) : d);

export function normalizePageTheme(raw: unknown): PageTheme {
  const x = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_PAGE_THEME;
  return {
    background: pick(BACKGROUNDS, x.background, d.background),
    bg2: hex(x.bg2, d.bg2),
    accent: hex(x.accent, d.accent),
    button: hex(x.button, d.button),
    shape: pick(BUTTON_SHAPES, x.shape, d.shape),
    logoShape: pick(LOGO_SHAPES, x.logoShape, d.logoShape),
    showCity: typeof x.showCity === "boolean" ? x.showCity : d.showCity,
  };
}

/** CSS background for the page. */
export function pageBackground(brand: string, t: PageTheme) {
  if (t.background === "gradient") return `linear-gradient(160deg, ${brand} 0%, ${t.bg2} 100%)`;
  if (t.background === "dots")
    return `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.18) 1.5px, transparent 0) 0 0 / 22px 22px, ${brand}`;
  return brand;
}

/** Corner radius classes for buttons and pills, by shape. */
export const SHAPE_CLASS: Record<ButtonShape, { pill: string; card: string }> = {
  pill: { pill: "rounded-full", card: "rounded-[28px]" },
  rounded: { pill: "rounded-2xl", card: "rounded-[22px]" },
  square: { pill: "rounded-md", card: "rounded-lg" },
};

export const LOGO_CLASS: Record<LogoShape, string> = {
  circle: "rounded-full",
  rounded: "rounded-3xl",
  square: "rounded-md",
};
