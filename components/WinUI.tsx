/**
 * nist WinUI 3 building blocks.
 * Motion adapted from Open UI patterns (spring press, staggered reveal,
 * sliding capsule) and Inspora inspiration — no copied assets.
 */
import { Colors, Radius } from "@/constants/Colors";
import { getSetting } from "@/hooks/DB/actions/getSetting";
import { setSetting } from "@/hooks/DB/actions/setSetting";
import { useColorScheme } from "@/hooks/useColorScheme";
import React, { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

export const ANIMATIONS_KEY = "animations_enabled";
let animationsCache: boolean | null = null;
const listeners = new Set<(v: boolean) => void>();

export function useAnimationsEnabled(): boolean {
  const [enabled, setEnabled] = useState(animationsCache ?? true);
  useEffect(() => {
    const fn = (v: boolean) => setEnabled(v);
    listeners.add(fn);
    if (animationsCache === null) {
      getSetting(ANIMATIONS_KEY)
        .then((v) => {
          animationsCache = v !== "0";
          listeners.forEach((l) => l(animationsCache as boolean));
        })
        .catch(() => {});
    }
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return enabled;
}

export async function setAnimationsEnabled(v: boolean) {
  animationsCache = v;
  listeners.forEach((l) => l(v));
  try {
    await setSetting(ANIMATIONS_KEY, v ? "1" : "0");
  } catch {}
}

/** Damped spring used across nist (Open UI style settle, no bounce spam). */
export const SPRING = { damping: 18, stiffness: 220, mass: 0.9 };

/** Press feedback: scale 0.97 with spring release (Apple Music pattern). */
export function PressableScale({
  children,
  onPress,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
  accessibilityLabel?: string;
}) {
  const animations = useAnimationsEnabled();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => {
        if (animations) scale.value = withSpring(0.97, SPRING);
      }}
      onPressOut={() => {
        if (animations) scale.value = withSpring(1, SPRING);
      }}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Staggered fade+rise entrance; instant when animations are off. */
export function Reveal({
  children,
  index = 0,
  style,
}: {
  children: ReactNode;
  index?: number;
  style?: ViewStyle | ViewStyle[];
}) {
  const animations = useAnimationsEnabled();
  if (!animations) return <View style={style}>{children}</View>;
  return (
    <Animated.View
      style={style}
      entering={FadeInDown.delay(Math.min(index, 8) * 55)
        .springify()
        .damping(18)
        .stiffness(200)}
    >
      {children}
    </Animated.View>
  );
}

/** Acrylic card: translucent surface, hairline border, specular top edge
 *  clipped inside the rounded corners. */
export function AcrylicCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle | ViewStyle[];
}) {
  const colors = Colors[useColorScheme()];
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.acrylic, borderColor: colors.acrylicBorder },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.specular, { backgroundColor: colors.specular }]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: 16,
    overflow: "hidden",
  },
  specular: {
    position: "absolute",
    top: 0,
    left: Radius.card,
    right: Radius.card,
    height: 1,
    opacity: 0.7,
  },
});
