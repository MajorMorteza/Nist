import { Div, Mother, Spacer, Span } from "@/components/Elements";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsPageHeader,
} from "@/components/pageParts/SettingsTemplate";
import {
  MODEL_SIZE_LABEL,
  deleteModel,
  downloadModel,
  loadVoiceEnabled,
  modelStatus,
  saveVoiceEnabled,
  voiceNativeAvailable,
} from "@/hooks/AI/tinyAsr";
import { useColors } from "@/hooks/useColorScheme";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const faMB = (bytes: number) =>
  `${(bytes / (1024 * 1024)).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;

export default function VoiceSettingsPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const [bytes, setBytes] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");

  const refresh = async () => {
    const [en, st] = await Promise.all([loadVoiceEnabled(), modelStatus()]);
    setEnabled(en);
    setReady(st.ready);
    setBytes(st.bytes);
  };

  useEffect(() => {
    refresh().catch(() => setReady(false));
  }, []);

  const toggle = async (value: boolean) => {
    setEnabled(value);
    await saveVoiceEnabled(value);
    setStatus(
      value
        ? "ثبت صوتی فعال شد؛ دکمهٔ میکروفون در چت دستیار می‌آید."
        : "ثبت صوتی خاموش شد؛ دکمهٔ میکروفون حذف شد و داده‌هایت سر جایش ماند.",
    );
  };

  const startDownload = async () => {
    setDownloading(true);
    setProgress(0);
    setStatus("در حال دانلود مدل فارسی…");
    try {
      await downloadModel(setProgress);
      setStatus("مدل فارسی دانلود و آماده شد ✅ حالا در چت دستیار با میکروفون حرف بزن.");
      await refresh();
    } catch (e: any) {
      setStatus(e?.message || "دانلود مدل ناموفق بود؛ دوباره تلاش کن.");
    } finally {
      setDownloading(false);
    }
  };

  const removeModel = () => {
    Alert.alert("حذف مدل فارسی؟", "مدل از گوشی پاک می‌شود و برای ثبت صوتی باید دوباره دانلودش کنی.", [
      { text: "نه", style: "cancel" },
      {
        text: "حذف کن",
        style: "destructive",
        onPress: async () => {
          await deleteModel();
          setStatus("مدل حذف شد.");
          await refresh();
        },
      },
    ]);
  };

  return (
    <Mother>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Div style={styles.container}>
          <Spacer height={20} />
          <SettingsPageHeader icon="mic-outline" title="ثبت صوتی آزمایشی" />
          <Spacer height={16} />
          <Span style={{ color: colors.muted }}>
            با tinyasr صدایت کاملاً آفلاین و روی همین گوشی به متن فارسی تبدیل
            می‌شود؛ هیچ صدایی به اینترنت فرستاده نمی‌شود و نیازی به کلید API
            نیست. متن شناخته‌شده قبل از ثبت تراکنش، پیش‌نمایش و تأیید تو را
            می‌خواهد.
          </Span>
          <Spacer height={20} />

          <SettingsCard>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Span type="defaultSemiBold">ثبت صوتی آزمایشی</Span>
                <Span style={{ color: colors.muted }}>
                  خاموشش کنی دکمهٔ میکروفون از چت دستیار حذف می‌شود؛
                  تراکنش‌هایت دست نمی‌خورد.
                </Span>
              </View>
              <Switch
                value={enabled}
                onValueChange={toggle}
                accessibilityLabel="ثبت صوتی آزمایشی"
                trackColor={{ true: colors.tint, false: colors.divider }}
                thumbColor={colors.card}
              />
            </View>
            <SettingsCardDivider />
            <View style={styles.block}>
              <Span type="defaultSemiBold">مدل فارسی</Span>
              <Span style={{ color: colors.muted }}>
                {ready === null
                  ? "در حال بررسی مدل…"
                  : ready
                    ? `دانلود شده و آماده است (${faMB(bytes)}).`
                    : `هنوز دانلود نشده؛ حجمش ${MODEL_SIZE_LABEL} است و داخل برنامه نیست.`}
              </Span>
              {downloading && (
                <View style={styles.progressWrap}>
                  <View
                    style={[
                      styles.progressTrack,
                      { backgroundColor: colors.divider },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          backgroundColor: colors.mustard,
                          width: `${Math.round(progress * 100)}%`,
                        },
                      ]}
                    />
                  </View>
                  <Span>
                    {Math.round(progress * 100).toLocaleString("fa-IR")}٪
                  </Span>
                </View>
              )}
              <View style={styles.buttons}>
                {!ready && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={downloading || !voiceNativeAvailable()}
                    onPress={startDownload}
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor: colors.mustard,
                        borderRadius: Math.min(colors.radiusControl, 18),
                        opacity: downloading ? 0.5 : 1,
                      },
                    ]}
                  >
                    {downloading ? (
                      <ActivityIndicator color={colors.onMustard} />
                    ) : (
                      <Span type="defaultBold" style={{ color: colors.onMustard }}>
                        دانلود مدل فارسی
                      </Span>
                    )}
                  </TouchableOpacity>
                )}
                {ready && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={removeModel}
                    style={[
                      styles.ghostBtn,
                      {
                        borderColor: colors.divider,
                        borderRadius: Math.min(colors.radiusControl, 18),
                      },
                    ]}
                  >
                    <Span type="defaultSemiBold">حذف مدل</Span>
                  </TouchableOpacity>
                )}
              </View>
              {!voiceNativeAvailable() && (
                <Span style={{ color: colors.muted }}>
                  ثبت صوتی فقط در نسخهٔ اندروید در دسترس است.
                </Span>
              )}
            </View>
          </SettingsCard>

          {!!status && (
            <>
              <Spacer height={16} />
              <Span type="defaultSemiBold">{status}</Span>
            </>
          )}

          <Spacer height={20} />
          <Span style={{ color: colors.muted }}>
            تشخیص گفتار با کتابخانهٔ متن‌باز tinyasr (لایسنس GPL-3.0-or-later)
            انجام می‌شود. این قابلیت آزمایشی است؛ دقت و سرعتش روی گوشی تو با
            تست خودت معلوم می‌شود.
          </Span>
        </Div>
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, direction: "rtl", paddingHorizontal: 18 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  rowText: { flex: 1, gap: 4 },
  block: { gap: 10, paddingVertical: 16, paddingHorizontal: 18 },
  buttons: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  primaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    minWidth: 160,
  },
  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    borderWidth: 1,
  },
  progressWrap: { gap: 6 },
  progressTrack: { height: 8, borderRadius: 999, overflow: "hidden", direction: "ltr" },
  progressFill: { height: "100%", borderRadius: 999 },
});
