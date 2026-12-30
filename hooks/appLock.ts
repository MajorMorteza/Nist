import { getSetting } from "@/hooks/DB/actions/getSetting";
import { setSetting } from "@/hooks/DB/actions/setSetting";
import { logInfo, logWarn } from "@/hooks/appLog";
import { NativeModules } from "react-native";

/**
 * Optional app lock («قفل برنامه»): numeric PIN + fingerprint.
 *
 * The PIN is never stored. Only a random salt and its PBKDF2 hash
 * (computed natively) live in the settings table, and neither the PIN
 * nor the hash ever goes into the local log.
 */

const ENABLED_KEY = "applock_enabled";
const SALT_KEY = "applock_salt";
const HASH_KEY = "applock_hash";
const BIOMETRIC_KEY = "applock_biometric";
const LENGTH_KEY = "applock_length";

export const PIN_MIN_LENGTH = 4;
export const PIN_MAX_LENGTH = 8;

type AppLockNative = {
  newSalt: () => Promise<string>;
  hashPin: (pin: string, salt: string) => Promise<string>;
  biometricStatus: () => Promise<string>;
  authenticate: (
    title: string,
    subtitle: string,
    negativeText: string,
  ) => Promise<boolean>;
};

const native = (): AppLockNative | undefined =>
  NativeModules.AppLock as AppLockNative | undefined;

export const appLockNativeAvailable = () => !!native()?.hashPin;

export type BiometricStatus =
  | "available"
  | "none_enrolled"
  | "no_hardware"
  | "unavailable";

export async function biometricStatus(): Promise<BiometricStatus> {
  try {
    const s = await native()?.biometricStatus();
    if (s === "available" || s === "none_enrolled" || s === "no_hardware") return s;
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

export interface AppLockConfig {
  enabled: boolean;
  biometric: boolean;
  hasPin: boolean;
  pinLength: number;
}

export async function loadAppLockConfig(): Promise<AppLockConfig> {
  const [enabled, hash, biometric, length] = await Promise.all([
    getSetting(ENABLED_KEY).catch(() => null),
    getSetting(HASH_KEY).catch(() => null),
    getSetting(BIOMETRIC_KEY).catch(() => null),
    getSetting(LENGTH_KEY).catch(() => null),
  ]);
  const pinLength = Number(length);
  return {
    enabled: enabled === "1" && !!hash,
    biometric: biometric === "1",
    hasPin: !!hash,
    pinLength:
      Number.isInteger(pinLength) && pinLength >= PIN_MIN_LENGTH && pinLength <= PIN_MAX_LENGTH
        ? pinLength
        : PIN_MIN_LENGTH,
  };
}

/** Set (or replace) the PIN and turn the lock on. Stores salt + hash only. */
export async function enableAppLock(pin: string, biometric: boolean): Promise<void> {
  const mod = native();
  if (!mod) throw new Error("قفل برنامه فقط در نسخهٔ اندروید در دسترس است.");
  const salt = await mod.newSalt();
  const hash = await mod.hashPin(pin, salt);
  await setSetting(SALT_KEY, salt);
  await setSetting(HASH_KEY, hash);
  await setSetting(BIOMETRIC_KEY, biometric ? "1" : "0");
  await setSetting(LENGTH_KEY, String(pin.length));
  await setSetting(ENABLED_KEY, "1");
  logInfo("قفل برنامه", "قفل برنامه فعال شد.");
}

export async function setAppLockBiometric(biometric: boolean): Promise<void> {
  await setSetting(BIOMETRIC_KEY, biometric ? "1" : "0");
  logInfo(
    "قفل برنامه",
    biometric ? "باز کردن با اثر انگشت فعال شد." : "باز کردن با اثر انگشت خاموش شد.",
  );
}

/** Turn the lock off and forget the stored hash. Caller must verify PIN first. */
export async function disableAppLock(): Promise<void> {
  await setSetting(ENABLED_KEY, "0");
  await setSetting(SALT_KEY, "");
  await setSetting(HASH_KEY, "");
  await setSetting(BIOMETRIC_KEY, "0");
  await setSetting(LENGTH_KEY, "");
  logInfo("قفل برنامه", "قفل برنامه خاموش شد.");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPin(pin: string): Promise<boolean> {
  const mod = native();
  if (!mod) return false;
  const [salt, hash] = await Promise.all([
    getSetting(SALT_KEY).catch(() => null),
    getSetting(HASH_KEY).catch(() => null),
  ]);
  if (!salt || !hash) return false;
  try {
    const candidate = await mod.hashPin(pin, salt);
    return timingSafeEqual(candidate, hash);
  } catch {
    return false;
  }
}

/** System fingerprint prompt. Resolves true only on a real match. */
export async function authenticateBiometric(): Promise<boolean> {
  const mod = native();
  if (!mod) return false;
  try {
    const ok = await mod.authenticate(
      "باز کردن نیست",
      "اثر انگشتت را روی حسگر بگذار",
      "استفاده از رمز",
    );
    if (ok) logInfo("قفل برنامه", "قفل با اثر انگشت باز شد.");
    return !!ok;
  } catch (e: any) {
    if (e?.code !== "APP_LOCK_BIOMETRIC_CANCELLED") {
      logWarn("قفل برنامه", "احراز اثر انگشت ناموفق بود.");
    }
    return false;
  }
}

/**
 * In-memory lock state, shared so entry points that can act on their own
 * (widget / Quick Settings voice deep link) wait behind the lock instead
 * of starting to record while the lock screen is up.
 */
let lockedState = false;
const lockedListeners = new Set<(locked: boolean) => void>();

export const isAppLocked = () => lockedState;

export function setAppLockedState(locked: boolean): void {
  if (lockedState === locked) return;
  lockedState = locked;
  lockedListeners.forEach((fn) => fn(locked));
}

export function subscribeAppLocked(fn: (locked: boolean) => void): () => void {
  lockedListeners.add(fn);
  return () => {
    lockedListeners.delete(fn);
  };
}
