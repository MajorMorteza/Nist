import type { ThemeColors } from "@/constants/Colors";
import { useTheme } from "@/hooks/useTheme";

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof ThemeColors,
) {
  const { colorScheme, colors } = useTheme();
  const colorFromProps = props[colorScheme];
  if (colorFromProps) return colorFromProps;
  const value = colors[colorName];
  return typeof value === "string" ? value : colors.text;
}
