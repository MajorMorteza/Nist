import { useTheme } from "@/hooks/useTheme";
import type { ThemeColors } from "@/constants/Colors";

/**
 * Returns the active color scheme of the app.
 * It respects the saved theme preference (light / dark / system).
 */
export function useColorScheme(): "light" | "dark" {
  return useTheme().colorScheme;
}

/** Active color tokens (palette + scheme + UI style from Appearance). */
export function useColors(): ThemeColors {
  return useTheme().colors;
}
