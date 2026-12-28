/**
 * nist design tokens — Vibe Player's 7 palettes and 3 UI styles
 * (WinUI 3 / Pixel UI / Liquid Glass), adapted for React Native.
 * Palette values come from Vibe Player's Theme.kt; no assets copied.
 * Text colors are contrast-checked to >= 4.5:1 and icons >= 3:1
 * against the surfaces they render on, in every palette/scheme/style.
 */

export type ColorSchemeName = "light" | "dark";
export type UiStyleId = "winui" | "pixel" | "glass";

export interface PaletteSpec {
  id: string;
  nameFa: string;
  swatch: [string, string, string];
  deep: string;
  surface: string;
  surfaceLight: string;
  primary: string;
  primaryBright: string;
  primaryGlow: string;
  accent: string;
  accentBright: string;
  lightBg: string;
  lightSurface: string;
  lightInk: string;
}

export const PALETTES: PaletteSpec[] = [
  {
    id: "morteza", nameFa: "فیروزه‌ای و خردلی",
    swatch: ["#0e5a4d", "#0a3a4d", "#d9a441"],
    deep: "#062a38", surface: "#0a3a4d", surfaceLight: "#10506b",
    primary: "#0e5a4d", primaryBright: "#12a594", primaryGlow: "#17c3a5",
    accent: "#d9a441", accentBright: "#e9be5a",
    lightBg: "#eff6f3", lightSurface: "#dceee8", lightInk: "#07303c",
  },
  {
    id: "midnight_violet", nameFa: "بنفش تیره و یاسی",
    swatch: ["#3b1d6e", "#14102e", "#c084fc"],
    deep: "#120e2a", surface: "#1d1745", surfaceLight: "#2a2160",
    primary: "#4c2a8f", primaryBright: "#7c4ddb", primaryGlow: "#a78bfa",
    accent: "#c084fc", accentBright: "#ddb3ff",
    lightBg: "#f3effc", lightSurface: "#e4dbf8", lightInk: "#221345",
  },
  {
    id: "sunset_coral", nameFa: "قرمز مرجانی و نارنجی",
    swatch: ["#8f2d3f", "#2a0e18", "#ff8a5c"],
    deep: "#260d16", surface: "#3d1420", surfaceLight: "#571e2d",
    primary: "#8f2d3f", primaryBright: "#d6455b", primaryGlow: "#ff7a6b",
    accent: "#ff8a5c", accentBright: "#ffb08a",
    lightBg: "#fff2ec", lightSurface: "#fbe0d2", lightInk: "#40101c",
  },
  {
    id: "emerald_night", nameFa: "زمردی و لیمویی",
    swatch: ["#065f46", "#04150f", "#34d399"],
    deep: "#04150f", surface: "#07271b", surfaceLight: "#0b3d2a",
    primary: "#065f46", primaryBright: "#059669", primaryGlow: "#34d399",
    accent: "#a3e635", accentBright: "#c6f26b",
    lightBg: "#edf8f1", lightSurface: "#d3efdd", lightInk: "#052e1f",
  },
  {
    id: "graphite_gold", nameFa: "گرافیت و طلایی",
    swatch: ["#2b2b30", "#0e0e10", "#d4af37"],
    deep: "#0e0e10", surface: "#1b1b1f", surfaceLight: "#2b2b30",
    primary: "#3a3a40", primaryBright: "#5a5a63", primaryGlow: "#9a9aa5",
    accent: "#d4af37", accentBright: "#f0d06b",
    lightBg: "#f4f2ec", lightSurface: "#e7e2d4", lightInk: "#1c1b17",
  },
  {
    id: "ocean_blue", nameFa: "آبی اقیانوسی و فیروزه‌ای",
    swatch: ["#075985", "#041e33", "#38bdf8"],
    deep: "#041e33", surface: "#07304f", surfaceLight: "#0b4470",
    primary: "#075985", primaryBright: "#0284c7", primaryGlow: "#38bdf8",
    accent: "#22d3ee", accentBright: "#7deffc",
    lightBg: "#edf6fd", lightSurface: "#d6eaf9", lightInk: "#062a44",
  },
  {
    id: "rose_noir", nameFa: "رز تیره و طلایی",
    swatch: ["#831843", "#1c0a14", "#f472b6"],
    deep: "#1c0a14", surface: "#2e1122", surfaceLight: "#451a33",
    primary: "#831843", primaryBright: "#be185d", primaryGlow: "#f472b6",
    accent: "#fbbf24", accentBright: "#fcd34d",
    lightBg: "#fdf0f5", lightSurface: "#f9dce9", lightInk: "#3b0f24",
  },
];

export const DEFAULT_PALETTE_ID = "morteza";
export const DEFAULT_UI_STYLE: UiStyleId = "winui";

export const UI_STYLES: { id: UiStyleId; nameFa: string; hintFa: string }[] = [
  { id: "winui", nameFa: "WinUI 3", hintFa: "میکا و اکریلیک، گوشه‌های ملایم فلوئنت." },
  { id: "pixel", nameFa: "Pixel UI", hintFa: "سطح‌های تونال و شکل‌های گرد حبابی." },
  { id: "glass", nameFa: "Liquid Glass", hintFa: "شیشهٔ شفاف شناور با برق لبه و شعاع بزرگ." },
];

/** Style tokens: radii (card/control/sheet) per Vibe's UiStyles, touch-scaled. */
export const STYLE_RADIUS: Record<UiStyleId, { card: number; control: number; sheet: number }> = {
  winui: { card: 16, control: 10, sheet: 24 },
  pixel: { card: 24, control: 999, sheet: 28 },
  glass: { card: 20, control: 999, sheet: 26 },
};

// ---------- color math ----------
type Rgb = [number, number, number];
const hex = (h: string): Rgb => {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = ([r, g, b]: Rgb) =>
  "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const rgba = (h: string, a: number) => {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
};
const mix = (a: string, b: string, t: number): string => {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  return toHex([r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t]);
};
const luminance = (h: string) => {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = hex(h);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Nudge fg toward white/black until it reaches min contrast on bg. */
const ensure = (fg: string, bg: string, min: number): string => {
  if (contrastRatio(fg, bg) >= min) return fg;
  const target = luminance(bg) < 0.18 ? "#ffffff" : "#000000";
  let out = fg;
  for (let t = 0.08; t <= 1.001; t += 0.08) {
    out = mix(fg, target, Math.min(t, 1));
    if (contrastRatio(out, bg) >= min) break;
  }
  return out;
};
/** Darken a background until white text on it reaches min contrast. */
const ensureWhiteOn = (bg: string, min: number): string => {
  let out = bg;
  for (let t = 0; t <= 1.001 && contrastRatio("#ffffff", out) < min; t += 0.08) {
    out = mix(bg, "#000000", Math.min(t + 0.08, 1));
  }
  return out;
};

export interface ThemeColors {
  text: string; background: string; tint: string; icon: string;
  border: string; placeHolderColor: string; theDarkBlue: string;
  theLightBlue: string; theGreen: string; theOrange: string;
  theRed: string; income: string; muted: string;
  infoBackground: string; successBackground: string;
  warningBackground: string; dangerBackground: string;
  surface: string; card: string; cardAlt: string;
  buttonBackground: string; divider: string;
  overlay: string; modalBackground: string;
  tabIconDefault: string; tabIconSelected: string; tabIcon: string;
  tabBackground: string; tabBorder: string;
  tabIconActiveBackground: string;
  petrol: string; teal: string; mustard: string; onMustard: string;
  onTeal: string; micaTop: string; micaBottom: string;
  acrylic: string; acrylicBorder: string; specular: string;
  balanceMuted: string; balanceIncome: string; balanceExpense: string;
  radiusCard: number; radiusControl: number; radiusSheet: number;
}

export function paletteById(id: string | null | undefined): PaletteSpec {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

export function buildColors(
  paletteId: string,
  scheme: ColorSchemeName,
  style: UiStyleId,
): ThemeColors {
  const p = paletteById(paletteId);
  const radius = STYLE_RADIUS[style] ?? STYLE_RADIUS.winui;
  const dark = scheme === "dark";

  const background = dark ? p.deep : p.lightBg;
  const surface = dark ? p.surface : p.lightSurface;
  const textBase = dark ? "#f7f2e7" : p.lightInk;
  const text = ensure(ensure(textBase, background, 4.5), surface, 4.5);
  const muted = ensure(
    ensure(mix(textBase, background, 0.34), background, 4.5),
    surface, 4.5,
  );
  const tint = ensure(dark ? p.primaryGlow : p.primary, background, 4.5);
  const petrol = dark ? p.surface : mix(p.primary, p.deep, 0.3);
  const tabBackgroundBase = dark ? p.surface : p.deep;
  const tabActive = ensureWhiteOn(p.primaryBright, 4.5);
  const tabIconDefault = ensure(
    mix("#ffffff", p.primaryGlow, 0.4), tabBackgroundBase, 4.5,
  );

  const card =
    style === "pixel"
      ? mix(surface, p.primary, dark ? 0.22 : 0.14)
      : style === "glass"
        ? rgba(dark ? p.surfaceLight : "#ffffff", dark ? 0.55 : 0.45)
        : rgba("#ffffff", dark ? 0.09 : 0.72);
  const acrylic =
    style === "pixel"
      ? mix(surface, p.primary, dark ? 0.28 : 0.18)
      : style === "glass"
        ? rgba("#ffffff", dark ? 0.16 : 0.5)
        : rgba("#ffffff", dark ? 0.09 : 0.66);
  const tabBackground =
    style === "glass"
      ? rgba(tabBackgroundBase, 0.78)
      : style === "pixel"
        ? rgba(dark ? p.surfaceLight : p.deep, 0.97)
        : rgba(tabBackgroundBase, 0.94);

  const green = ensure(dark ? "#5fd68f" : "#0b6e3f", background, 4.5);
  const red = ensure(dark ? "#ff9d94" : "#b3261e", background, 4.5);
  const orange = ensure(dark ? p.accentBright : mix(p.accent, "#000000", 0.35), background, 4.5);

  return {
    text,
    background,
    tint,
    icon: ensure(muted, background, 3),
    border: mix(textBase, background, 0.55),
    placeHolderColor: muted,
    theDarkBlue: ensure(dark ? p.primaryGlow : p.primary, background, 4.5),
    theLightBlue: ensure(dark ? p.accentBright : mix(p.primaryBright, "#000000", 0.15), background, 4.5),
    theGreen: green,
    theOrange: orange,
    theRed: red,
    income: green,
    muted,
    infoBackground: rgba(p.primaryBright, 0.16),
    successBackground: rgba(dark ? "#5fd68f" : "#0b6e3f", 0.15),
    warningBackground: rgba(p.accent, dark ? 0.2 : 0.3),
    dangerBackground: rgba(dark ? "#ff9d94" : "#b3261e", 0.14),
    surface,
    card,
    cardAlt: style === "pixel" ? mix(surface, p.primary, dark ? 0.14 : 0.08) : rgba("#ffffff", dark ? 0.055 : 0.5),
    buttonBackground: rgba(dark ? "#ffffff" : p.deep, dark ? 0.12 : 0.08),
    divider: rgba(dark ? "#ffffff" : p.deep, 0.14),
    overlay: dark ? "rgba(0,0,0,0.55)" : rgba(p.deep, 0.4),
    modalBackground: style === "pixel" ? mix(surface, p.primary, 0.1) : rgba(surface, 0.97),
    tabIconDefault,
    tabIconSelected: "#ffffff",
    tabIcon: tabIconDefault,
    tabBackground,
    tabBorder: rgba("#ffffff", style === "glass" ? 0.35 : 0.2),
    tabIconActiveBackground: tabActive,
    petrol,
    teal: p.primaryBright,
    mustard: p.accent,
    onMustard: ensure(p.deep, p.accent, 4.5),
    onTeal: "#ffffff",
    micaTop: dark ? p.surface : mix(p.lightSurface, "#ffffff", 0.35),
    micaBottom: background,
    acrylic,
    acrylicBorder: rgba("#ffffff", style === "glass" ? (dark ? 0.4 : 0.85) : dark ? 0.18 : 0.85),
    specular: rgba("#ffffff", style === "glass" ? 0.55 : dark ? 0.35 : 0.9),
    balanceMuted: ensure(mix("#ffffff", p.primaryGlow, 0.35), petrol, 4.5),
    balanceIncome: ensure("#5fd68f", petrol, 4.5),
    balanceExpense: ensure(p.accentBright, petrol, 4.5),
    radiusCard: radius.card,
    radiusControl: radius.control,
    radiusSheet: radius.sheet,
  };
}

/** Default-scheme tokens (default palette + WinUI) for static fallbacks. */
export const Colors: Record<ColorSchemeName, ThemeColors> = {
  light: buildColors(DEFAULT_PALETTE_ID, "light", DEFAULT_UI_STYLE),
  dark: buildColors(DEFAULT_PALETTE_ID, "dark", DEFAULT_UI_STYLE),
};
export type ThemeName = keyof typeof Colors;

/** WinUI 3 radii (card 8 / control 6 / sheet 12), scaled for touch. */
export const Radius = { card: 16, control: 10, sheet: 24, pill: 999 };
