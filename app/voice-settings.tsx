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
  loadVoiceMethod,
  modelStatus,
  saveVoiceEnabled,
  saveVoiceMethod,
  voiceNativeAvailable,
  type VoiceMethod,
} from "@/hooks/AI/tinyAsr";
import { router } from "expo-router";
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
  const [method, setMethod] = useState<VoiceMethod>("tinyasr");
  const [ready, setReady] = useState<boolean | null>(null);
  const [bytes, setBytes] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");

  const refresh = async () => {
    const [en, st, selectedMethod] = await Promise.all([
      loadVoiceEnabled(),
      modelStatus(),
      loadVoiceMethod(),
    ]);
    setEnabled(en);
    setMethod(selectedMethod);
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

  const chooseMethod = async (value: VoiceMethod) => {
    setMethod(value);
    await saveVoiceMethod(value);
    setStatus(
      value === "gemini"
        ? "روش جمنای انتخاب شد؛ صدا برای پردازش به سرور گوگل می‌رود و کلید Gemini لازم است."
        : "روش tinyasr انتخاب شد؛ صدا آفلاین و فقط روی همین گوشی پردازش می‌شود.",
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
            روش ثبت صوتی را خودت انتخاب کن. در هر دو روش، نتیجه قبل از ثبت
            تراکنش پیش‌نمایش و تأیید تو را می‌خواهد و بدون تأییدت چیزی ثبت
            نمی‌شود.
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
              <Span type="defaultSemiBold">روش ثبت صوتی</Span>
              <TouchableOpacity
                accessibilityRole="radio"
                accessibilityState={{ selected: method === "gemini" }}
                accessibilityLabel="جمنای آنلاین"
                onPress={() => chooseMethod("gemini")}
                style={[
                  styles.methodOption,
                  {
                    backgroundColor:
                      method === "gemini" ? colors.mustard : colors.card,
                    borderColor:
                      method === "gemini" ? colors.mustard : colors.divider,
                    borderRadius: Math.min(colors.radiusControl, 18),
                  },
                ]}
              >
                <View
                  style={[
                    styles.radio,
                    {
                      borderColor:
                        method === "gemini" ? colors.onMustard : colors.muted,
                      backgroundColor:
                        method === "gemini" ? colors.onMustard : "transparent",
                    },
                  ]}
                />
                <View style={styles.methodText}>
                  <Span
                    type="defaultBold"
                    style={{
                      color: method === "gemini" ? colors.onMustard : colors.text,
                    }}
                  >
                    جمنای (آنلاین)
                  </Span>
                  <Span
                    style={{
                      color: method === "gemini" ? colors.onMustard : colors.muted,
                    }}
                  >
                    صدا به سرور گوگل فرستاده می‌شود؛ اینترنت و کلید Gemini
                    لازم است و مبلغ و دسته را خودش درمی‌آورد.
                  </Span>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="radio"
                accessibilityState={{ selected: method === "tinyasr" }}
                accessibilityLabel="tinyasr آفلاین"
                onPress={() => chooseMethod("tinyasr")}
                style={[
                  styles.methodOption,
                  {
                    backgroundColor:
                      method === "tinyasr" ? colors.mustard : colors.card,
                    borderColor:
                      method === "tinyasr" ? colors.mustard : colors.divider,
                    borderRadius: Math.min(colors.radiusControl, 18),
                  },
                ]}
              >
                <View
                  style={[
                    styles.radio,
                    {
                      borderColor:
                        method === "tinyasr" ? colors.onMustard : colors.muted,
                      backgroundColor:
                        method === "tinyasr" ? colors.onMustard : "transparent",
                    },
                  ]}
                />
                <View style={styles.methodText}>
                  <Span
                    type="defaultBold"
                    style={{
                      color: method === "tinyasr" ? colors.onMustard : colors.text,
                    }}
                  >
                    tinyasr (آفلاین)
                  </Span>
                  <Span
                    style={{
                      color: method === "tinyasr" ? colors.onMustard : colors.muted,
                    }}
                  >
                    صدا و متن آن فقط روی همین گوشی و آفلاین پردازش می‌شود و
                    خصوصی می‌ماند؛ پیش‌نمایش هم روی گوشی ساخته می‌شود و بدون
                    انتخاب خودت چیزی آنلاین فرستاده نمی‌شود. مدل فارسی باید
                    دانلود شده باشد.
                  </Span>
                </View>
              </TouchableOpacity>
            </View>
            {method === "gemini" ? (
              <>
                <SettingsCardDivider />
                <View style={styles.block}>
                  <Span type="defaultSemiBold">کلید و مدل جمنای</Span>
                  <Span style={{ color: colors.muted }}>
                    برای این روش، ارائه‌دهندهٔ دستیار باید Google Gemini باشد
                    و کلید و مدلش تنظیم شده باشد. کلید فقط رمزنگاری‌شده روی
                    گوشی خودت می‌ماند.
                  </Span>
                  <View style={styles.buttons}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => router.navigate("/ai-settings")}
                      style={[
                        styles.primaryBtn,
                        {
                          backgroundColor: colors.mustard,
                          borderRadius: Math.min(colors.radiusControl, 18),
                        },
                      ]}
                    >
                      <Span type="defaultBold" style={{ color: colors.onMustard }}>
                        تنظیم کلید جمنای
                      </Span>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : (
              <>
                <SettingsCardDivider />
                <View style={styles.block}>
                  <Span type="defaultSemiBold">مدل فارسی tinyasr</Span>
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
              </>
            )}
          </SettingsCard>

          <Spacer height={16} />
          <SettingsCard>
            <View style={styles.block}>
              <Span type="defaultSemiBold">ثبت سریع بدون باز کردن نیست</Span>
              <Span style={{ color: colors.muted }}>
                ویجت «ثبت صوتی» را از بخش ویجت‌های صفحهٔ اصلی به صفحه‌ات اضافه
                کن؛ یا پنل اعلان‌ها را پایین بکش، ویرایش دکمه‌های سریع را بزن
                و دکمهٔ «ثبت صوتی» نیست را به پنل اضافه کن. روی آیکون نیست هم
                می‌توانی نگه داری و میانبر «ثبت صوتی» را بزنی. هر سه مستقیم
                ضبط را با روش انتخاب‌شده شروع می‌کنند و نتیجه قبل از ثبت،
                پیش‌نمایش و تأیید تو را می‌خواهد.
              </Span>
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
            تشخیص آفلاین با کتابخانهٔ متن‌باز tinyasr (لایسنس
            GPL-3.0-or-later) انجام می‌شود. ثبت صوتی آزمایشی است؛ دقت و
            سرعت هر روش روی گوشی تو با تست خودت معلوم می‌شود.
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
  methodOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    minHeight: 72,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  methodText: { flex: 1, gap: 3 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 999,
    borderWidth: 2,
  },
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
