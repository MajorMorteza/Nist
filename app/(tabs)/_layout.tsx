import { IconSymbol } from "@/components/Elements";
import { SPRING, useAnimationsEnabled } from "@/components/WinUI";
import { Colors } from "@/constants/Colors";
import {useColorScheme, useColors } from "@/hooks/useColorScheme";
import { Tabs } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TourTarget } from "react-native-interactive-tour";

const TABS = [
  { name: "settings", title: "تنظیمات", icon: "settings", outline: "settings-outline" },
  { name: "reports", title: "گزارش", icon: "stats-chart", outline: "stats-chart-outline" },
  { name: "loans", title: "بده‌بستون", icon: "wallet", outline: "wallet-outline" },
  { name: "income", title: "درآمد", icon: "cash", outline: "cash-outline" },
  { name: "spending", title: "هزینه", icon: "cart", outline: "cart-outline" },
  { name: "home", title: "خانه", icon: "home", outline: "home-outline" },
] as const;

/** Floating WinUI pill nav: acrylic bar, spring capsule behind active tab,
 *  (the mustard center add button was removed: it only duplicated the Spending tab). */
function FloatingTabBar({ state, navigation }: any) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const animations = useAnimationsEnabled();
  const [width, setWidth] = useState(0);
  const routes = state.routes;
  const count = routes.length;
  const slot = width > 0 ? width / count : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    if (slot > 0) {
      const target = state.index * slot;
      x.value = animations ? withSpring(target, SPRING) : withTiming(target, { duration: 0 });
    }
  }, [state.index, slot, animations]);
  const capsule = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    width: Math.max(slot - 4, 0),
  }));

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]}>
      <View
        style={[styles.bar, { backgroundColor: colors.tabBackground, borderColor: colors.tabBorder }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width - 16)}
      >
        {slot > 0 && (
          <Animated.View
            style={[styles.capsule, { backgroundColor: colors.tabIconActiveBackground }, capsule]}
          />
        )}
        {routes.map((route: any, i: number) => {
          const tab = TABS.find((t) => t.name === route.name) ?? TABS[0];
          const focused = state.index === i;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={tab.title}
              style={styles.item}
              onPress={() => {
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
            >
              <TourTarget id={`tab.${tab.name}`}>
                <IconSymbol type="Ionicons" name={focused ? tab.icon : tab.outline} size={20} color={focused ? colors.tabIconSelected : colors.tabIconDefault} />
              </TourTarget>
              <Text style={[styles.label, { color: focused ? colors.tabIconSelected : colors.tabIconDefault }]} numberOfLines={1} maxFontSizeMultiplier={1.15} adjustsFontSizeToFit minimumFontScale={0.8}>
                {tab.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
      initialRouteName="home"
    >
      <Tabs.Screen name="settings" options={{ title: "تنظیمات" }} />
      <Tabs.Screen name="reports" options={{ title: "گزارش" }} />
      <Tabs.Screen name="loans" options={{ title: "بده‌بستون" }} />
      <Tabs.Screen name="income" options={{ title: "درآمد" }} />
      <Tabs.Screen name="spending" options={{ title: "هزینه" }} />
      <Tabs.Screen name="home" options={{ title: "خانه" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 14, right: 14, alignItems: "center" },
  bar: {
    flexDirection: "row", width: "100%", height: 66, borderRadius: 999,
    borderWidth: 1, paddingHorizontal: 8, alignItems: "center",
    elevation: 14, shadowColor: "#000", shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 6 }, shadowRadius: 16,
  },
  capsule: { position: "absolute", left: 10, top: 6, bottom: 6, borderRadius: 999 },
  item: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2, height: "100%" },
  label: { fontFamily: "VazirMedium", fontSize: 9.5, paddingHorizontal: 1 },
});
