import { logError, logInfo, logWarn } from "@/hooks/appLog";
import { getSetting } from "@/hooks/DB/actions/getSetting";
import { setSetting } from "@/hooks/DB/actions/setSetting";
import * as FileSystem from "expo-file-system/legacy";
import { NativeModules, PermissionsAndroid, Platform } from "react-native";

/**
 * Experimental offline Persian speech recognition (tinyasr, GPL-3.0-or-later).
 * The ~36 MB Persian model is an optional in-app download, never bundled.
 * Recording + recognition run fully on-device; no audio leaves the phone.
 */

export const VOICE_ENABLED_KEY = "voice_asr_enabled";
export const VOICE_METHOD_KEY = "voice_entry_method";
export type VoiceMethod = "gemini" | "tinyasr";
// Pinned to the tinyasr commit this build was verified against.
const MODEL_BASE =
  "https://raw.githubusercontent.com/dkaraush/tinyasr/8bdecc4d2bdd3eb53f3c7961372f8b102ea86dd0/models";
export const MODEL_URL = `${MODEL_BASE}/fa.tzf.gz`;
export const VAD_URL = `${MODEL_BASE}/silero_vad.onnx.gz`;
export const MODEL_SIZE_LABEL = "حدود ۳۸ مگابایت";

type TinyAsrNative = {
  prepareModel: (path: string) => Promise<boolean>;
  deleteModel: (path: string) => Promise<boolean>;
  startRecording: () => Promise<boolean>;
  stopRecordingAndTranscribe: (path: string) => Promise<string>;
  stopRecordingAndGetAudioBase64: () => Promise<string>;
  cancelRecording: () => Promise<boolean>;
  isRecording: () => Promise<boolean>;
};

const native: TinyAsrNative | undefined = NativeModules.TinyAsr;

export const voiceNativeAvailable = () => Platform.OS === "android" && !!native;

export async function loadVoiceEnabled(): Promise<boolean> {
  return (await getSetting(VOICE_ENABLED_KEY).catch(() => null)) === "1";
}

export async function saveVoiceEnabled(enabled: boolean): Promise<void> {
  await setSetting(VOICE_ENABLED_KEY, enabled ? "1" : "0");
}

/** Existing installs keep the private offline method until the user opts in. */
export async function loadVoiceMethod(): Promise<VoiceMethod> {
  return (await getSetting(VOICE_METHOD_KEY).catch(() => null)) === "gemini"
    ? "gemini"
    : "tinyasr";
}

export async function saveVoiceMethod(method: VoiceMethod): Promise<void> {
  await setSetting(VOICE_METHOD_KEY, method);
  logInfo(
    "ثبت صوتی",
    method === "gemini"
      ? "روش ثبت صوتی جمنای (آنلاین) انتخاب شد."
      : "روش ثبت صوتی tinyasr (آفلاین) انتخاب شد.",
  );
}

const modelDir = () => `${FileSystem.documentDirectory}tinyasr/`;
export const modelPath = () => `${modelDir()}fa.tzf.gz`;
const nativeModelPath = () => modelPath().replace(/^file:\/\//, "");

const vadPath = () => `${modelDir()}silero_vad.onnx.gz`;

export async function modelStatus(): Promise<{ ready: boolean; bytes: number }> {
  const [model, vad] = await Promise.all([
    FileSystem.getInfoAsync(modelPath()),
    FileSystem.getInfoAsync(vadPath()),
  ]);
  const bytes =
    (model.exists && !model.isDirectory ? (model.size ?? 0) : 0) +
    (vad.exists && !vad.isDirectory ? (vad.size ?? 0) : 0);
  // A truncated download must not count as ready.
  const ready =
    model.exists && (model.size ?? 0) > 30 * 1024 * 1024 &&
    vad.exists && (vad.size ?? 0) > 1024 * 1024;
  return { ready, bytes };
}

async function downloadOne(
  url: string,
  dest: string,
  minBytes: number,
  onProgress: (fraction: number) => void,
): Promise<void> {
  const tmp = `${dest}.part`;
  await FileSystem.deleteAsync(tmp, { idempotent: true });
  const task = FileSystem.createDownloadResumable(url, tmp, {}, (p) => {
    if (p.totalBytesExpectedToWrite > 0) {
      onProgress(Math.min(1, p.totalBytesWritten / p.totalBytesExpectedToWrite));
    }
  });
  const result = await task.downloadAsync();
  const info = await FileSystem.getInfoAsync(tmp);
  if (!result || result.status !== 200 || !info.exists || (info.size ?? 0) < minBytes) {
    await FileSystem.deleteAsync(tmp, { idempotent: true });
    throw new Error("دانلود مدل ناموفق یا ناقص بود؛ اتصال اینترنت را بررسی کن و دوباره تلاش کن.");
  }
  await FileSystem.deleteAsync(dest, { idempotent: true });
  await FileSystem.moveAsync({ from: tmp, to: dest });
}

export async function downloadModel(
  onProgress: (fraction: number) => void,
): Promise<void> {
  logInfo("ثبت صوتی", "دانلود مدل فارسی شروع شد.");
  try {
    await downloadModelInner(onProgress);
    logInfo("ثبت صوتی", "مدل فارسی دانلود و بارگذاری شد.");
  } catch (e: any) {
    logError("ثبت صوتی", `دانلود/بارگذاری مدل ناموفق بود: ${e?.message ?? e}`);
    throw e;
  }
}

async function downloadModelInner(
  onProgress: (fraction: number) => void,
): Promise<void> {
  await FileSystem.makeDirectoryAsync(modelDir(), { intermediates: true }).catch(
    () => undefined,
  );
  // Persian model (~34 MiB) then Silero VAD (~2 MiB); progress weighted by size.
  await downloadOne(MODEL_URL, modelPath(), 30 * 1024 * 1024, (f) =>
    onProgress(f * 0.95),
  );
  await downloadOne(VAD_URL, vadPath(), 1024 * 1024, (f) =>
    onProgress(0.95 + f * 0.05),
  );
  if (native) {
    const ok = await native.prepareModel(nativeModelPath());
    if (!ok) throw new Error("مدل دانلود شد ولی بارگذاری نشد؛ مدل را حذف و دوباره دانلود کن.");
  }
  onProgress(1);
}

export async function deleteModel(): Promise<void> {
  logInfo("ثبت صوتی", "مدل فارسی حذف شد.");
  if (native) await native.deleteModel(nativeModelPath()).catch(() => false);
  for (const f of [modelPath(), vadPath()]) {
    await FileSystem.deleteAsync(f, { idempotent: true });
    await FileSystem.deleteAsync(`${f}.part`, { idempotent: true });
  }
}

export async function ensureMicPermission(
  method: VoiceMethod = "tinyasr",
): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: "دسترسی به میکروفون",
      message:
        method === "gemini"
          ? "برای ثبت صوتی هزینه، نیست به میکروفون نیاز دارد. در روش جمنای، فایل صدا برای پردازش به سرور گوگل فرستاده می‌شود."
          : "برای ثبت صوتی هزینه، نیست به میکروفون نیاز دارد. صدا فقط روی همین گوشی و آفلاین به متن تبدیل می‌شود.",
      buttonPositive: "اجازه می‌دم",
      buttonNegative: "نه",
    },
  );
  const ok = granted === PermissionsAndroid.RESULTS.GRANTED;
  if (!ok) logWarn("ثبت صوتی", "مجوز میکروفون داده نشد.");
  return ok;
}

export async function startVoiceRecording(
  method: VoiceMethod = "tinyasr",
): Promise<void> {
  if (!native) {
    logError("ثبت صوتی", "ماژول بومی ضبط صدا در این بیلد نیست.");
    throw new Error("ثبت صوتی در این نسخه در دسترس نیست.");
  }
  try {
    await native.startRecording();
    logInfo(
      "ثبت صوتی",
      method === "gemini"
        ? "ضبط صدا برای جمنای شروع شد."
        : "ضبط صدا برای tinyasr شروع شد.",
    );
  } catch (e: any) {
    logError("ثبت صوتی", `شروع ضبط ناموفق بود: ${e?.message ?? e}`);
    throw e;
  }
}

export async function stopVoiceAndTranscribe(): Promise<string> {
  if (!native) {
    logError("ثبت صوتی", "کتابخانهٔ بومی tinyasr در این بیلد نیست.");
    throw new Error("ثبت صوتی در این نسخه در دسترس نیست.");
  }
  try {
    const text = await native.stopRecordingAndTranscribe(nativeModelPath());
    const trimmed = (text ?? "").trim();
    // Only the length is logged; the recognized text itself never enters the log.
    logInfo(
      "ثبت صوتی",
      trimmed
        ? `تشخیص گفتار انجام شد (طول متن: ${Math.min(trimmed.length, 999)} نویسه).`
        : "تشخیص گفتار متن خالی برگرداند.",
    );
    return trimmed;
  } catch (e: any) {
    logError("ثبت صوتی", `تشخیص گفتار ناموفق بود: ${e?.message ?? e}`);
    throw e;
  }
}

/** Stop recording and return base64 WAV audio for the Gemini request. */
export async function stopVoiceRecordingForGemini(): Promise<string> {
  if (!native?.stopRecordingAndGetAudioBase64) {
    logError("ثبت صوتی جمنای", "ماژول بومی ضبط صدا در این بیلد نیست.");
    throw new Error("ثبت صوتی در این نسخه در دسترس نیست.");
  }
  try {
    const audio = await native.stopRecordingAndGetAudioBase64();
    logInfo(
      "ثبت صوتی جمنای",
      audio
        ? "ضبط تمام و فایل صوتی برای ارسال آماده شد."
        : "ضبط خیلی کوتاه بود و فایل صوتی ساخته نشد.",
    );
    return audio ?? "";
  } catch (e: any) {
    logError("ثبت صوتی جمنای", `آماده‌سازی صدا ناموفق بود: ${e?.message ?? e}`);
    throw e;
  }
}

export async function cancelVoiceRecording(): Promise<void> {
  if (native) await native.cancelRecording().catch(() => false);
}
