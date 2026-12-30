import { Div, Mother, Spacer, Span } from "@/components/Elements";
import { PinDots, PinPad } from "@/components/PinPad";
import {
  SettingsCard,
  SettingsCardDivider,
  SettingsPageHeader,
} from "@/components/pageParts/SettingsTemplate";
import {
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  appLockNativeAvailable,
  biometricStatus,
  disableAppLock,
  enableAppLock,
  loadAppLockConfig,
  setAppLockBiometric,
  verifyPin,
  type AppLockConfig,
  type BiometricStatus,
} from "@/hooks/appLock";
import { useColors } from "@/hooks/useColorScheme";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Mode = "idle" | "set-new" | "confirm-new" | "verify-disable" | "verify-change";

const MODE_TITLE: Record<Exclude<Mode, "idle">, string> = {
  "set-new": "رمز جدید را وارد کن",
  "confirm-new": "رمز را دوباره وارد کن",
  "verify-disable": "برای خاموش کردن قفل، رمز فعلی را وارد کن",
  "verify-change": "برای تغییر رمز، اول رمز فعلی را وارد کن",
};

export default function LockSettingsPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<AppLockConfig | null>(null);
  const [bioStatus, setBioStatus] = useState<BiometricStatus>("unavailable");
  const [mode, setMode] = useState<Mode>("idle");
  const [pin, setPin] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [useBiometric, setUseBiometric] = useState(true);
  const [status, setStatus] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const [cfg, bio] = await Promise.all([loadAppLockConfig(), biometricStatus()]);
    setConfig(cfg);
    setBioStatus(bio);
    setUseBiometric(cfg.biometric || bio === "available");
  };

  useEffect(() => {
    refresh().catch(() => setConfig({ enabled: false, biometric: false, hasPin: false, pinLength: PIN_MIN_LENGTH }));
  }, []);

  const resetEntry = (next: Mode) => {
    setMode(next);
    setPin("");
    setStatus("");
  };

  const fail = (message: string) => {
    setPin("");
    setErrorTick((t) => t + 1);
    setStatus(message);
  };

  const confirmEntry = async () => {
    if (busy || pin.length < PIN_MIN_LENGTH) return;
    setBusy(true);
    try {
      if (mode === "set-new") {
        setFirstPin(pin);
        resetEntry("confirm-new");
        return;
      }
      if (mode === "confirm-new") {
        if (pin !== firstPin) {
          setFirstPin("");
          resetEntry("set-new");
          fail("دو رمز یکی نبودند؛ از اول رمز را وارد کن.");
          return;
        }
        await enableAppLock(pin, useBiometric && bioStatus === "available");
        setFirstPin("");
        resetEntry("idle");
        setStatus("قفل برنامه فعال شد ✅ از این به بعد هنگام باز کردن نیست رمز می‌خواهد.");
        await refresh();
        return;
      }
      if (mode === "verify-disable" || mode === "verify-change") {
        if (!(await verifyPin(pin))) {
          fail("رمز اشتباه بود؛ دوباره تلاش کن.");
          return;
        }
        if (mode === "verify-disable") {
          await disableAppLock();
          resetEntry("idle");
          setStatus("قفل برنامه خاموش شد.");
          await refresh();
        } else {
          resetEntry("set-new");
        }
      }
    } catch (e: any) {
      fail(e?.message || "انجام نشد؛ دوباره تلاش کن.");
    } finally {
      setBusy(false);
    }
  };

  const startEnable = () => {
    Alert.alert(
      "فعال کردن قفل برنامه",
      "اگر رمز را فراموش کنی، راه بازیابی وجود ندارد و به داده‌های برنامه دسترسی نخواهی داشت. رمز را جایی امن نگه دار.",
      [
        { text: "نه", style: "cancel" },
        { text: "فهمیدم، ادامه بده", onPress: () => resetEntry("set-new") },
      ],
    );
  };

  const toggleBiometric = async (value: boolean) => {
    setUseBiometric(value);
    if (config?.enabled) {
      await setAppLockBiometric(value);
      await refresh();
      setStatus(value ? "باز کردن با اثر انگشت فعال شد." : "باز کردن با اثر انگشت خاموش شد.");
    }
  };

  const enabled = !!config?.enabled;
  const bioAvailable = bioStatus === "available";

  return (
    <Mother>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Div style={styles.container}>
          <Spacer height={20} />
          <SettingsPageHeader icon="lock-closed-outline" title="قفل برنامه" />
          <Spacer height={16} />
          <Span style={{ color: colors.muted }}>
            با فعال کردن قفل، هر بار نیست را باز کنی یا از پس‌زمینه برگردی
            رمز می‌خواهد. رمز فقط به‌صورت هش‌شده روی همین گوشی می‌ماند و
            هیچ‌جا فرستاده نمی‌شود. ویجت و دکمهٔ سریع ثبت صوتی هم پشت قفل
            می‌مانند.
          </Span>
          <Spacer height={20} />

          {!appLockNativeAvailable() && (
            <Span type="defaultSemiBold">
              قفل برنامه فقط در نسخهٔ اندروید در دسترس است.
            </Span>
          )}

          {mode === "idle" ? (
            <SettingsCard>
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Span type="defaultSemiBold">قفل برنامه</Span>
                  <Span style={{ color: colors.muted }}>
                    {enabled
                      ? "فعال است؛ خاموش کردنش رمز فعلی را می‌خواهد."
                      : "خاموش است؛ با رمز عددی ۴ تا ۸ رقمی فعالش کن."}
                  </Span>
                </View>
                <Switch
                  value={enabled}
                  disabled={!appLockNativeAvailable() || config === null}
                  onValueChange={(value) =>
                    value ? startEnable() : resetEntry("verify-disable")
                  }
                  accessibilityLabel="قفل برنامه"
                  trackColor={{ true: colors.tint, false: colors.divider }}
                  thumbColor={colors.card}
                />
              </View>

              <SettingsCardDivider />
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Span type="defaultSemiBold">باز کردن با اثر انگشت</Span>
                  <Span style={{ color: colors.muted }}>
                    {bioAvailable
                      ? "کنار رمز، با اثر انگشت ثبت‌شده روی گوشی هم باز می‌شود."
                      : bioStatus === "none_enrolled"
                        ? "اثر انگشتی روی گوشی ثبت نشده؛ اول از تنظیمات گوشی ثبتش کن."
                        : "اثر انگشت روی این گوشی در دسترس نیست."}
                  </Span>
                </View>
                <Switch
                  value={useBiometric && bioAvailable}
                  disabled={!bioAvailable}
                  onValueChange={toggleBiometric}
                  accessibilityLabel="باز کردن با اثر انگشت"
                  trackColor={{ true: colors.tint, false: colors.divider }}
                  thumbColor={colors.card}
                />
              </View>

              {enabled && (
                <>
                  <SettingsCardDivider />
                  <View style={styles.block}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => resetEntry("verify-change")}
                      style={[
                        styles.ghostBtn,
                        {
                          borderColor: colors.divider,
                          borderRadius: Math.min(colors.radiusControl, 18),
                        },
                      ]}
                    >
                      <Span type="defaultSemiBold">تغییر رمز</Span>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </SettingsCard>
          ) : (
            <SettingsCard>
              <View style={styles.entryBlock}>
                <Span type="defaultSemiBold" style={{ textAlign: "center" }}>
                  {MODE_TITLE[mode]}
                </Span>
                <Span style={{ color: colors.muted, textAlign: "center" }}>
                  {mode === "set-new" || mode === "confirm-new"
                    ? `رمز ${PIN_MIN_LENGTH.toLocaleString("fa-IR")} تا ${PIN_MAX_LENGTH.toLocaleString("fa-IR")} رقم باشد.`
                    : " "}
                </Span>
                <PinDots length={pin.length} maxLength={PIN_MAX_LENGTH} errorTick={errorTick} />
                <PinPad
                  onDigit={(d) => {
                    if (pin.length < PIN_MAX_LENGTH) setPin(pin + d);
                  }}
                  onBackspace={() => setPin(pin.slice(0, -1))}
                  disabled={busy}
                />
                <View style={styles.buttons}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={busy || pin.length < PIN_MIN_LENGTH}
                    onPress={confirmEntry}
                    style={[
                      styles.primaryBtn,
                      {
                        backgroundColor: colors.mustard,
                        borderRadius: Math.min(colors.radiusControl, 18),
                        opacity: busy || pin.length < PIN_MIN_LENGTH ? 0.45 : 1,
                      },
                    ]}
                  >
                    <Span type="defaultBold" style={{ color: colors.onMustard }}>
                      تأیید
                    </Span>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => {
                      setFirstPin("");
                      resetEntry("idle");
                    }}
                    style={[
                      styles.ghostBtn,
                      {
                        borderColor: colors.divider,
                        borderRadius: Math.min(colors.radiusControl, 18),
                      },
                    ]}
                  >
                    <Span type="defaultSemiBold">انصراف</Span>
                  </TouchableOpacity>
                </View>
              </View>
            </SettingsCard>
          )}

          {!!status && (
            <>
              <Spacer height={16} />
              <Span type="defaultSemiBold">{status}</Span>
            </>
          )}

          <Spacer height={20} />
          <Span style={{ color: colors.muted }}>
            هشدار: اگر رمز را فراموش کنی راه بازیابی وجود ندارد. قفل،
            داده‌ها را رمزنگاری نمی‌کند؛ فقط جلوی باز شدن برنامه را می‌گیرد.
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
  entryBlock: { gap: 12, paddingVertical: 18, paddingHorizontal: 18, alignItems: "center" },
  buttons: { flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  primaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 22,
    alignItems: "center",
    minWidth: 140,
  },
  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    borderWidth: 1,
  },
});
