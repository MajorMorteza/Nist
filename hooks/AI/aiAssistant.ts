import { NativeModules } from "react-native";
import moment from "jalali-moment";

import { logError, logInfo, sanitizeLogText } from "@/hooks/appLog";
import { getSetting } from "@/hooks/DB/actions/getSetting";
import { setSetting } from "@/hooks/DB/actions/setSetting";
import { getDbConnection } from "@/hooks/DB/helpers";

/**
 * nist AI assistant (0.0.5), adapted from Vibe Player's assistant protocol.
 * The user's own provider key is stored only through the native
 * AiKeyStore module (Android Keystore AES-GCM); it is never written to
 * app_settings, logs, or plain text. Non-secret choices (provider, model,
 * base URL, summary-consent mode) live in app_settings.
 */

export type AiProviderId = "gemini" | "openai" | "openrouter" | "meta" | "custom";
export type SummaryConsent = "ask" | "always" | "never";

export interface AiProvider {
  id: AiProviderId;
  title: string;
  defaultModel: string;
  defaultBaseUrl: string;
  hintFa: string;
}

export const AI_PROVIDERS: AiProvider[] = [
  {
    id: "gemini",
    title: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    hintFa: "کلید رایگان از aistudio.google.com/apikey بگیر.",
  },
  {
    id: "openai",
    title: "OpenAI",
    defaultModel: "gpt-4o-mini",
    defaultBaseUrl: "https://api.openai.com/v1",
    hintFa: "مدل ارزان پیش‌فرض gpt-4o-mini است.",
  },
  {
    id: "openrouter",
    title: "OpenRouter",
    defaultModel: "google/gemini-2.5-flash",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    hintFa: "به مدل‌های زیادی با یک کلید دسترسی می‌دهد.",
  },
  {
    id: "meta",
    title: "Meta (Muse)",
    defaultModel: "muse-spark-1.3",
    defaultBaseUrl: "https://api.meta.ai/v1",
    hintFa: "مدل Muse Spark از Meta Model API.",
  },
  {
    id: "custom",
    title: "سرویس سفارشی",
    defaultModel: "",
    defaultBaseUrl: "",
    hintFa: "هر سرویس سازگار با OpenAI؛ آدرس پایه و مدل را خودت وارد کن.",
  },
];

export const providerById = (id: string | null | undefined): AiProvider =>
  AI_PROVIDERS.find((p) => p.id === id) ?? AI_PROVIDERS[0];

export interface AiSettings {
  provider: AiProviderId;
  model: string;
  baseUrl: string;
  summaryConsent: SummaryConsent;
}

const K = {
  provider: "ai_provider",
  model: "ai_model",
  baseUrl: "ai_base_url",
  consent: "ai_summary_consent",
};

export async function loadAiSettings(): Promise<AiSettings> {
  const [provider, model, baseUrl, consent] = await Promise.all([
    getSetting(K.provider),
    getSetting(K.model),
    getSetting(K.baseUrl),
    getSetting(K.consent),
  ]);
  const p = providerById(provider);
  return {
    provider: p.id,
    model: model || p.defaultModel,
    baseUrl: baseUrl || p.defaultBaseUrl,
    summaryConsent:
      consent === "always" || consent === "never" ? consent : "ask",
  };
}

export async function saveAiSettings(s: AiSettings): Promise<void> {
  await Promise.all([
    setSetting(K.provider, s.provider),
    setSetting(K.model, s.model.trim()),
    setSetting(K.baseUrl, s.baseUrl.trim()),
    setSetting(K.consent, s.summaryConsent),
  ]);
}

// ---- native encrypted key store ----
type AiKeyStoreNative = {
  setKey(provider: string, value: string): Promise<boolean>;
  getKey(provider: string): Promise<string | null>;
  hasKey(provider: string): Promise<boolean>;
  deleteKey(provider: string): Promise<boolean>;
};
const nativeStore = NativeModules.AiKeyStore as AiKeyStoreNative | undefined;

export const aiKeyStoreAvailable = () => !!nativeStore;
export async function setAiKey(provider: AiProviderId, key: string) {
  if (!nativeStore) throw new Error("ذخیره‌ساز امن روی این دستگاه در دسترس نیست.");
  await nativeStore.setKey(provider, key.trim());
}
export async function getAiKey(provider: AiProviderId): Promise<string | null> {
  if (!nativeStore) return null;
  try {
    return await nativeStore.getKey(provider);
  } catch {
    return null;
  }
}
export async function hasAiKey(provider: AiProviderId): Promise<boolean> {
  if (!nativeStore) return false;
  try {
    return await nativeStore.hasKey(provider);
  } catch {
    return false;
  }
}
export async function deleteAiKey(provider: AiProviderId) {
  if (nativeStore) await nativeStore.deleteKey(provider);
}

// ---- protocol (prompt caching: fixed prefix first, variable last) ----
export interface AiMessage {
  role: "system" | "user" | "assistant";
  text: string;
}

const PROMPT_CACHE_KEY = "nist-assistant-v1";

export const AI_SYSTEM_PROMPT =
  "تو دستیار هوش مصنوعی داخل nist هستی، یک برنامهٔ مدیریت مالی شخصی فارسی و راست‌به‌چپ (فورک Para). " +
  "به فارسی، کوتاه و روشن جواب بده. قابلیت‌های برنامه: ثبت درآمد و هزینه و بده‌بستون، گزارش‌ها، " +
  "دسته‌بندی‌ها، یادآورها، پشتیبان‌گیری، سه سبک WinUI 3 و Pixel UI و Liquid Glass، هفت پالت رنگی. " +
  "اگر کاربر خواست تراکنشی ثبت شود، فقط یک JSON معتبر برگردان با این شکل: " +
  '{"action":"transaction","type":"spending"|"income","amount":عدد تومان,"category":"دسته‌بندی فارسی","destination":"مقصد درآمد یا خالی","date":"YYYY-MM-DD یا خالی","note":"توضیح کوتاه"} ' +
  "و هیچ متن دیگری ننویس. مبلغ را به تومان عدد صحیح بده (ریال را تقسیم بر ۱۰ کن). " +
  "در غیر این صورت پاسخ متنی معمولی بده. اگر خلاصهٔ مالی کاربر در پیام آمد، فقط بر اساس همان عددها تحلیل کن و عددی از خودت نساز. " +
  "لینک یا آدرس اینترنتی ننویس.";

function endpoint(s: AiSettings): string {
  const base = (s.baseUrl || providerById(s.provider).defaultBaseUrl)
    .trim()
    .replace(/\/+$/, "");
  return s.provider === "gemini"
    ? `${base}/models/${s.model}:generateContent`
    : `${base}/chat/completions`;
}

function requestBody(s: AiSettings, messages: AiMessage[], useCache: boolean) {
  const ordered = [
    ...messages.filter((m) => m.role === "system"),
    ...messages.filter((m) => m.role !== "system"),
  ];
  if (s.provider === "gemini") {
    const system = ordered
      .filter((m) => m.role === "system")
      .map((m) => m.text)
      .join("\n");
    return {
      ...(system
        ? { systemInstruction: { parts: [{ text: system }] } }
        : {}),
      contents: ordered
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.text }],
        })),
    };
  }
  return {
    model: s.model,
    messages: ordered.map((m) =>
      useCache && s.provider === "openrouter" && m.role === "system"
        ? {
            role: "system",
            content: [
              {
                type: "text",
                text: m.text,
                cache_control: { type: "ephemeral" },
              },
            ],
          }
        : { role: m.role, content: m.text },
    ),
    ...(useCache && s.provider === "openai"
      ? { prompt_cache_key: PROMPT_CACHE_KEY }
      : {}),
  };
}

function extractText(provider: AiProviderId, json: any): string {
  if (provider === "gemini") {
    const parts = json?.candidates?.[0]?.content?.parts ?? [];
    return parts.map((p: any) => p?.text ?? "").join("").trim();
  }
  const content = json?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content))
    return content.map((c: any) => c?.text ?? "").join("").trim();
  return "";
}

export class AiError extends Error {}

function friendlyError(status: number, detail: string): string {
  // Status only: the provider body may echo user content and never enters the log.
  logError("دستیار هوشمند", `ارائه‌دهنده خطای HTTP ${status} برگرداند.`);
  if (status === 401 || status === 403)
    return "کلید API پذیرفته نشد؛ کلید و ارائه‌دهنده را در تنظیمات دستیار بررسی کن.";
  if (status === 404)
    return "مدل یا آدرس سرویس پیدا نشد؛ نام مدل و آدرس پایه را بررسی کن.";
  if (status === 429)
    return "سهمیه یا محدودیت نرخ ارائه‌دهنده تمام شده؛ کمی صبر کن یا مدل سبک‌تری انتخاب کن.";
  if (status === 400 && /cache/i.test(detail))
    return "سرویس فیلد کش پرامپت را رد کرد.";
  if (status >= 500)
    return "سرور ارائه‌دهنده موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کن.";
  return `ارائه‌دهنده خطا داد (کد ${status}). تنظیمات دستیار را بررسی کن.`;
}

async function callProvider(
  s: AiSettings,
  key: string,
  messages: AiMessage[],
  useCache: boolean,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (s.provider === "gemini") headers["x-goog-api-key"] = key;
    else headers.Authorization = `Bearer ${key}`;
    if (s.provider === "openrouter") {
      headers["HTTP-Referer"] = "https://github.com/MajorMorteza/Nist";
      headers["X-Title"] = "nist";
    }
    const res = await fetch(endpoint(s), {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody(s, messages, useCache)),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      if (useCache && res.status === 400 && /cache/i.test(text)) {
        return callProvider(s, key, messages, false);
      }
      throw new AiError(friendlyError(res.status, text));
    }
    let json: any;
    try {
      json = JSON.parse(text);
    } catch {
      throw new AiError("پاسخ ارائه‌دهنده خوانا نبود؛ دوباره تلاش کن.");
    }
    const out = extractText(s.provider, json);
    if (!out) throw new AiError("ارائه‌دهنده پاسخ خالی برگرداند؛ دوباره تلاش کن.");
    return out;
  } catch (e: any) {
    if (e instanceof AiError) throw e;
    if (e?.name === "AbortError") {
      logError("دستیار هوشمند", "پاسخ ارائه‌دهنده زمان‌بر شد (timeout).");
      throw new AiError("پاسخ ارائه‌دهنده خیلی طول کشید؛ اتصال اینترنت را بررسی کن.");
    }
    logError("دستیار هوشمند", "اتصال به ارائه‌دهنده برقرار نشد.");
    throw new AiError("اتصال به ارائه‌دهنده برقرار نشد؛ اینترنت را بررسی کن.");
  } finally {
    clearTimeout(timer);
  }
}

export async function askAssistant(
  history: AiMessage[],
  userText: string,
): Promise<string> {
  const s = await loadAiSettings();
  if (!s.model.trim())
    throw new AiError("مدل انتخاب نشده؛ در تنظیمات دستیار مدل را وارد کن.");
  if (s.provider === "custom" && !s.baseUrl.trim())
    throw new AiError("آدرس پایهٔ سرویس سفارشی وارد نشده است.");
  const key = await getAiKey(s.provider);
  if (!key)
    throw new AiError(
      "کلید API ذخیره نشده؛ از تنظیمات ← دستیار هوش مصنوعی کلیدت را وارد کن.",
    );
  return callProvider(
    s,
    key,
    [
      { role: "system", text: AI_SYSTEM_PROMPT },
      ...history.slice(-12),
      { role: "user", text: userText },
    ],
    true,
  );
}

export interface GeminiVoiceResult {
  transcript: string;
  proposal: TransactionProposal | null;
  message?: string;
}

function providerErrorDetail(body: string): string {
  try {
    const json = JSON.parse(body);
    const detail =
      json?.error?.message ?? json?.error?.status ?? json?.message ?? "";
    return sanitizeLogText(String(detail)).slice(0, 240);
  } catch {
    return sanitizeLogText(body).slice(0, 240);
  }
}

async function geminiVoiceSettings(): Promise<{ settings: AiSettings; key: string }> {
  const settings = await loadAiSettings();
  if (settings.provider !== "gemini") {
    throw new AiError(
      "برای ثبت صوتی جمنای، ارائه‌دهندهٔ دستیار باید Google Gemini باشد. از تنظیمات ← دستیار هوش مصنوعی، Gemini را انتخاب و کلید و مدل را تنظیم کن؛ یا روش tinyasr آفلاین را انتخاب کن.",
    );
  }
  if (!settings.model.trim()) {
    throw new AiError(
      "مدل جمنای انتخاب نشده است. از تنظیمات ← دستیار هوش مصنوعی یک مدل Gemini انتخاب کن.",
    );
  }
  const key = await getAiKey("gemini");
  if (!key) {
    throw new AiError(
      "کلید Gemini ذخیره نشده است. از تنظیمات ← دستیار هوش مصنوعی کلید رایگان Gemini را از aistudio.google.com/apikey بگیر و وارد کن؛ یا روش tinyasr آفلاین را انتخاب کن.",
    );
  }
  return { settings, key };
}

/** Validate Gemini provider/key/model before recording starts. */
export async function ensureGeminiVoiceReady(): Promise<void> {
  await geminiVoiceSettings();
}

/**
 * Send one recorded WAV clip to Gemini with the user's own key/model and
 * ask for a structured transaction proposal. Audio leaves the phone only
 * in this explicitly selected online method; the result still needs the
 * user's confirmation in the chat preview before anything is recorded.
 */
export async function askGeminiVoiceTransaction(
  audioBase64: string,
): Promise<GeminiVoiceResult> {
  const { settings, key } = await geminiVoiceSettings();
  const today = moment().format("YYYY-MM-DD");
  const prompt =
    "تو موتور ثبت صوتی تراکنش در برنامهٔ مالی فارسی نیست هستی. فایل صوتی فارسی کاربر را بشنو و فقط یک JSON معتبر برگردان، بدون هیچ متن یا Markdown دیگری. " +
    "اگر تراکنش مالی مشخص است: " +
    '{"action":"transaction","transcript":"متن دقیق شنیده‌شده","type":"spending"|"income","amount":عدد صحیح تومان,"category":"دسته‌بندی کوتاه فارسی","destination":"مقصد درآمد یا خالی","date":"YYYY-MM-DD","note":"توضیح کوتاه فارسی"} ' +
    "اگر مبلغ یا تراکنش مشخص نیست: " +
    '{"action":"none","transcript":"متن دقیق شنیده‌شده","message":"پرسش کوتاه فارسی برای روشن شدن مبلغ یا نوع تراکنش"} ' +
    `تاریخ امروز ${today} است؛ «امروز/دیروز/پریروز» را نسبت به همین تاریخ حساب کن و اگر تاریخی گفته نشد امروز را بگذار. ` +
    "مبلغ را به تومان بده: «پنجاه هزار تومن» یعنی 50000، «پنجاه میلیون تومن» یعنی 50000000، و در گفتار روزمرهٔ هزینه «پنجاه تومن» معمولاً یعنی 50000 تومان مگر اینکه زمینه مبلغ خیلی کوچک را روشن کند. ریال را تقسیم بر ۱۰ کن. " +
    "دسته را از موضوع بفهم؛ مثلاً ناهار/رستوران ← خوراک، تاکسی/بنزین ← حمل‌ونقل، حقوق ← حقوق. چیزی از خودت نساز.";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  logInfo("ثبت صوتی جمنای", "ارسال صدا به جمنای شروع شد.");
  try {
    const res = await fetch(endpoint(settings), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inlineData: { mimeType: "audio/wav", data: audioBase64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: controller.signal,
    });
    const body = await res.text();
    if (!res.ok) {
      const detail = providerErrorDetail(body);
      logError(
        "ثبت صوتی جمنای",
        `جمنای خطای HTTP ${res.status} برگرداند${detail ? `: ${detail}` : ""}`,
      );
      const hint =
        res.status === 401 || res.status === 403
          ? "کلید Gemini را بررسی کن."
          : res.status === 404
            ? "مدل انتخاب‌شده پیدا نشد؛ مدل دیگری انتخاب کن."
            : res.status === 429
              ? "سهمیه یا محدودیت نرخ جمنای تمام شده؛ کمی صبر کن یا مدل سبک‌تری انتخاب کن."
              : res.status >= 500
                ? "سرور جمنای موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کن."
                : "تنظیمات دستیار را بررسی کن.";
      throw new AiError(
        `ثبت صوتی جمنای ناموفق بود (کد ${res.status}). ${hint}${detail ? ` پیام جمنای: ${detail}` : ""}`,
      );
    }
    let json: any;
    try {
      json = JSON.parse(body);
    } catch {
      logError("ثبت صوتی جمنای", "پاسخ جمنای خوانا نبود.");
      throw new AiError("پاسخ جمنای خوانا نبود؛ دوباره تلاش کن.");
    }
    const text = extractText("gemini", json);
    if (!text) {
      logError("ثبت صوتی جمنای", "جمنای پاسخ خالی برگرداند.");
      throw new AiError("جمنای پاسخ خالی برگرداند؛ واضح‌تر و نزدیک‌تر به گوشی بگو.");
    }
    let parsed: any = null;
    try {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start >= 0 && end > start) parsed = JSON.parse(text.slice(start, end + 1));
    } catch {
      parsed = null;
    }
    const transcript = String(parsed?.transcript ?? "").trim().slice(0, 500);
    const proposal = parseModelProposal(text);
    logInfo(
      "ثبت صوتی جمنای",
      proposal
        ? "جمنای پیش‌نمایش تراکنش برگرداند."
        : "جمنای تراکنش مشخصی برنگرداند.",
    );
    return {
      transcript,
      proposal,
      message:
        typeof parsed?.message === "string"
          ? parsed.message.trim().slice(0, 300)
          : undefined,
    };
  } catch (e: any) {
    if (e instanceof AiError) throw e;
    if (e?.name === "AbortError") {
      logError("ثبت صوتی جمنای", "پاسخ جمنای زمان‌بر شد (timeout).");
      throw new AiError("پاسخ جمنای خیلی طول کشید؛ اتصال اینترنت را بررسی کن و دوباره تلاش کن.");
    }
    logError("ثبت صوتی جمنای", "اتصال به جمنای برقرار نشد.");
    throw new AiError("اتصال به جمنای برقرار نشد؛ اینترنت را بررسی کن و دوباره تلاش کن.");
  } finally {
    clearTimeout(timer);
  }
}

export async function testAssistantConnection(
  s: AiSettings,
  keyOverride?: string,
): Promise<void> {
  const key = keyOverride?.trim() || (await getAiKey(s.provider));
  if (!key) throw new AiError("اول کلید API را وارد کن.");
  if (!s.model.trim()) throw new AiError("نام مدل را وارد کن.");
  if (s.provider === "custom" && !s.baseUrl.trim())
    throw new AiError("آدرس پایهٔ سرویس سفارشی را وارد کن.");
  await callProvider(
    s,
    key,
    [
      { role: "system", text: AI_SYSTEM_PROMPT },
      { role: "user", text: "فقط بگو: آماده‌ام" },
    ],
    true,
  );
}

// ---- model list (fetched with the user's own key, like Vibe) ----
export async function fetchAiModels(
  s: AiSettings,
  keyOverride?: string,
): Promise<string[]> {
  const key = keyOverride?.trim() || (await getAiKey(s.provider));
  if (!key) throw new AiError("اول کلید API را وارد و ذخیره کن.");
  const base = (s.baseUrl || providerById(s.provider).defaultBaseUrl)
    .trim()
    .replace(/\/+$/, "");
  if (!base) throw new AiError("آدرس پایهٔ سرویس سفارشی را وارد کن.");
  const headers: Record<string, string> = {};
  if (s.provider === "gemini") headers["x-goog-api-key"] = key;
  else headers.Authorization = `Bearer ${key}`;
  if (s.provider === "openrouter") {
    headers["HTTP-Referer"] = "https://github.com/MajorMorteza/Nist";
    headers["X-Title"] = "nist";
  }
  const getJson = async (url: string): Promise<any> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(url, { headers, signal: controller.signal });
      const text = await res.text();
      if (!res.ok) throw new AiError(friendlyError(res.status, text));
      try {
        return JSON.parse(text);
      } catch {
        throw new AiError("فهرست مدل‌ها خوانا نبود؛ دوباره تلاش کن.");
      }
    } catch (e: any) {
      if (e instanceof AiError) throw e;
      if (e?.name === "AbortError") {
        logError("دستیار هوشمند", "گرفتن فهرست مدل‌ها زمان‌بر شد (timeout).");
        throw new AiError("گرفتن فهرست مدل‌ها خیلی طول کشید؛ اینترنت را بررسی کن.");
      }
      logError("دستیار هوشمند", "اتصال برای گرفتن فهرست مدل‌ها برقرار نشد.");
      throw new AiError("اتصال برای گرفتن فهرست مدل‌ها برقرار نشد؛ اینترنت را بررسی کن.");
    } finally {
      clearTimeout(timer);
    }
  };

  let models: string[] = [];
  if (s.provider === "gemini") {
    let pageToken = "";
    for (let page = 0; page < 5; page++) {
      const url =
        `${base}/models?pageSize=1000` +
        (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : "");
      const json = await getJson(url);
      for (const m of json?.models ?? []) {
        const methods: string[] = m?.supportedGenerationMethods ?? [];
        if (!methods.includes("generateContent")) continue;
        const name = String(m?.name ?? "").replace(/^models\//, "");
        if (name) models.push(name);
      }
      pageToken = json?.nextPageToken ?? "";
      if (!pageToken) break;
    }
  } else {
    const json = await getJson(`${base}/models`);
    models = (json?.data ?? [])
      .map((m: any) => String(m?.id ?? ""))
      .filter(Boolean);
    if (s.provider === "openai") {
      models = models.filter(
        (id) =>
          /^(gpt-|o[134](-|$)|chatgpt-)/.test(id) &&
          !/(embedding|whisper|tts|dall-e|moderation|realtime|audio|image|search|transcribe|instruct)/.test(
            id,
          ),
      );
    }
  }
  models = [...new Set(models)].sort((a, b) => a.localeCompare(b));
  if (!models.length) {
    logError("دستیار هوشمند", "ارائه‌دهنده فهرست مدل خالی برگرداند.");
    throw new AiError(
      "ارائه‌دهنده مدلی برنگرداند؛ نام مدل را دستی وارد کن یا کلید و آدرس پایه را بررسی کن.",
    );
  }
  logInfo("دستیار هوشمند", `فهرست مدل‌ها گرفته شد (${Math.min(models.length, 999)} مدل).`);
  return models;
}

// ---- transaction proposal parsing ----
export interface TransactionProposal {
  type: "spending" | "income";
  amount: number; // Toman
  category: string;
  destination?: string;
  date: string; // YYYY-MM-DD
  note?: string;
}

const faDigits = (t: string) =>
  t
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export function parseModelProposal(text: string): TransactionProposal | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const j = JSON.parse(text.slice(start, end + 1));
    if (j.action !== "transaction") return null;
    const amount = Math.round(Number(j.amount));
    if (!Number.isFinite(amount) || amount <= 0) return null;
    const type = j.type === "income" ? "income" : "spending";
    const date =
      typeof j.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(j.date)
        ? j.date
        : moment().format("YYYY-MM-DD");
    return {
      type,
      amount,
      category: String(j.category || (type === "income" ? "درآمد" : "هزینه")).slice(0, 60),
      destination: j.destination ? String(j.destination).slice(0, 60) : undefined,
      date,
      note: j.note ? String(j.note).slice(0, 120) : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Local Persian transaction parser — fully on-device, no network.
 * Understands digits («۵۰ هزار تومن») and spoken number words
 * («پنجاه هزار تومن ناهار», «یک میلیون و پانصد هزار تومان حقوق گرفتم»,
 * colloquial «پنجاه تومن» = ۵۰٬۰۰۰ تومان). Used for tinyasr voice entry so
 * the transcript never leaves the phone unless the user explicitly asks.
 */
const FA_ONES: Record<string, number> = {
  صفر: 0, یک: 1, یه: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, هفت: 7,
  هشت: 8, نه: 9, ده: 10, یازده: 11, دوازده: 12, سیزده: 13, چهارده: 14,
  پانزده: 15, شانزده: 16, هفده: 17, هجده: 18, نوزده: 19, بیست: 20,
  سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هفتاد: 70, هشتاد: 80, نود: 90,
  صد: 100, یکصد: 100, دویست: 200, سیصد: 300, چهارصد: 400, پانصد: 500,
  ششصد: 600, هفتصد: 700, هشتصد: 800, نهصد: 900,
};
const FA_SCALES: Record<string, number> = {
  هزار: 1_000, میلیون: 1_000_000, میلیارد: 1_000_000_000,
};

/** Parse a Persian number-word phrase starting at tokens[i]; returns value + next index. */
function parseFaNumberWords(
  tokens: string[],
  start: number,
): { value: number; next: number } | null {
  let total = 0;
  let current = 0;
  let i = start;
  let consumed = false;
  let lastScale = Infinity;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok === "و" && consumed) {
      // «و» only continues the number if a number word follows
      // («یک میلیون و نیم», «یک میلیون و پانصد هزار»).
      const after = tokens[i + 1];
      if (
        after !== undefined &&
        (after in FA_ONES || after in FA_SCALES || after === "نیم")
      ) {
        i += 1;
        continue;
      }
      break;
    }
    if (tok in FA_ONES) {
      current += FA_ONES[tok];
      consumed = true;
      i += 1;
      continue;
    }
    if (tok in FA_SCALES) {
      const scale = FA_SCALES[tok];
      if (scale >= lastScale && total > 0) break;
      total += (current || 1) * scale;
      current = 0;
      lastScale = scale;
      consumed = true;
      i += 1;
      continue;
    }
    if (tok === "نیم" && tokens[i + 1] in FA_SCALES) {
      // «نیم میلیون» = ۵۰۰٬۰۰۰
      total += FA_SCALES[tokens[i + 1]] / 2;
      consumed = true;
      i += 2;
      continue;
    }
    if (tok === "نیم" && consumed && lastScale !== Infinity) {
      // «یک میلیون و نیم» = ۱٬۵۰۰٬۰۰۰ — half of the last scale spoken.
      total += lastScale / 2;
      i += 1;
      continue;
    }
    break;
  }
  if (!consumed) return null;
  return { value: total + current, next: i };
}

export function parseLocalProposal(raw: string): TransactionProposal | null {
  const normalized = faDigits(raw)
    .replace(/[,٬]/g, "")
    .replace(/‌/g, " ")
    .replace(/[؟?!.,،؛:«»"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = normalized.split(" ").filter(Boolean);

  let amount: number | null = null;
  let amountSpan: [number, number] | null = null; // token range consumed by amount
  let colloquial = false;

  // Collect every number candidate, then prefer the real amount: a number
  // carrying a scale («هزار»/«میلیون») or followed by a currency word beats
  // a bare quantity/unit/weekday number («دو تا نون خریدم پنجاه هزار تومن»
  // is ۵۰٬۰۰۰, not ۲; «سه شنبه پنجاه هزار تومن بنزین زدم» is ۵۰٬۰۰۰, not ۳).
  const candidates: { value: number; span: [number, number]; strong: boolean }[] =
    [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const digitMatch = tok.match(/^(\d+(?:\.\d+)?)$/);
    if (digitMatch) {
      let value = parseFloat(digitMatch[1]);
      let next = i + 1;
      // «۵۰ هزار» / «۲ میلیون و ۵۰۰ هزار» / «۲ میلیون و نیم» digit + scale.
      if (tokens[next] in FA_SCALES) {
        let lastScale = FA_SCALES[tokens[next]];
        let total = value * lastScale;
        next += 1;
        while (
          tokens[next] === "و" &&
          tokens[next + 1] !== undefined &&
          (/^\d+(?:\.\d+)?$/.test(tokens[next + 1]) ||
            tokens[next + 1] in FA_ONES ||
            tokens[next + 1] === "نیم")
        ) {
          if (tokens[next + 1] === "نیم") {
            total += lastScale / 2;
            next += 2;
            continue;
          }
          const part = /^\d/.test(tokens[next + 1])
            ? { value: parseFloat(tokens[next + 1]), next: next + 2 }
            : parseFaNumberWords(tokens, next + 1);
          if (!part) break;
          let partValue = part.value;
          let partNext = part.next;
          if (tokens[partNext] in FA_SCALES) {
            lastScale = FA_SCALES[tokens[partNext]];
            partValue *= lastScale;
            partNext += 1;
          }
          total += partValue;
          next = partNext;
        }
        value = total;
      }
      if (value > 0) {
        const strong =
          tokens.slice(i, next).some((t) => t in FA_SCALES) ||
          ["تومان", "تومن", "ریال"].includes(tokens[next]);
        candidates.push({ value, span: [i, next], strong });
      }
      i = next - 1;
      continue;
    }
    if (tok in FA_ONES || tok in FA_SCALES || tok === "نیم") {
      const parsed = parseFaNumberWords(tokens, i);
      if (parsed && parsed.value > 0) {
        const strong =
          tokens.slice(i, parsed.next).some((t) => t in FA_SCALES) ||
          ["تومان", "تومن", "ریال"].includes(tokens[parsed.next]);
        candidates.push({ value: parsed.value, span: [i, parsed.next], strong });
        i = parsed.next - 1;
      }
    }
  }
  const chosen = candidates.find((c) => c.strong) ?? candidates[0];
  if (chosen) {
    amount = chosen.value;
    amountSpan = chosen.span;
  }
  if (amount === null || !amountSpan || amount <= 0) return null;

  // Currency word right after the amount (or anywhere) decides units.
  const after = tokens[amountSpan[1]];
  const hasToman = after === "تومان" || after === "تومن";
  const hasRial = after === "ریال";
  if (hasRial) amount /= 10;
  // Colloquial speech: «پنجاه تومن خرج شد» means ۵۰٬۰۰۰ تومان.
  if (hasToman && amount < 1000) {
    amount *= 1_000;
    colloquial = true;
  }
  amount = Math.round(amount);
  if (!amount || amount <= 0) return null;

  // The verb decides the type: «حقوق کارگر رو دادم» is spending even though
  // «حقوق» appears; «حقوق گرفتم» is income. Expense verbs win over income
  // nouns, income words only count when no expense verb is present.
  const expenseVerbs = /(دادم|پرداخت|خریدم|خرج کردم|خرج شد|هزینه کردم)/;
  const incomeWords =
    /(حقوق|درآمد|گرفتم|واریز|دریافت|فروختم|پول اومد|پول آمد|پول اومده|دستمزد|یارانه)/;
  const type =
    !expenseVerbs.test(normalized) && incomeWords.test(normalized)
      ? "income"
      : "spending";

  let date = moment().format("YYYY-MM-DD");
  if (/(پریروز)/.test(normalized))
    date = moment().subtract(2, "day").format("YYYY-MM-DD");
  else if (/(دیروز)/.test(normalized))
    date = moment().subtract(1, "day").format("YYYY-MM-DD");

  const stopWords = new Set([
    "تومان", "تومن", "ریال", "خرج", "کردم", "خریدم", "دادم", "پرداخت",
    "گرفتم", "ثبت", "کن", "اضافه", "هزینه", "درآمد", "شد", "امروز",
    "دیروز", "پریروز", "برای", "بابت", "واسه", "رو", "را", "به", "از",
    "یه", "یک",
  ]);
  const categoryTokens = tokens.filter(
    (tok, idx) =>
      (idx < amountSpan![0] || idx >= amountSpan![1]) && !stopWords.has(tok),
  );
  const category = categoryTokens.join(" ").trim();

  return {
    type,
    amount,
    category: (category || (type === "income" ? "درآمد" : "هزینه")).slice(0, 60),
    date,
    note: colloquial
      ? "مبلغ گفتاری حساب شد (مثلاً «پنجاه تومن» = ۵۰٬۰۰۰ تومان)؛ اگر درست نیست لغو کن."
      : undefined,
  };
}

export const looksLikeTransaction = (t: string) =>
  /(\d|[۰-۹])/.test(t) &&
  /(تومان|تومن|ریال|هزار|میلیون|خرج|خرید|حقوق|درآمد|گرفتم|دادم|پرداخت|واریز)/.test(t);

export const looksLikeAnalysis = (t: string) =>
  /(تحلیل|گزارش|چقدر خرج|کجا.*خرج|موجودی|پس‌انداز|پس انداز|بدهکار|بده‌بستون|روند|این ماه|ماه گذشته|خلاصه)/.test(
    t,
  );

// ---- local financial summary (aggregate only, no loan names) ----
export async function buildFinancialSummary(): Promise<string> {
  const db = await getDbConnection();
  const start = moment()
    .locale("fa")
    .startOf("jMonth")
    .locale("en")
    .format("YYYY-MM-DD");
  const one = async (sql: string, p: any[] = []) =>
    (await db.getFirstAsync<{ t: number | null }>(sql, p))?.t ?? 0;
  const [income, spending, monthIn, monthOut, receivable, payable] =
    await Promise.all([
      one("SELECT SUM(amount) t FROM incomes"),
      one("SELECT SUM(amount) t FROM spendings"),
      one("SELECT SUM(amount) t FROM incomes WHERE DATE(transaction_date) >= ?", [start]),
      one("SELECT SUM(amount) t FROM spendings WHERE DATE(transaction_date) >= ?", [start]),
      one(
        "SELECT SUM(amount - COALESCE(paid_amount,0)) t FROM loans WHERE type='receivable' AND COALESCE(is_settled,0)=0",
      ),
      one(
        "SELECT SUM(amount - COALESCE(paid_amount,0)) t FROM loans WHERE type='payable' AND COALESCE(is_settled,0)=0",
      ),
    ]);
  const top = await db.getAllAsync<{ title: string; t: number }>(
    `SELECT si.title AS title, SUM(s.amount) AS t
     FROM spendings s JOIN spending_items si ON si.id = s.item_id
     WHERE DATE(s.transaction_date) >= ?
     GROUP BY si.title ORDER BY t DESC LIMIT 5`,
    [start],
  );
  const fa = (n: number) => Math.round(n).toLocaleString("fa-IR");
  const lines = [
    `موجودی کلی: ${fa(income - spending)} تومان`,
    `درآمد این ماه شمسی: ${fa(monthIn)} تومان`,
    `هزینهٔ این ماه شمسی: ${fa(monthOut)} تومان`,
    `طلب تسویه‌نشده: ${fa(receivable)} تومان`,
    `بدهی تسویه‌نشده: ${fa(payable)} تومان`,
  ];
  if (top.length)
    lines.push(
      "دسته‌های پرهزینهٔ این ماه: " +
        top.map((r) => `${r.title} ${fa(r.t)} تومان`).join("، "),
    );
  return lines.join("\n");
}
