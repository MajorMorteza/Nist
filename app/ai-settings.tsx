import { Div, Mother, Spacer, Span } from "@/components/Elements";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsIconBadge,
  SettingsPageHeader,
} from "@/components/pageParts/SettingsTemplate";
import {
  AI_PROVIDERS,
  deleteAiKey,
  fetchAiModels,
  hasAiKey,
  loadAiSettings,
  providerById,
  saveAiSettings,
  setAiKey,
  testAssistantConnection,
  type AiProviderId,
  type AiSettings,
  type SummaryConsent,
} from "@/hooks/AI/aiAssistant";
import { useColors } from "@/hooks/useColorScheme";
import { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CONSENT_OPTIONS: { id: SummaryConsent; label: string; hint: string }[] = [
  {
    id: "ask",
    label: "هر بار بپرس",
    hint: "قبل از ارسال خلاصهٔ مالی، متن دقیقش را می‌بینی و اجازه می‌دهی.",
  },
  {
    id: "always",
    label: "همیشه اجازه دارم",
    hint: "خلاصهٔ تجمیعی بدون پرسش فرستاده می‌شود.",
  },
  {
    id: "never",
    label: "هرگز نفرست",
    hint: "هیچ خلاصهٔ مالی برای مدل فرستاده نمی‌شود.",
  },
];

export default function AiSettingsPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [keyDraft, setKeyDraft] = useState("");
  const [keySaved, setKeySaved] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [modelSearch, setModelSearch] = useState("");
  const [modelsBusy, setModelsBusy] = useState(false);
  const [modelsError, setModelsError] = useState("");

  const refreshModels = async (s: AiSettings, keyOverride?: string) => {
    setModelsBusy(true);
    setModelsError("");
    try {
      const list = await fetchAiModels(s, keyOverride);
      setModels(list);
      setModelSearch("");
    } catch (e: any) {
      setModels([]);
      setModelsError(
        e?.message || "گرفتن فهرست مدل‌ها ناموفق بود؛ نام مدل را دستی وارد کن.",
      );
    } finally {
      setModelsBusy(false);
    }
  };

  useEffect(() => {
    loadAiSettings().then(async (s) => {
      setSettings(s);
      const saved = await hasAiKey(s.provider);
      setKeySaved(saved);
      if (saved) refreshModels(s);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!settings) {
    return (
      <Mother>
        <Span>در حال بارگذاری…</Span>
      </Mother>
    );
  }

  const provider = providerById(settings.provider);

  const update = async (next: AiSettings) => {
    setSettings(next);
    await saveAiSettings(next);
  };

  const pickProvider = async (id: AiProviderId) => {
    const p = providerById(id);
    const next: AiSettings = {
      ...settings,
      provider: id,
      model: p.defaultModel,
      baseUrl: p.defaultBaseUrl,
    };
    await update(next);
    setKeyDraft("");
    setModels([]);
    setModelsError("");
    const saved = await hasAiKey(id);
    setKeySaved(saved);
    setStatus("");
    if (saved) refreshModels(next);
  };

  const saveKey = async () => {
    if (!keyDraft.trim()) return;
    setBusy(true);
    try {
      await setAiKey(settings.provider, keyDraft);
      setKeyDraft("");
      setKeySaved(true);
      setStatus("کلید رمزنگاری‌شده روی گوشی ذخیره شد؛ در حال گرفتن فهرست مدل‌ها…");
      refreshModels(settings);
    } catch (e: any) {
      setStatus(e?.message || "ذخیرهٔ کلید ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setStatus("در حال تست اتصال…");
    try {
      await saveAiSettings(settings);
      if (keyDraft.trim()) await setAiKey(settings.provider, keyDraft);
      await testAssistantConnection(settings, keyDraft);
      if (keyDraft.trim()) {
        setKeyDraft("");
        setKeySaved(true);
      }
      setStatus("اتصال برقرار است ✅");
    } catch (e: any) {
      setStatus(e?.message || "تست اتصال ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const removeKey = () => {
    Alert.alert(
      "حذف کلید",
      "کلید ذخیره‌شدهٔ این ارائه‌دهنده از گوشی حذف شود؟",
      [
        { text: "لغو", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            await deleteAiKey(settings.provider);
            setKeySaved(false);
            setKeyDraft("");
            setModels([]);
            setStatus("کلید حذف شد.");
          },
        },
      ],
    );
  };

  const inputStyle = [
    styles.input,
    {
      color: colors.text,
      backgroundColor: colors.cardAlt,
      borderColor: colors.divider,
      borderRadius: Math.min(colors.radiusControl, 18),
    },
  ];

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
          icon="sparkles-outline"
          title="دستیار هوش مصنوعی"
          subtitle="با کلید API خودت کار می‌کند؛ کلید فقط رمزنگاری‌شده روی گوشی خودت می‌ماند."
          showAiButton={false}
        />
        <Spacer height={20} />

        <SettingsCard>
          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="sparkles-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                ارائه‌دهنده
              </Span>
            </Div>
            <View style={styles.chips}>
              {AI_PROVIDERS.map((p) => {
                const active = p.id === settings.provider;
                return (
                  <TouchableOpacity
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => pickProvider(p.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? colors.tabIconActiveBackground
                          : colors.cardAlt,
                        borderColor: colors.divider,
                        borderRadius: 999,
                      },
                    ]}
                  >
                    <Span
                      type="defaultSemiBold"
                      style={{ color: active ? "#ffffff" : colors.text }}
                    >
                      {p.title}
                    </Span>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Span style={[styles.hint, { color: colors.muted }]}>
              {provider.hintFa}
            </Span>
            {settings.provider === "gemini" && (
              <TouchableOpacity
                accessibilityRole="link"
                onPress={() =>
                  Linking.openURL("https://aistudio.google.com/apikey")
                }
              >
                <Span type="link">گرفتن کلید رایگان Gemini</Span>
              </TouchableOpacity>
            )}
          </Div>

          <SettingsCardDivider />

          <Div style={styles.section}>
            <View style={styles.rowBetween}>
              <Span type="defaultSemiBold">مدل</Span>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="تازه‌سازی فهرست مدل‌ها"
                disabled={modelsBusy || (!keySaved && !keyDraft.trim())}
                onPress={() => refreshModels(settings, keyDraft)}
                style={[
                  styles.ghostBtn,
                  {
                    borderColor: colors.divider,
                    borderRadius: Math.min(colors.radiusControl, 18),
                    opacity:
                      modelsBusy || (!keySaved && !keyDraft.trim()) ? 0.45 : 1,
                  },
                ]}
              >
                <Span type="defaultSemiBold">
                  {modelsBusy ? "در حال گرفتن…" : "↻ فهرست مدل‌ها"}
                </Span>
              </TouchableOpacity>
            </View>
            {!keySaved && !keyDraft.trim() && (
              <Span style={[styles.hint, { color: colors.muted }]}>
                اول کلید API را وارد و ذخیره کن تا فهرست مدل‌های همین
                ارائه‌دهنده با کلید خودت گرفته شود.
              </Span>
            )}
            {!!modelsError && (
              <Span style={[styles.hint, { color: colors.theRed }]}>
                {modelsError}
              </Span>
            )}
            {models.length > 0 && (
              <>
                <TextInput
                  value={modelSearch}
                  onChangeText={setModelSearch}
                  placeholder={`جست‌وجو میان ${models.length} مدل…`}
                  placeholderTextColor={colors.placeHolderColor}
                  accessibilityLabel="جست‌وجوی مدل"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={inputStyle}
                />
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator
                  style={[
                    styles.modelList,
                    {
                      borderColor: colors.divider,
                      borderRadius: Math.min(colors.radiusCard, 18),
                    },
                  ]}
                >
                  {models
                    .filter((m) =>
                      m.toLowerCase().includes(modelSearch.trim().toLowerCase()),
                    )
                    .map((m) => {
                      const active = m === settings.model;
                      return (
                        <TouchableOpacity
                          key={m}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={`مدل ${m}`}
                          onPress={() => update({ ...settings, model: m })}
                          style={[
                            styles.modelRow,
                            {
                              backgroundColor: active
                                ? colors.infoBackground
                                : "transparent",
                            },
                          ]}
                        >
                          <Span
                            type={active ? "defaultBold" : "default"}
                            style={styles.modelName}
                          >
                            {m}
                          </Span>
                          {active && (
                            <Span type="defaultBold" style={{ color: colors.tint }}>
                              ✓
                            </Span>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                </ScrollView>
              </>
            )}
            <Span style={[styles.hint, { color: colors.muted }]}>
              مدل انتخابی: {settings.model || "—"} (یا نام مدل را دستی وارد کن)
            </Span>
            <TextInput
              value={settings.model}
              onChangeText={(model) => setSettings({ ...settings, model })}
              onBlur={() => saveAiSettings(settings)}
              placeholder={provider.defaultModel || "نام مدل"}
              placeholderTextColor={colors.placeHolderColor}
              accessibilityLabel="مدل"
              autoCapitalize="none"
              autoCorrect={false}
              style={inputStyle}
            />
            <Span type="defaultSemiBold">آدرس پایه</Span>
            <TextInput
              value={settings.baseUrl}
              onChangeText={(baseUrl) => setSettings({ ...settings, baseUrl })}
              onBlur={() => saveAiSettings(settings)}
              placeholder={provider.defaultBaseUrl || "https://…/v1"}
              placeholderTextColor={colors.placeHolderColor}
              accessibilityLabel="آدرس پایه"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={inputStyle}
            />
          </Div>

          <SettingsCardDivider />

          <Div style={styles.section}>
            <Span type="defaultSemiBold">کلید API</Span>
            <Span style={[styles.hint, { color: colors.muted }]}>
              {keySaved
                ? "برای این ارائه‌دهنده کلید ذخیره شده است. برای جایگزینی، کلید تازه را وارد و ذخیره کن."
                : "کلید با Android Keystore رمزنگاری می‌شود و در متن ساده ذخیره نمی‌شود."}
            </Span>
            <TextInput
              value={keyDraft}
              onChangeText={setKeyDraft}
              placeholder="کلید API"
              placeholderTextColor={colors.placeHolderColor}
              accessibilityLabel="کلید API"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              style={inputStyle}
            />
            <View style={styles.row}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={busy || !keyDraft.trim()}
                onPress={saveKey}
                style={[
                  styles.primaryBtn,
                  {
                    backgroundColor: colors.mustard,
                    borderRadius: Math.min(colors.radiusControl, 18),
                    opacity: busy || !keyDraft.trim() ? 0.45 : 1,
                  },
                ]}
              >
                <Span type="defaultBold" style={{ color: colors.onMustard }}>
                  ذخیرهٔ کلید
                </Span>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={busy}
                onPress={test}
                style={[
                  styles.ghostBtn,
                  {
                    borderColor: colors.divider,
                    borderRadius: Math.min(colors.radiusControl, 18),
                    opacity: busy ? 0.45 : 1,
                  },
                ]}
              >
                <Span type="defaultSemiBold">تست اتصال</Span>
              </TouchableOpacity>
              {keySaved && (
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={removeKey}
                  style={[
                    styles.ghostBtn,
                    {
                      borderColor: colors.divider,
                      borderRadius: Math.min(colors.radiusControl, 18),
                    },
                  ]}
                >
                  <Span type="defaultSemiBold" style={{ color: colors.theRed }}>
                    حذف کلید
                  </Span>
                </TouchableOpacity>
              )}
            </View>
            {!!status && <Span style={{ color: colors.muted }}>{status}</Span>}
          </Div>

          <SettingsCardDivider />

          <Div style={styles.section}>
            <Div style={styles.sectionHeader}>
              <SettingsIconBadge icon="shield-checkmark-outline" />
              <Span type="defaultSemiBold" style={styles.sectionTitle}>
                حریم خصوصی و خلاصهٔ مالی
              </Span>
            </Div>
            <Span style={[styles.hint, { color: colors.muted }]}>
              پیام‌هایی که خودت می‌نویسی برای همان ارائه‌دهنده‌ای فرستاده
              می‌شود که انتخاب کرده‌ای. خلاصهٔ مالی فقط تجمیعی است (موجودی،
              درآمد و هزینهٔ ماه، دسته‌های پرهزینه و مجموع بده‌بستون) و اسم
              اشخاص یا جزئیات تراکنش‌ها را ندارد. ثبت تراکنش همیشه اول
              پیش‌نمایش و تأیید خودت را می‌خواهد.
            </Span>
            {CONSENT_OPTIONS.map((opt) => {
              const active = settings.summaryConsent === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() =>
                    update({ ...settings, summaryConsent: opt.id })
                  }
                  style={[
                    styles.option,
                    {
                      backgroundColor: active
                        ? colors.infoBackground
                        : colors.cardAlt,
                      borderColor: active ? colors.tint : colors.divider,
                      borderRadius: Math.min(colors.radiusCard, 18),
                    },
                  ]}
                >
                  <Span type="defaultSemiBold">{opt.label}</Span>
                  <Span style={[styles.hint, { color: colors.muted }]}>
                    {opt.hint}
                  </Span>
                </TouchableOpacity>
              );
            })}
          </Div>
        </SettingsCard>
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { direction: "rtl" },
  section: { padding: 18, gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", columnGap: 12 },
  sectionTitle: { flexShrink: 1, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14 },
  hint: { fontSize: 13, lineHeight: 22 },
  input: {
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontFamily: "VazirRegular",
    fontSize: 15,
    textAlign: "right",
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  modelList: { borderWidth: 1, maxHeight: 260 },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  modelName: { flexShrink: 1, fontSize: 14 },
  primaryBtn: { paddingVertical: 12, paddingHorizontal: 18, alignItems: "center" },
  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    borderWidth: 1,
  },
  option: { borderWidth: 1, padding: 14, gap: 4 },
});
