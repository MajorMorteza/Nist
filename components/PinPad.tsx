import { IconSymbol, Span } from "@/components/Elements";
import { useAnimationsEnabled } from "@/components/WinUI";
import { useColors } from "@/hooks/useColorScheme";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, TouchableOpacity, View } from "react-native";

/**
 * Numeric PIN pad shared by the lock screen and lock settings.
 * Colors/radii come from the active palette + UI style, digits are
 * Persian, and the error shake respects the animations setting.
 */
export function PinDots({
  length,
  maxLength,
  errorTick,
}: {
  length: number;
  maxLength: number;
  errorTick?: number;
}) {
  const colors = useColors();
  const animations = useAnimationsEnabled();
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!errorTick || !animations) return;
    Animated.sequence([
      Animated.timing(shake, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -5, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [errorTick, animations, shake]);

  return (
    <Animated.View
      style={[styles.dots, { transform: [{ translateX: shake }] }]}
      accessibilityLabel={`رمز واردشده ${length.toLocaleString("fa-IR")} رقم`}
    >
      {Array.from({ length: maxLength }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            {
              borderColor: colors.muted,
              backgroundColor: i < length ? colors.tint : "transparent",
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

const DIGITS = ["۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function PinPad({
  onDigit,
  onBackspace,
  onBiometric,
  biometricVisible,
  disabled,
}: {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onBiometric?: () => void;
  biometricVisible?: boolean;
  disabled?: boolean;
}) {
  const colors = useColors();
  const radius = Math.min(colors.radiusControl, 28);

  const key = (
    label: string,
    onPress: () => void,
    content: React.ReactNode,
    accessibilityLabel: string,
  ) => (
    <TouchableOpacity
      key={label}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.key,
        {
          backgroundColor: colors.card,
          borderColor: colors.divider,
          borderRadius: radius,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      {content}
    </TouchableOpacity>
  );

  const digitKey = (fa: string, value: string) =>
    key(
      value,
      () => onDigit(value),
      <Span type="defaultBold" style={styles.digit}>
        {fa}
      </Span>,
      `رقم ${fa}`,
    );

  return (
    <View style={styles.pad}>
      <View style={styles.row}>{DIGITS.slice(0, 3).map((d, i) => digitKey(d, String(i + 1)))}</View>
      <View style={styles.row}>{DIGITS.slice(3, 6).map((d, i) => digitKey(d, String(i + 4)))}</View>
      <View style={styles.row}>{DIGITS.slice(6, 9).map((d, i) => digitKey(d, String(i + 7)))}</View>
      <View style={styles.row}>
        {biometricVisible && onBiometric ? (
          key(
            "biometric",
            onBiometric,
            <IconSymbol type="Ionicons" name="finger-print-outline" size={30} color={colors.tint} />,
            "باز کردن با اثر انگشت",
          )
        ) : (
          <View style={styles.keySpacer} />
        )}
        {digitKey("۰", "0")}
        {key(
          "backspace",
          onBackspace,
          <IconSymbol type="Ionicons" name="backspace-outline" size={28} color={colors.text} />,
          "پاک کردن رقم آخر",
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: "row",
    direction: "ltr",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 8,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  pad: { gap: 12, alignItems: "center" },
  row: { flexDirection: "row", direction: "ltr", gap: 12 },
  key: {
    width: 76,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  keySpacer: { width: 76, height: 64 },
  digit: { fontSize: 26 },
});
