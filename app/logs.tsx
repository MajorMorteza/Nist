import { Div, Mother, Spacer, Span } from "@/components/Elements";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsPageHeader,
} from "@/components/pageParts/SettingsTemplate";
import {
  buildLogExportText,
  clearLogs,
  copyTextToClipboard,
  formatLogTime,
  logLevelLabel,
  readLogEntries,
  type LogEntry,
  type LogLevel,
} from "@/hooks/appLog";
import { useColors } from "@/hooks/useColorScheme";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Filter = "all" | LogLevel;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "info", label: "اطلاع" },
  { id: "warn", label: "هشدار" },
  { id: "error", label: "خطا" },
];

export default function LogsPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [entries, setEntries] = useState<LogEntry[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [status, setStatus] = useState("");

  const refresh = useCallback(async () => {
    setEntries(await readLogEntries());
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => setEntries([]));
    }, [refresh]),
  );

  const visible = (entries ?? []).filter(
    (e) => filter === "all" || e.level === filter,
  );

  const levelColors = (level: LogLevel) =>
    level === "error"
      ? { bg: colors.dangerBackground, fg: colors.text }
      : level === "warn"
        ? { bg: colors.warningBackground, fg: colors.text }
        : { bg: colors.infoBackground, fg: colors.text };

  const shareLogs = async () => {
    try {
      const text = await buildLogExportText();
      await Share.share({ title: "لاگ نیست", message: text });
    } catch {
      setStatus("اشتراک‌گذاری ناموفق بود؛ دوباره تلاش کن.");
    }
  };

  const copyLogs = async () => {
    const text = await buildLogExportText();
    const ok = await copyTextToClipboard(text);
    setStatus(ok ? "لاگ کپی شد ✅" : "کپی در این نسخه در دسترس نیست؛ از اشتراک‌گذاری استفاده کن.");
  };

  const confirmClear = () => {
    Alert.alert("پاک کردن لاگ‌ها؟", "همهٔ لاگ‌های ذخیره‌شده روی گوشی پاک می‌شود.", [
      { text: "نه", style: "cancel" },
      {
        text: "پاک کن",
        style: "destructive",
        onPress: async () => {
          await clearLogs();
          setStatus("لاگ‌ها پاک شد.");
          await refresh();
        },
      },
    ]);
  };

  const header = (
    <Div style={styles.container}>
      <Spacer height={20} />
      <SettingsPageHeader icon="document-text-outline" title="لاگ‌ها" />
      <Spacer height={16} />
      <Span style={{ color: colors.muted }}>
        لاگ فقط روی همین گوشی ذخیره می‌شود و هیچ‌وقت خودکار جایی فرستاده
        نمی‌شود. مبلغ، متن تراکنش، نام و کلید API در لاگ نیست؛ فقط رویداد و
        خطای فنی ثبت می‌شود تا وقتی چیزی گیر کرد، علتش معلوم باشد. برای
        فرستادن، خودت اشتراک‌گذاری یا کپی کن.
      </Span>
      <Spacer height={20} />

      <View style={styles.buttons}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={shareLogs}
          style={[
            styles.primaryBtn,
            {
              backgroundColor: colors.mustard,
              borderRadius: Math.min(colors.radiusControl, 18),
            },
          ]}
        >
          <Span type="defaultBold" style={{ color: colors.onMustard }}>
            اشتراک‌گذاری لاگ
          </Span>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={copyLogs}
          style={[
            styles.ghostBtn,
            {
              borderColor: colors.divider,
              borderRadius: Math.min(colors.radiusControl, 18),
            },
          ]}
        >
          <Span type="defaultSemiBold">کپی</Span>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={confirmClear}
          style={[
            styles.ghostBtn,
            {
              borderColor: colors.divider,
              borderRadius: Math.min(colors.radiusControl, 18),
            },
          ]}
        >
          <Span type="defaultSemiBold">پاک کردن لاگ‌ها</Span>
        </TouchableOpacity>
      </View>

      {!!status && (
        <>
          <Spacer height={12} />
          <Span type="defaultSemiBold">{status}</Span>
        </>
      )}

      <Spacer height={20} />
      <View style={styles.filters}>
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.tint : colors.card,
                  borderColor: colors.divider,
                  borderRadius: 999,
                },
              ]}
            >
              <Span
                type="defaultSemiBold"
                style={{ color: active ? colors.background : colors.text }}
              >
                {f.label}
              </Span>
            </TouchableOpacity>
          );
        })}
      </View>
      <Spacer height={16} />
    </Div>
  );

  return (
    <Mother>
      <FlatList
        data={visible}
        keyExtractor={(e, i) => `${e.t}-${i}`}
        ListHeaderComponent={header}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 16) + 16,
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Div style={styles.container}>
            <SettingsCard>
              <View style={styles.emptyBlock}>
                {entries === null ? (
                  <ActivityIndicator color={colors.tint} />
                ) : (
                  <Span style={{ color: colors.muted }}>
                    {filter === "all"
                      ? "هنوز لاگی ثبت نشده است."
                      : "در این سطح لاگی نیست؛ فیلتر «همه» را ببین."}
                  </Span>
                )}
              </View>
            </SettingsCard>
          </Div>
        }
        renderItem={({ item, index }) => {
          const c = levelColors(item.level);
          return (
            <Div style={styles.container}>
              <SettingsCard
                style={
                  index === 0
                    ? undefined
                    : { borderTopLeftRadius: 0, borderTopRightRadius: 0 }
                }
              >
                <View style={styles.entry}>
                  <View style={styles.entryHead}>
                    <View
                      style={[styles.levelChip, { backgroundColor: c.bg }]}
                    >
                      <Span type="defaultSemiBold" style={{ color: c.fg, fontSize: 12 }}>
                        {logLevelLabel(item.level)}
                      </Span>
                    </View>
                    <Span type="defaultSemiBold" style={styles.entryTag}>
                      {item.tag}
                    </Span>
                    <Span style={{ color: colors.muted, fontSize: 12 }}>
                      {formatLogTime(item.t)}
                    </Span>
                  </View>
                  <Span style={styles.entryMessage}>{item.message}</Span>
                </View>
                {index < visible.length - 1 && <SettingsCardDivider />}
              </SettingsCard>
            </Div>
          );
        }}
      />
    </Mother>
  );
}

const styles = StyleSheet.create({
  container: { direction: "rtl", paddingHorizontal: 18 },
  buttons: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  primaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
  },
  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    borderWidth: 1,
    minHeight: 48,
    justifyContent: "center",
  },
  filters: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    minHeight: 40,
    justifyContent: "center",
  },
  emptyBlock: { paddingVertical: 20, paddingHorizontal: 18, alignItems: "center" },
  entry: { gap: 6, paddingVertical: 12, paddingHorizontal: 18 },
  entryHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  levelChip: { borderRadius: 999, paddingVertical: 2, paddingHorizontal: 10 },
  entryTag: { flexShrink: 1 },
  entryMessage: { textAlign: "right" },
});
