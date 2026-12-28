import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme as useSystemColorScheme } from "react-native";

import {
  buildColors,
  DEFAULT_PALETTE_ID,
  DEFAULT_UI_STYLE,
  PALETTES,
  type ThemeColors,
  type UiStyleId,
} from "@/constants/Colors";
import { getSetting } from "@/hooks/DB/actions/getSetting";
import { setSetting } from "@/hooks/DB/actions/setSetting";

export type ThemePreference = "light" | "dark" | "system";
export type ColorScheme = "light" | "dark";
export type { UiStyleId };

/** Settings-table keys for theme preference, palette and UI style. */
export const THEME_SETTING_KEY = "theme";
export const PALETTE_SETTING_KEY = "ui_palette";
export const UI_STYLE_SETTING_KEY = "ui_style";

/** The order of the theme options, used by the settings page. */
export const THEME_PREFERENCES: ThemePreference[] = ["light", "dark", "system"];

type ThemeContextValue = {
  themePreference: ThemePreference;
  colorScheme: ColorScheme;
  setThemePreference: (preference: ThemePreference) => void;
  paletteId: string;
  setPaletteId: (id: string) => void;
  uiStyle: UiStyleId;
  setUiStyle: (style: UiStyleId) => void;
  colors: ThemeColors;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const isThemePreference = (value: string | null): value is ThemePreference =>
  value === "light" || value === "dark" || value === "system";
const isPaletteId = (value: string | null): value is string =>
  !!value && PALETTES.some((p) => p.id === value);
const isUiStyle = (value: string | null): value is UiStyleId =>
  value === "winui" || value === "pixel" || value === "glass";

export function ThemeProvider({
  children,
  defaultPreference = "dark",
}: {
  children: ReactNode;
  defaultPreference?: ThemePreference;
}) {
  const systemColorScheme = useSystemColorScheme();
  const [themePreference, setThemePreferenceState] =
    useState<ThemePreference>(defaultPreference);
  const [paletteId, setPaletteIdState] = useState<string>(DEFAULT_PALETTE_ID);
  const [uiStyle, setUiStyleState] = useState<UiStyleId>(DEFAULT_UI_STYLE);

  // Load the saved appearance once the app starts.
  useEffect(() => {
    let isMounted = true;
    Promise.all([
      getSetting(THEME_SETTING_KEY).catch(() => null),
      getSetting(PALETTE_SETTING_KEY).catch(() => null),
      getSetting(UI_STYLE_SETTING_KEY).catch(() => null),
    ]).then(([savedTheme, savedPalette, savedStyle]) => {
      if (!isMounted) return;
      if (isThemePreference(savedTheme)) setThemePreferenceState(savedTheme);
      if (isPaletteId(savedPalette)) setPaletteIdState(savedPalette);
      if (isUiStyle(savedStyle)) setUiStyleState(savedStyle);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const setThemePreference = useCallback((preference: ThemePreference) => {
    setThemePreferenceState(preference);
    setSetting(THEME_SETTING_KEY, preference);
  }, []);
  const setPaletteId = useCallback((id: string) => {
    if (!isPaletteId(id)) return;
    setPaletteIdState(id);
    setSetting(PALETTE_SETTING_KEY, id);
  }, []);
  const setUiStyle = useCallback((style: UiStyleId) => {
    setUiStyleState(style);
    setSetting(UI_STYLE_SETTING_KEY, style);
  }, []);

  const systemScheme: ColorScheme =
    systemColorScheme === "light" || systemColorScheme === "dark"
      ? systemColorScheme
      : "dark";
  const colorScheme: ColorScheme =
    themePreference === "system" ? systemScheme : themePreference;

  const colors = useMemo(
    () => buildColors(paletteId, colorScheme, uiStyle),
    [paletteId, colorScheme, uiStyle],
  );

  const value = useMemo(
    () => ({
      themePreference,
      colorScheme,
      setThemePreference,
      paletteId,
      setPaletteId,
      uiStyle,
      setUiStyle,
      colors,
    }),
    [
      themePreference,
      colorScheme,
      setThemePreference,
      paletteId,
      setPaletteId,
      uiStyle,
      setUiStyle,
      colors,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Access the app theme. Falls back to the dark theme when used outside of the
 * ThemeProvider, which is the app's original behaviour.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    return {
      themePreference: "dark",
      colorScheme: "dark",
      setThemePreference: () => {},
      paletteId: DEFAULT_PALETTE_ID,
      setPaletteId: () => {},
      uiStyle: DEFAULT_UI_STYLE,
      setUiStyle: () => {},
      colors: buildColors(DEFAULT_PALETTE_ID, "dark", DEFAULT_UI_STYLE),
    };
  }

  return context;
}

/** Active color tokens for the selected palette, scheme and UI style. */
export function useColors(): ThemeColors {
  return useTheme().colors;
}
