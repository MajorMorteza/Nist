import {
  Div,
  IconSymbol,
  Mother,
  Radio,
  Spacer,
  Span,
} from "@/components/Elements";
import { setAnimationsEnabled, useAnimationsEnabled } from "@/components/WinUI";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsIconBadge,
  SettingsPageHeader,
} from "@/components/pageParts/SettingsTemplate";
import { PALETTES, UI_STYLES } from "@/constants/Colors";
import {
  CATEGORY_SORT_OPTIONS,
  useCategorySortPreference,
} from "@/hooks/BackEnd/useCategorySortPreference";
import type { CategorySortOrder } from "@/hooks/DB/actions/categorySort";
import { useColors } from "@/hooks/useColorScheme";
import {
  THEME_PREFERENCES,
  useTheme,
  type ThemePreference,
} from "@/hooks/useTheme";
import { setUserName, useUserName } from "@/hooks/useUserName";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const THEME_LABELS: Record<ThemePreference, string> = {
  light: "روشن",
  dark: "تیره",
  system: "سیستم",
};

const THEME_HINTS: Record<ThemePreference, string> = {
  light: "برنامه همیشه با تم روشن باز می‌شه.",
  dark: "برنامه همیشه با تم تیره باز می‌شه.",
  system: "تم بر اساس تنظیمات دستگاهت انتخاب می‌شه.",
};

const CATEGORY_SORT_LABELS: Record<CategorySortOrder, string> = {
  name: "نام (الفبایی)",
  most_used: "پراستفاده‌ترین",
};

const CATEGORY_SORT_HINTS: Record<CategorySortOrder, string> = {
  name: "دسته‌بندی‌ها در انتخاب‌گرها به ترتیب حروف الفبا نمایش داده می‌شن.",
  most_used:
    "دسته‌بندی‌هایی که بیشتر استفاده کردی بالاتر نمایش داده می‌شن.",
};

export default function AppearancePage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const {
    themePreference,
    setThemePreference,
    paletteId,
    setPaletteId,
    uiStyle,
    setUiStyle,
  } = useTheme();
  const animations = useAnimationsEnabled();
  const { sortOrder, selectSortOrder } = useCategorySortPreference();
  const { name } = useUserName();
  const [nameDraft, setNameDraft] = useState("");
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    setNameDraft(name ?? "");
  }, [name]);

  const trimmedDraft = nameDraft.trim();
  const canSaveName = trimmedDraft.length > 0 && trimmedDraft !== (name ?? "");

  const themeSelectedIndex = Math.max(
    THEME_PREFERENCES.indexOf(themePreference),
    0,
  );
  const sortSelectedIndex = Math.max(
    CATEGORY_SORT_OPTIONS.indexOf(sortOrder),
    0,
  );

  return (
    <Mother style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(32, insets.bottom + 16) },
        ]}
      >
        <SettingsPageHeader
          icon="color-palette-outline"
          title="ظاهر برنامه"
          subtitle="سبک رابط کاربری، پالت رنگی، حرکت و ترتیب نمایش دسته‌بندی‌ها را از اینجا تنظیم کن."
        />

        <Spacer height={20} />

        <SettingsCard>
          {/* User name (welcome greeting) */}
          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="person-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                نام تو
              </Span>
            </Div>

            <Spacer height={14} />

            <TextInput
              value={nameDraft}
              onChangeText={(v) => {
                setNameDraft(v);
                setNameSaved(false);
              }}
              placeholder="مثلاً مرتضی"
              placeholderTextColor={colors.placeHolderColor}
              accessibilityLabel="نام تو"
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              maxLength={40}
              style={[
                styles.nameInput,
                {
                  color: colors.text,
                  backgroundColor: colors.cardAlt,
                  borderColor: colors.divider,
                  borderRadius: Math.min(colors.radiusControl, 18),
                },
              ]}
            />

            <Spacer height={12} />

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="ذخیرهٔ نام"
              accessibilityState={{ disabled: !canSaveName }}
              disabled={!canSaveName}
              activeOpacity={0.75}
              onPress={async () => {
                await setUserName(trimmedDraft);
                setNameSaved(true);
              }}
              style={[
                styles.nameSave,
                {
                  backgroundColor: colors.tabIconActiveBackground,
                  borderRadius: Math.min(colors.radiusControl, 18),
                  opacity: canSaveName ? 1 : 0.45,
                },
              ]}
            >
              <Span type="defaultBold" style={styles.nameSaveText}>
                ذخیرهٔ نام
              </Span>
            </TouchableOpacity>

            <Spacer height={10} />

            <Span type="subtitle" style={[styles.hint, { color: colors.muted }]}>
              {nameSaved
                ? "ذخیره شد؛ خانه از این به بعد با همین اسم سلام می‌کنه."
                : "این اسم تو هدر خانه برای سلام‌کردن استفاده می‌شه و فقط روی گوشی خودت ذخیره‌ست."}
            </Span>
          </Div>

          <SettingsCardDivider />

          {/* Theme */}
          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="color-palette-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                تم برنامه
              </Span>
            </Div>

            <Div style={{ direction: "ltr", marginTop: -6 }}>
              <Radio
                Items={THEME_PREFERENCES.map(
                  (preference) => THEME_LABELS[preference],
                )}
                selectedIndex={themeSelectedIndex}
                onChangeValueWithIndex={(_, index) => {
                  const nextTheme = THEME_PREFERENCES[index];
                  if (nextTheme) setThemePreference(nextTheme);
                }}
              />
            </Div>

            <Spacer height={14} />

            <Span type="subtitle" style={[styles.hint, { color: colors.muted }]}>
              {THEME_HINTS[themePreference]}
            </Span>
          </Div>

          <SettingsCardDivider />

          {/* UI style (Vibe Player) */}
          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="layers-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                سبک رابط کاربری
              </Span>
            </Div>

            <Div style={{ direction: "ltr", marginTop: -6 }}>
              <Radio
                Items={UI_STYLES.map((style) => style.nameFa)}
                selectedIndex={Math.max(
                  UI_STYLES.findIndex((style) => style.id === uiStyle),
                  0,
                )}
                onChangeValueWithIndex={(_, index) => {
                  const next = UI_STYLES[index];
                  if (next) setUiStyle(next.id);
                }}
              />
            </Div>

            <Spacer height={14} />

            <Span type="subtitle" style={[styles.hint, { color: colors.muted }]}>
              {UI_STYLES.find((style) => style.id === uiStyle)?.hintFa}
            </Span>
          </Div>

          <SettingsCardDivider />

          {/* Color palette (Vibe Player) */}
          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="color-palette-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                پالت رنگی
              </Span>
            </Div>

            <Spacer height={14} />

            <View style={styles.paletteGrid}>
              {PALETTES.map((palette) => {
                const selected = palette.id === paletteId;
                return (
                  <TouchableOpacity
                    key={palette.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`پالت ${palette.nameFa}`}
                    activeOpacity={0.75}
                    onPress={() => setPaletteId(palette.id)}
                    style={[
                      styles.paletteChip,
                      {
                        backgroundColor: colors.cardAlt,
                        borderColor: selected ? colors.tint : colors.divider,
                        borderWidth: selected ? 2 : 1,
                        borderRadius: Math.min(colors.radiusCard, 20),
                      },
                    ]}
                  >
                    <View style={styles.swatchRow}>
                      {palette.swatch.map((swatch) => (
                        <View
                          key={swatch}
                          style={[styles.swatch, { backgroundColor: swatch }]}
                        />
                      ))}
                      {selected ? (
                        <IconSymbol
                          type="Ionicons"
                          name="checkmark-circle"
                          size={18}
                          color={colors.tint}
                        />
                      ) : null}
                    </View>
                    <Span
                      type={selected ? "defaultSemiBold" : "default"}
                      style={styles.paletteName}
                      numberOfLines={2}
                    >
                      {palette.nameFa}
                    </Span>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Div>

          <SettingsCardDivider />

          {/* Motion & animation */}
          <Div style={styles.section}>
            <Div style={styles.animationRow}>
              <Div style={styles.sectionHeader}>
                <SettingsIconBadge icon="sparkles-outline" />
                <Span type="defaultSemiBold" style={styles.sectionTitle}>
                  حرکت و انیمیشن
                </Span>
              </Div>
              <Switch
                value={animations}
                onValueChange={setAnimationsEnabled}
                trackColor={{ true: colors.teal, false: colors.divider }}
                thumbColor="#ffffff"
                accessibilityLabel="حرکت و انیمیشن"
              />
            </Div>
            <Spacer height={10} />
            <Span type="subtitle" style={[styles.hint, { color: colors.muted }]}>
              {animations
                ? "انیمیشن‌های برنامه فعال‌اند."
                : "همهٔ انیمیشن‌های برنامه خاموش‌اند و تغییرها آنی‌اند."}
            </Span>
          </Div>

          <SettingsCardDivider />

          {/* Category sort order */}
          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="swap-vertical-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                ترتیب نمایش دسته‌بندی‌ها
              </Span>
            </Div>

            <Div style={{ direction: "ltr", marginTop: -6 }}>
              <Radio
                Items={CATEGORY_SORT_OPTIONS.map(
                  (option) => CATEGORY_SORT_LABELS[option],
                )}
                selectedIndex={sortSelectedIndex}
                onChangeValueWithIndex={(_, index) => {
                  const nextOrder = CATEGORY_SORT_OPTIONS[index];
                  if (nextOrder) selectSortOrder(nextOrder);
                }}
              />
            </Div>

            <Spacer height={14} />

            <Span type="subtitle" style={[styles.hint, { color: colors.muted }]}>
              {CATEGORY_SORT_HINTS[sortOrder]}
            </Span>
          </Div>
        </SettingsCard>
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  container: { direction: "rtl" },
  content: { paddingTop: 12 },
  section: {
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 12,
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: 16,
    textAlign: "right",
  },
  hint: {
    textAlign: "center",
    lineHeight: 20,
  },
  paletteGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  paletteChip: {
    width: "31%",
    flexGrow: 1,
    minHeight: 78,
    padding: 10,
    rowGap: 8,
  },
  swatchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  paletteName: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "right",
  },
  nameInput: {
    minHeight: 56,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 18,
    fontFamily: "VazirRegular",
    textAlign: "right",
    writingDirection: "rtl",
  },
  nameSave: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  nameSaveText: {
    color: "#ffffff",
    fontSize: 17,
    lineHeight: 26,
    textAlign: "center",
  },
  animationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 12,
  },
});
