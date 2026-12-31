import { Div, IconSymbol, Mother, Spacer, Span } from "@/components/Elements";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsIconBadge,
  SettingsPageHeader,
  type SettingsIoniconsName,
} from "@/components/pageParts/SettingsTemplate";
import { PressableScale, Reveal } from "@/components/WinUI";
import { loadAppLockConfig } from "@/hooks/appLock";
import { loadVoiceEnabled, loadVoiceMethod, type VoiceMethod } from "@/hooks/AI/tinyAsr";
import { useColors } from "@/hooks/useColorScheme";
import { useUserName } from "@/hooks/useUserName";
import Constants from "expo-constants";
import { router, useFocusEffect, type Href } from "expo-router";
import { Fragment, useCallback, useMemo, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type SettingsItem = {
  title: string;
  subtitle: string;
  route: Href;
  icon: SettingsIoniconsName;
  keywords: string;
};

type SettingsGroup = {
  id: string;
  title: string;
  subtitle: string;
  icon: SettingsIoniconsName;
  items: SettingsItem[];
};

/**
 * Settings home (0.0.12): summary card, search and four groups agreed
 * with Morteza — assistant+voice, appearance+widget, data+security,
 * about (logs live in About). Every previous sub-page keeps its route;
 * nothing was removed, only regrouped.
 */
const GROUPS: SettingsGroup[] = [
  {
    id: "assistant-voice",
    title: "دستیار و ثبت صوتی",
    subtitle: "کلید API، مدل، روش جمنای یا tinyasr",
    icon: "sparkles-outline",
    items: [
      {
        title: "دستیار هوش مصنوعی",
        subtitle: "کلید API و انتخاب مدل",
        route: "/ai-settings",
        icon: "sparkles-outline",
        keywords: "دستیار هوش مصنوعی کلید api مدل جمنای gemini",
      },
      {
        title: "ثبت صوتی آزمایشی",
        subtitle: "روش جمنای یا tinyasr و مدل فارسی",
        route: "/voice-settings",
        icon: "mic-outline",
        keywords: "ثبت صوتی صدا میکروفون جمنای tinyasr مدل فارسی آفلاین",
      },
    ],
  },
  {
    id: "appearance-widget",
    title: "ظاهر و ویجت",
    subtitle: "سبک، رنگ، انیمیشن، ویجت و دکمهٔ سریع",
    icon: "color-palette-outline",
    items: [
      {
        title: "ظاهر برنامه",
        subtitle: "سبک، پالت، روشن/تیره، انیمیشن و اسم تو",
        route: "/appearance",
        icon: "color-palette-outline",
        keywords: "ظاهر سبک پالت رنگ تم روشن تیره انیمیشن اسم winui pixel glass",
      },
      {
        title: "ویجت و دکمهٔ سریع",
        subtitle: "ثبت صوتی از صفحهٔ اصلی و پنل اعلان‌ها",
        route: "/widget-settings",
        icon: "grid-outline",
        keywords: "ویجت دکمه سریع پنل اعلان میانبر صفحه اصلی ثبت صوتی",
      },
    ],
  },
  {
    id: "data-security",
    title: "داده‌ها و امنیت",
    subtitle: "پشتیبان، بازگردانی، قفل و اثر انگشت",
    icon: "shield-checkmark-outline",
    items: [
      {
        title: "داده‌ها و پشتیبان",
        subtitle: "خروجی، بازگردانی و پاک‌کردن داده‌ها",
        route: "/data",
        icon: "file-tray-full-outline",
        keywords: "داده پشتیبان بکاپ بازگردانی ایمپورت خروجی csv",
      },
      {
        title: "قفل برنامه",
        subtitle: "رمز ورود و باز کردن با اثر انگشت",
        route: "/lock-settings",
        icon: "lock-closed-outline",
        keywords: "قفل رمز اثر انگشت امنیت ورود پین",
      },
      {
        title: "دسته‌بندی‌ها",
        subtitle: "دسته‌های درآمد و هزینه",
        route: "/categories",
        icon: "pricetags-outline",
        keywords: "دسته بندی دسته درآمد هزینه",
      },
      {
        title: "یادآورها",
        subtitle: "یادآوری بده‌بستون‌ها",
        route: "/reminders",
        icon: "notifications-outline",
        keywords: "یادآور اعلان بده بستون قرض",
      },
    ],
  },
  {
    id: "about",
    title: "درباره",
    subtitle: "نسخه، لاگ‌ها، لایسنس و گیت‌هاب",
    icon: "information-circle-outline",
    items: [
      {
        title: "دربارهٔ نیست",
        subtitle: "نسخه، لایسنس‌ها و مخزن‌های گیت‌هاب",
        route: "/about",
        icon: "information-circle-outline",
        keywords: "درباره نسخه لایسنس گیت هاب github para مخزن",
      },
      {
        title: "لاگ‌ها",
        subtitle: "لاگ محلی، اشتراک‌گذاری و پاک‌کردن",
        route: "/logs",
        icon: "document-text-outline",
        keywords: "لاگ گزارش خطا اشتراک گذاری",
      },
      {
        title: "راهنما",
        subtitle: "چطور با نیست کار کنم؟",
        route: "/help",
        icon: "book-outline",
        keywords: "راهنما آموزش کمک",
      },
      {
        title: "امانت‌داری",
        subtitle: "حریم خصوصی و داده‌های تو",
        route: "/privacy",
        icon: "shield-outline",
        keywords: "امانت داری حریم خصوصی privacy داده",
      },
    ],
  },
];

const normalize = (s: string) =>
  s.replace(/[ي]/g, "ی").replace(/[ك]/g, "ک").trim().toLowerCase();

export default function SettingsPage() {
  const colors = useColors();
  const { name } = useUserName();
  const [query, setQuery] = useState("");
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [lockEnabled, setLockEnabled] = useState<boolean | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean | null>(null);
  const [voiceMethod, setVoiceMethod] = useState<VoiceMethod>("tinyasr");

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([loadAppLockConfig(), loadVoiceEnabled(), loadVoiceMethod()])
        .then(([lock, enabled, method]) => {
          if (!alive) return;
          setLockEnabled(lock.enabled);
          setVoiceEnabled(enabled);
          setVoiceMethod(method);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  const version = Constants.expoConfig?.version ?? "";
  const searching = normalize(query).length > 0;
  const results = useMemo(() => {
    if (!searching) return [];
    const q = normalize(query);
    return GROUPS.flatMap((g) =>
      g.items
        .filter(
          (item) =>
            normalize(item.title).includes(q) ||
            normalize(item.subtitle).includes(q) ||
            normalize(item.keywords).includes(q) ||
            normalize(g.title).includes(q),
        )
        .map((item) => ({ group: g, item })),
    );
  }, [query, searching]);

  const renderItem = (item: SettingsItem, groupTitle?: string) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={item.title}
      activeOpacity={0.7}
      onPress={() => router.navigate(item.route)}
      style={styles.listItem}
    >
      <Div style={styles.itemContent}>
        <SettingsIconBadge icon={item.icon} />
        <Div style={styles.itemText}>
          <Span type="defaultSemiBold" style={styles.itemTitle}>
            {item.title}
          </Span>
          <Span style={[styles.itemSubtitle, { color: colors.muted }]}>
            {groupTitle ? `${groupTitle} · ${item.subtitle}` : item.subtitle}
          </Span>
        </Div>
      </Div>
      <IconSymbol
        type="Ionicons"
        name="chevron-back-outline"
        size={20}
        color={colors.muted}
      />
    </TouchableOpacity>
  );

  return (
    <Mother>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Div style={styles.container}>
          <Spacer height={20} />
          <SettingsPageHeader icon="settings-outline" title="تنظیمات" />
          <Spacer height={18} />

          {/* Summary card: logo, name, version, lock + voice status. */}
          <Reveal index={0}>
            <SettingsCard style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <View
                  style={[
                    styles.logoFrame,
                    {
                      backgroundColor: colors.infoBackground,
                      borderRadius: Math.min(colors.radiusCard, 22),
                    },
                  ]}
                >
                  <Image
                    source={require("@/assets/images/icon.png")}
                    style={styles.logo}
                    accessibilityLabel="لوگوی نیست"
                  />
                </View>
                <View style={styles.summaryText}>
                  <Span type="title" style={styles.summaryName} numberOfLines={1}>
                    {name ?? "نیست"}
                  </Span>
                  <Span style={{ color: colors.muted }}>
                    nist نسخهٔ {version}
                  </Span>
                </View>
              </View>
              <View style={styles.chipsRow}>
                <View
                  style={[
                    styles.chip,
                    { borderColor: colors.divider, backgroundColor: colors.infoBackground },
                  ]}
                >
                  <IconSymbol
                    type="Ionicons"
                    name={lockEnabled ? "lock-closed" : "lock-open-outline"}
                    size={15}
                    color={colors.tint}
                  />
                  <Span style={[styles.chipText, { color: colors.text }]}>
                    {lockEnabled === null
                      ? "قفل برنامه"
                      : lockEnabled
                        ? "قفل روشن"
                        : "قفل خاموش"}
                  </Span>
                </View>
                <View
                  style={[
                    styles.chip,
                    { borderColor: colors.divider, backgroundColor: colors.infoBackground },
                  ]}
                >
                  <IconSymbol
                    type="Ionicons"
                    name="mic-outline"
                    size={15}
                    color={colors.tint}
                  />
                  <Span style={[styles.chipText, { color: colors.text }]}>
                    {voiceEnabled === null
                      ? "ثبت صوتی"
                      : voiceEnabled
                        ? `ثبت صوتی: ${voiceMethod === "gemini" ? "جمنای" : "tinyasr"}`
                        : "ثبت صوتی خاموش"}
                  </Span>
                </View>
              </View>
            </SettingsCard>
          </Reveal>

          <Spacer height={14} />

          {/* Search across every settings item. */}
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: colors.card,
                borderColor: colors.divider,
                borderRadius: Math.min(colors.radiusControl + 8, 24),
              },
            ]}
          >
            <IconSymbol
              type="Ionicons"
              name="search-outline"
              size={20}
              color={colors.muted}
            />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="جستجوی تنظیمات"
              placeholderTextColor={colors.muted}
              accessibilityLabel="جستجوی تنظیمات"
              returnKeyType="search"
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searching ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="پاک‌کردن جستجو"
                onPress={() => setQuery("")}
                style={styles.clearButton}
              >
                <IconSymbol
                  type="Ionicons"
                  name="close-circle"
                  size={20}
                  color={colors.muted}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          <Spacer height={16} />

          {searching ? (
            <SettingsCard>
              {results.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Span style={{ color: colors.muted }}>
                    چیزی با «{query.trim()}» پیدا نشد.
                  </Span>
                </View>
              ) : (
                results.map(({ group, item }, index) => (
                  <Fragment key={`${group.id}-${String(item.route)}-${item.title}`}>
                    {renderItem(item, group.title)}
                    {index < results.length - 1 && <SettingsCardDivider />}
                  </Fragment>
                ))
              )}
            </SettingsCard>
          ) : (
            GROUPS.map((group, groupIndex) => {
              const open = openGroup === group.id;
              return (
                <Reveal key={group.id} index={groupIndex + 1} style={styles.groupWrap}>
                  <SettingsCard>
                    <PressableScale
                      accessibilityLabel={group.title}
                      onPress={() => setOpenGroup(open ? null : group.id)}
                      style={styles.groupHeader}
                    >
                      <SettingsIconBadge icon={group.icon} size={22} />
                      <View style={styles.itemText}>
                        <Span type="defaultSemiBold" style={styles.groupTitle}>
                          {group.title}
                        </Span>
                        <Span style={[styles.itemSubtitle, { color: colors.muted }]}>
                          {group.subtitle}
                        </Span>
                      </View>
                      <IconSymbol
                        type="Ionicons"
                        name={open ? "chevron-up-outline" : "chevron-down-outline"}
                        size={20}
                        color={colors.muted}
                      />
                    </PressableScale>
                    {open ? (
                      <>
                        <SettingsCardDivider />
                        {group.items.map((item, index) => (
                          <Fragment key={`${String(item.route)}-${item.title}`}>
                            {renderItem(item)}
                            {index < group.items.length - 1 && (
                              <SettingsCardDivider />
                            )}
                          </Fragment>
                        ))}
                      </>
                    ) : null}
                  </SettingsCard>
                </Reveal>
              );
            })
          )}

          <Spacer height={20} />
          <Span type="subtitle" style={[styles.version, { color: colors.muted }]}>
            نسخه {process.env.EXPO_OS}_{version}_
            {Constants.expoConfig?.android?.versionCode}
          </Span>
          <Spacer height={20} />
        </Div>
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  container: { flex: 1, direction: "rtl" },
  summaryCard: { padding: 18, rowGap: 14 },
  summaryRow: { flexDirection: "row", alignItems: "center", columnGap: 14 },
  logoFrame: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: 52, height: 52, borderRadius: 16 },
  summaryText: { flex: 1, rowGap: 2 },
  summaryName: { fontSize: 24 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    minHeight: 32,
  },
  chipText: { fontSize: 13 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    textAlign: "right",
    paddingVertical: 12,
  },
  clearButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  groupWrap: { marginBottom: 12 },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    minHeight: 72,
  },
  groupTitle: { fontSize: 17 },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    minHeight: 64,
  },
  itemContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    columnGap: 12,
  },
  itemText: { flex: 1, rowGap: 2 },
  itemTitle: { flexShrink: 1, fontSize: 16, textAlign: "right" },
  itemSubtitle: { fontSize: 13, lineHeight: 20, textAlign: "right" },
  emptyBox: { padding: 18, alignItems: "center" },
  version: { alignSelf: "center", textAlign: "center" },
});
