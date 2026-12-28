/**
 * nist WinUI 3 design tokens — Mica/Acrylic, teal/petrol/mustard.
 * Text colors target >= 4.5:1 contrast on their surfaces.
 */
const light = {
  text: "#10201d", background: "#e9f1ee", tint: "#0b6e63", icon: "#3d5a55",
  border: "#0d2f33", placeHolderColor: "#47635e", theDarkBlue: "#0d4f57",
  theLightBlue: "#0b7a8c", theGreen: "#0b6e3f", theOrange: "#8a6100",
  theRed: "#b3261e", income: "#0b6e3f", muted: "#3d5a55",
  infoBackground: "rgba(11,122,140,0.14)", successBackground: "rgba(11,110,63,0.14)",
  warningBackground: "rgba(242,193,78,0.28)", dangerBackground: "rgba(179,38,30,0.12)",
  surface: "#f4f9f7", card: "rgba(255,255,255,0.72)", cardAlt: "rgba(255,255,255,0.5)",
  buttonBackground: "rgba(13,47,51,0.08)", divider: "rgba(13,47,51,0.14)",
  overlay: "rgba(6,24,27,0.4)", modalBackground: "rgba(244,249,247,0.97)",
  tabIconDefault: "#b9d4ce", tabIconSelected: "#ffffff", tabIcon: "#b9d4ce",
  tabBackground: "rgba(13,47,51,0.94)", tabBorder: "rgba(255,255,255,0.22)",
  tabIconActiveBackground: "rgba(11,150,135,0.85)",
  petrol: "#0d2f33", teal: "#0b9687", mustard: "#f2c14e", onMustard: "#2a1e00",
  onTeal: "#ffffff", micaTop: "#dceee9", micaBottom: "#e9f1ee",
  acrylic: "rgba(255,255,255,0.66)", acrylicBorder: "rgba(255,255,255,0.85)",
  specular: "rgba(255,255,255,0.9)",
};
const dark: typeof light = {
  text: "#eef7f4", background: "#0b1d20", tint: "#5fd3c4", icon: "#a9c8c2",
  border: "#cfe6e0", placeHolderColor: "#8fb3ab", theDarkBlue: "#7fc7d9",
  theLightBlue: "#6fd3e7", theGreen: "#5fd68f", theOrange: "#f2c14e",
  theRed: "#ff9d94", income: "#5fd68f", muted: "#a9c8c2",
  infoBackground: "rgba(111,211,231,0.16)", successBackground: "rgba(95,214,143,0.16)",
  warningBackground: "rgba(242,193,78,0.2)", dangerBackground: "rgba(255,157,148,0.16)",
  surface: "#10282c", card: "rgba(255,255,255,0.09)", cardAlt: "rgba(255,255,255,0.055)",
  buttonBackground: "rgba(255,255,255,0.12)", divider: "rgba(255,255,255,0.14)",
  overlay: "rgba(0,0,0,0.55)", modalBackground: "rgba(16,40,44,0.97)",
  tabIconDefault: "#a9c8c2", tabIconSelected: "#ffffff", tabIcon: "#a9c8c2",
  tabBackground: "rgba(18,58,63,0.94)", tabBorder: "rgba(255,255,255,0.2)",
  tabIconActiveBackground: "rgba(11,150,135,0.9)",
  petrol: "#0d2f33", teal: "#0b9687", mustard: "#f2c14e", onMustard: "#2a1e00",
  onTeal: "#ffffff", micaTop: "#0e2a2e", micaBottom: "#0b1d20",
  acrylic: "rgba(255,255,255,0.09)", acrylicBorder: "rgba(255,255,255,0.18)",
  specular: "rgba(255,255,255,0.35)",
};
export const Colors = { light, dark };
export type ThemeName = keyof typeof Colors;
/** WinUI 3 radii (card 8 / control 6 / sheet 12), scaled for touch. */
export const Radius = { card: 16, control: 10, sheet: 24, pill: 999 };
