import Constants from "expo-constants";
import * as FileSystem from "expo-file-system/legacy";
import moment from "jalali-moment";
import { NativeModules, Platform } from "react-native";

/**
 * Local-only app log (like Vivlume's log section, but nothing is ever sent
 * automatically). Entries live in a small rotating file on the phone; the
 * user shares them manually from Settings → «لاگ‌ها».
 *
 * Privacy is the whole point in a finance app: call sites log technical
 * events only (never amounts, transaction text, names or API keys), and
 * every message is sanitized again here before it touches disk.
 */

export type LogLevel = "info" | "warn" | "error";

export interface LogEntry {
  /** epoch ms */
  t: number;
  level: LogLevel;
  tag: string;
  message: string;
}

const MAX_ENTRIES = 400;
const MAX_BYTES = 256 * 1024;
const MAX_MESSAGE_CHARS = 320;

const logDir = () => `${FileSystem.documentDirectory}logs/`;
const logPath = () => `${logDir()}app-log.jsonl`;

/** Strip anything that could be a secret or personal/financial data. */
export function sanitizeLogText(raw: unknown): string {
  let text =
    raw instanceof Error
      ? `${raw.name}: ${raw.message}`
      : typeof raw === "string"
        ? raw
        : (() => {
            try {
              return JSON.stringify(raw) ?? String(raw);
            } catch {
              return String(raw);
            }
          })();

  text = text
    // API keys / tokens in common shapes
    .replace(/\b(sk-[A-Za-z0-9_-]{8,}|AIza[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9]{8,}|xox[baprs]-[A-Za-z0-9-]{8,})\b/g, "[کلید حذف شد]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [حذف شد]")
    .replace(/\b(api[_-]?key|x-goog-api-key|Authorization)\b\s*[:=]\s*\S+/gi, "$1: [حذف شد]")
    // URL query strings (may carry keys or page tokens)
    .replace(/(https?:\/\/[^\s?]+)\?[^\s]*/g, "$1?[حذف شد]")
    // Long digit runs (amounts, card/phone numbers) in Latin/Persian/Arabic digits,
    // with optional thousand separators; short technical numbers (status, version) stay.
    .replace(/[0-9۰-۹٠-٩][0-9۰-۹٠-٩,٬.\s]{3,}[0-9۰-۹٠-٩]/g, (m) =>
      m.replace(/[^0-9۰-۹٠-٩]/g, "").length >= 5 ? "[عدد حذف شد]" : m,
    )
    .replace(/\s+/g, " ")
    .trim();

  if (text.length > MAX_MESSAGE_CHARS) {
    text = `${text.slice(0, MAX_MESSAGE_CHARS)}…`;
  }
  return text;
}

let cache: LogEntry[] | null = null;
let writeChain: Promise<void> = Promise.resolve();

async function loadEntries(): Promise<LogEntry[]> {
  if (cache) return cache;
  try {
    const info = await FileSystem.getInfoAsync(logPath());
    if (!info.exists) {
      cache = [];
      return cache;
    }
    const raw = await FileSystem.readAsStringAsync(logPath());
    cache = raw
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line) as LogEntry;
        } catch {
          return null;
        }
      })
      .filter((e): e is LogEntry => !!e && typeof e.t === "number")
      .slice(-MAX_ENTRIES);
  } catch {
    cache = [];
  }
  return cache;
}

function persist(entries: LogEntry[]): void {
  writeChain = writeChain.then(async () => {
    try {
      await FileSystem.makeDirectoryAsync(logDir(), { intermediates: true }).catch(
        () => undefined,
      );
      let body = entries.map((e) => JSON.stringify(e)).join("\n");
      // Hard byte cap on top of the entry cap, dropping oldest first.
      while (body.length > MAX_BYTES && entries.length > 1) {
        entries = entries.slice(Math.ceil(entries.length / 4));
        cache = entries;
        body = entries.map((e) => JSON.stringify(e)).join("\n");
      }
      await FileSystem.writeAsStringAsync(logPath(), body ? `${body}\n` : "");
    } catch {
      // Logging must never crash the app.
    }
  });
}

export function appLog(level: LogLevel, tag: string, message: unknown): void {
  const entry: LogEntry = {
    t: Date.now(),
    level,
    tag: sanitizeLogText(tag).slice(0, 40),
    message: sanitizeLogText(message),
  };
  void loadEntries()
    .then((entries) => {
      entries.push(entry);
      cache = entries.slice(-MAX_ENTRIES);
      persist(cache);
    })
    .catch(() => undefined);
}

export const logInfo = (tag: string, message: unknown) => appLog("info", tag, message);
export const logWarn = (tag: string, message: unknown) => appLog("warn", tag, message);
export const logError = (tag: string, message: unknown) => appLog("error", tag, message);

export async function readLogEntries(): Promise<LogEntry[]> {
  await writeChain.catch(() => undefined);
  const entries = await loadEntries();
  return [...entries].reverse(); // newest first for display
}

export async function clearLogs(): Promise<void> {
  cache = [];
  writeChain = writeChain.then(async () => {
    await FileSystem.deleteAsync(logPath(), { idempotent: true }).catch(
      () => undefined,
    );
  });
  await writeChain;
  logInfo("لاگ", "لاگ‌ها توسط کاربر پاک شد.");
}

export function formatLogTime(t: number): string {
  return moment(t).locale("fa").format("jYYYY/jMM/jDD HH:mm:ss");
}

const LEVEL_LABEL: Record<LogLevel, string> = {
  info: "اطلاع",
  warn: "هشدار",
  error: "خطا",
};

export const logLevelLabel = (level: LogLevel) => LEVEL_LABEL[level];

/** Plain-text export for the Android share sheet / clipboard. */
export async function buildLogExportText(): Promise<string> {
  const entries = await readLogEntries();
  const version = Constants.expoConfig?.version ?? "?";
  const code = Constants.expoConfig?.android?.versionCode ?? "?";
  const header = [
    `لاگ نیست (nist) — نسخه ${version} (${code}) — ${Platform.OS}`,
    `زمان تهیه: ${formatLogTime(Date.now())} (شمسی)`,
    "این لاگ فقط روی گوشی ذخیره شده و دادهٔ مالی، مبلغ، متن تراکنش یا کلید API ندارد.",
    "—".repeat(24),
  ];
  const lines = [...entries].reverse().map(
    (e) => `[${formatLogTime(e.t)}] [${LEVEL_LABEL[e.level]}] [${e.tag}] ${e.message}`,
  );
  return [...header, ...(lines.length ? lines : ["(لاگی ثبت نشده است)"])].join("\n");
}

let globalHandlerInstalled = false;

/** Copy text via the tiny native clipboard bridge (Android). */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  const native = NativeModules.AppLog as
    | { copyToClipboard: (t: string) => Promise<boolean> }
    | undefined;
  if (!native?.copyToClipboard) return false;
  try {
    return await native.copyToClipboard(text);
  } catch {
    return false;
  }
}

/** Capture uncaught JS errors into the local log, chaining the old handler. */
export function installGlobalLogHandler(): void {
  if (globalHandlerInstalled) return;
  globalHandlerInstalled = true;
  const errorUtils = (globalThis as any).ErrorUtils;
  if (!errorUtils?.setGlobalHandler) return;
  const previous = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
    logError("خطای کلی", `${isFatal ? "مرگبار: " : ""}${sanitizeLogText(error)}`);
    if (previous) previous(error, isFatal);
  });
}
