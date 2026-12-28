import { IconSymbol, Span } from "@/components/Elements";
import { PressableScale } from "@/components/WinUI";
import { useColors } from "@/hooks/useColorScheme";
import { router } from "expo-router";
import { StyleSheet, TouchableOpacity, View } from "react-native";

/** Small AI icon for page headers (everywhere except Home). */
export function AiHeaderButton() {
  const colors = useColors();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="دستیار هوش مصنوعی"
      activeOpacity={0.75}
      onPress={() => router.navigate("/ai")}
      style={[
        styles.headerBtn,
        {
          backgroundColor: colors.warningBackground,
          borderColor: colors.acrylicBorder,
          borderRadius: Math.min(colors.radiusControl, 20),
        },
      ]}
    >
      <IconSymbol type="Ionicons" name="sparkles" size={20} color={colors.theOrange} />
    </TouchableOpacity>
  );
}

/** Bold, prominent AI entry on Home, under the balance card (concept). */
export function AiHomeButton() {
  const colors = useColors();
  return (
    <PressableScale
      accessibilityLabel="دستیار هوشمند"
      onPress={() => router.navigate("/ai")}
    >
      <View
        style={[
          styles.homeBtn,
          {
            backgroundColor: colors.mustard,
            borderRadius: colors.radiusSheet,
            borderColor: colors.acrylicBorder,
          },
        ]}
      >
        <View
          style={[
            styles.homeIcon,
            { backgroundColor: colors.petrol, borderRadius: Math.min(colors.radiusCard, 18) },
          ]}
        >
          <IconSymbol type="Ionicons" name="sparkles" size={26} color={colors.mustard} />
        </View>
        <View style={styles.homeText}>
          <Span type="defaultBold" style={[styles.homeTitle, { color: colors.onMustard }]}>
            دستیار هوشمند
          </Span>
          <Span style={[styles.homeHint, { color: colors.onMustard }]}>
            ثبت هزینه با گفتن؛ مثلاً «۵۰ هزار تومن ناهار»
          </Span>
        </View>
        <IconSymbol
          type="Ionicons"
          name="chevron-back-outline"
          size={22}
          color={colors.onMustard}
        />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  headerBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  homeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    minHeight: 76,
  },
  homeIcon: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  homeText: { flex: 1, gap: 2 },
  homeTitle: { fontSize: 20, lineHeight: 28 },
  homeHint: { fontSize: 13, lineHeight: 20 },
});
