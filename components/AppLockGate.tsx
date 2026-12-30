import { IconSymbol, Span } from "@/components/Elements";
import { PinDots, PinPad } from "@/components/PinPad";
import {
  PIN_MIN_LENGTH,
  authenticateBiometric,
  biometricStatus,
  loadAppLockConfig,
  setAppLockedState,
  verifyPin,
} from "@/hooks/appLock";
import { logInfo, logWarn } from "@/hooks/appLog";
import { useColors } from "@/hooks/useColorScheme";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Image, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * App-lock gate («قفل برنامه»).
 *
 * - On cold start, children are not rendered until the lock is opened,
 *   so no financial screen (or widget voice recording) runs behind it.
 * - Returning from the background re-locks after a short grace period;
 *   the already-mounted app stays underneath the lock overlay.
 * - Wrong PINs get a growing delay. The PIN is never logged.
 */

const RELOCK_GRACE_MS = 30_000;

type Phase = "checking" | "locked" | "unlocked";

export function AppLockGate({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>("checking");
  const [everUnlocked, setEverUnlocked] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [pinLength, setPinLength] = useState(PIN_MIN_LENGTH);
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const failuresRef = useRef(0);
  const backgroundAtRef = useRef<number | null>(null);
  const biometricTriedRef = useRef(false);
  const phaseRef = useRef<Phase>("checking");
  phaseRef.current = phase;

  const unlock = useCallback((how: string) => {
    failuresRef.current = 0;
    setPin("");
    setMessage("");
    setPhase("unlocked");
    setEverUnlocked(true);
    setAppLockedState(false);
    logInfo("قفل برنامه", how);
  }, []);

  const tryBiometric = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (await authenticateBiometric()) {
        unlock("قفل با اثر انگشت باز شد.");
      }
    } finally {
      setBusy(false);
    }
  }, [busy, unlock]);

  const refreshConfig = useCallback(async () => {
    const config = await loadAppLockConfig().catch(() => null);
    if (!config?.enabled) {
      setBiometricEnabled(false);
      if (phaseRef.current !== "unlocked") {
        setPhase("unlocked");
        setEverUnlocked(true);
        setAppLockedState(false);
      }
      return false;
    }
    setBiometricEnabled(config.biometric);
    setPinLength(config.pinLength);
    if (config.biometric) {
      setBiometricAvailable((await biometricStatus()) === "available");
    } else {
      setBiometricAvailable(false);
    }
    return true;
  }, []);

  // Cold start: decide before rendering the app.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const enabled = await refreshConfig();
      if (cancelled) return;
      if (enabled) {
        setPhase("locked");
        setAppLockedState(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-lock when returning from the background past the grace period.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        backgroundAtRef.current = Date.now();
        return;
      }
      if (state !== "active") return;
      const since = backgroundAtRef.current;
      backgroundAtRef.current = null;
      if (since == null || Date.now() - since < RELOCK_GRACE_MS) return;
      if (phaseRef.current !== "unlocked") return;
      void (async () => {
        if (await refreshConfig()) {
          biometricTriedRef.current = false;
          setPin("");
          setMessage("");
          setPhase("locked");
          setAppLockedState(true);
          logInfo("قفل برنامه", "برنامه پس از برگشت از پس‌زمینه قفل شد.");
        }
      })();
    });
    return () => sub.remove();
  }, [refreshConfig]);

  // Offer fingerprint automatically once per lock, when enabled.
  useEffect(() => {
    if (phase !== "locked" || !biometricEnabled || !biometricAvailable) return;
    if (biometricTriedRef.current) return;
    biometricTriedRef.current = true;
    void tryBiometric();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, biometricEnabled, biometricAvailable]);

  // Countdown ticker while a wrong-PIN delay is running.
  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const submit = useCallback(
    async (candidate: string) => {
      setBusy(true);
      try {
        if (await verifyPin(candidate)) {
          unlock("قفل با رمز باز شد.");
          return;
        }
        failuresRef.current += 1;
        const failures = failuresRef.current;
        setPin("");
        setErrorTick((t) => t + 1);
        logWarn("قفل برنامه", "تلاش ناموفق برای باز کردن قفل ثبت شد.");
        if (failures >= 3) {
          const delaySec = Math.min(30 * 2 ** (failures - 3), 300);
          setLockedUntil(Date.now() + delaySec * 1000);
          setNow(Date.now());
          setMessage(
            `رمز اشتباه بود؛ ${delaySec.toLocaleString("fa-IR")} ثانیه صبر کن و دوباره تلاش کن.`,
          );
        } else {
          setMessage("رمز اشتباه بود؛ دوباره تلاش کن.");
        }
      } finally {
        setBusy(false);
      }
    },
    [unlock],
  );

  const delayRemaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000));
  const padDisabled = busy || delayRemaining > 0;

  const onDigit = (digit: string) => {
    if (padDisabled || pin.length >= pinLength) return;
    const next = pin + digit;
    setPin(next);
    setMessage("");
    if (next.length === pinLength) void submit(next);
  };

  if (phase === "checking") {
    return <View style={[styles.fill, { backgroundColor: colors.background }]} />;
  }

  return (
    <View style={styles.fill}>
      {(everUnlocked || phase === "unlocked") && children}
      {phase === "locked" && (
        <View
          style={[
            styles.lock,
            {
              backgroundColor: colors.background,
              paddingTop: insets.top + 24,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="لوگوی نیست"
          />
          <View style={styles.titleRow}>
            <IconSymbol
              type="Ionicons"
              name="lock-closed-outline"
              size={24}
              color={colors.tint}
            />
            <Span type="defaultBold" style={styles.title}>
              نیست قفل است
            </Span>
          </View>
          <Span style={{ color: colors.muted, textAlign: "center" }}>
            {biometricEnabled && biometricAvailable
              ? "رمز را وارد کن یا با اثر انگشت باز کن."
              : "برای ادامه رمز برنامه را وارد کن."}
          </Span>

          <PinDots length={pin.length} maxLength={pinLength} errorTick={errorTick} />

          <View style={styles.messageWrap}>
            {!!message && (
              <Span type="defaultSemiBold" style={{ textAlign: "center" }}>
                {delayRemaining > 0
                  ? `رمز اشتباه بود؛ ${delayRemaining.toLocaleString("fa-IR")} ثانیه صبر کن.`
                  : message}
              </Span>
            )}
          </View>

          <PinPad
            onDigit={onDigit}
            onBackspace={() => setPin((p) => p.slice(0, -1))}
            onBiometric={tryBiometric}
            biometricVisible={biometricEnabled && biometricAvailable}
            disabled={padDisabled}
          />

        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  lock: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 24,
  },
  logo: { width: 120, height: 80 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 22 },
  messageWrap: { minHeight: 28, justifyContent: "center" },
  confirm: { fontSize: 17, paddingVertical: 10, paddingHorizontal: 20 },
});
