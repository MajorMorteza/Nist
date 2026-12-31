import { Div, IconSymbol, Mother, Spacer, Span } from "@/components/Elements";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsIconBadge,
  SettingsPageHeader,
} from "@/components/pageParts/SettingsTemplate";
import { loadVoiceEnabled, loadVoiceMethod, type VoiceMethod } from "@/hooks/AI/tinyAsr";
import { useColors } from "@/hooks/useColorScheme";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * «ویجت و دکمهٔ سریع» (0.0.12, under ظاهر و ویجت): how to add the
 * home-screen widget, the Quick Settings tile and the app shortcut.
 * All three start voice entry with the chosen method; if voice entry
 * is off or the app is locked, that is handled before recording.
 */
export default function WidgetSettingsPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [method, setMethod] = useState<VoiceMethod>("tinyasr");

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([loadVoiceEnabled(), loadVoiceMethod()])
        .then(([en, m]) => {
          if (!alive) return;
          setEnabled(en);
          setMethod(m);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  const steps = [
    {
      icon: "grid-outline" as const,
      title: "ویجت صفحهٔ اصلی",
      body: "روی صفحهٔ اصلی گوشی نگه دار، بخش ویجت‌ها را باز کن و ویجت «ثبت صوتی» نیست را به صفحه‌ات اضافه کن.",
    },
    {
      icon: "options-outline" as const,
      title: "دکمهٔ سریع پنل اعلان‌ها",
      body: "پنل اعلان‌ها را پایین بکش، ویرایش دکمه‌های سریع را بزن و دکمهٔ «ثبت صوتی» نیست را به پنل اضافه کن.",
    },
    {
      icon: "apps-outline" as const,
      title: "میانبر آیکون برنامه",
      body: "روی آیکون نیست نگه دار و میانبر «ثبت صوتی» را بزن.",
    },
  ];

  return (
    <Mother>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Div style={styles.container}>
          <Spacer height={20} />
          <SettingsPageHeader icon="grid-outline" title="ویجت و دکمهٔ سریع" />
          <Spacer height={16} />
          <Span style={{ color: colors.muted }}>
            هر سه راه مستقیم ضبط را با روش انتخاب‌شده شروع می‌کنند، بدون اینکه
            لازم باشد نیست را باز کنی و تویش بچرخی. نتیجه قبل از ثبت،
            پیش‌نمایش و تأیید تو را می‌خواهد.
          </Span>
          <Spacer height={20} />

          <SettingsCard>
            <View style={styles.block}>
              <Span type="defaultSemiBold">وضعیت ثبت صوتی</Span>
              <Span style={{ color: colors.muted }}>
                {enabled === null
                  ? "در حال بررسی…"
                  : enabled
                    ? `روشن است و روش فعلی ${method === "gemini" ? "جمنای (آنلاین)" : "tinyasr (آفلاین)"} است.`
                    : "خاموش است؛ اول در «ثبت صوتی آزمایشی» روشنش کن تا ویجت و دکمهٔ سریع کار کنند."}
              </Span>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="رفتن به تنظیمات ثبت صوتی"
                activeOpacity={0.7}
                onPress={() => router.navigate("/voice-settings")}
                style={styles.linkRow}
              >
                <Span type="defaultSemiBold" style={{ color: colors.tint }}>
                  تنظیمات ثبت صوتی
                </Span>
                <IconSymbol
                  type="Ionicons"
                  name="chevron-back-outline"
                  size={18}
                  color={colors.tint}
                />
              </TouchableOpacity>
            </View>
          </SettingsCard>

          <Spacer height={16} />

          <SettingsCard>
            {steps.map((step, index) => (
              <View key={step.title}>
                <View style={styles.stepRow}>
                  <SettingsIconBadge icon={step.icon} />
                  <View style={styles.stepText}>
                    <Span type="defaultSemiBold">{step.title}</Span>
                    <Span style={{ color: colors.muted }}>{step.body}</Span>
                  </View>
                </View>
                {index < steps.length - 1 && <SettingsCardDivider />}
              </View>
            ))}
          </SettingsCard>

          <Spacer height={16} />
          <Span style={{ color: colors.muted }}>
            اگر قفل برنامه روشن باشد، اول باید قفل باز شود و بعد ضبط شروع
            می‌شود؛ داده‌های مالی پشت قفل می‌مانند.
          </Span>
          <Spacer height={20} />
        </Div>
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, direction: "rtl", paddingHorizontal: 18 },
  block: { padding: 18, rowGap: 8 },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 4,
    minHeight: 44,
    alignSelf: "flex-start",
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    columnGap: 12,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  stepText: { flex: 1, rowGap: 4 },
});
