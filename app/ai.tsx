import { IconSymbol, Mother, Span } from "@/components/Elements";
import { AcrylicCard, PressableScale, Reveal } from "@/components/WinUI";
import {
  askAssistant,
  askGeminiVoiceTransaction,
  ensureGeminiVoiceReady,
  buildFinancialSummary,
  hasAiKey,
  loadAiSettings,
  looksLikeAnalysis,
  looksLikeTransaction,
  parseLocalProposal,
  parseModelProposal,
  type AiMessage,
  type TransactionProposal,
} from "@/hooks/AI/aiAssistant";
import { bumpDataRevision } from "@/hooks/BackEnd/useDataRevision";
import { isAppLocked, subscribeAppLocked } from "@/hooks/appLock";
import { addIncome } from "@/hooks/DB/actions/addIncome";
import { addSpending } from "@/hooks/DB/actions/addSpending";
import { useColors } from "@/hooks/useColorScheme";
import {
  cancelVoiceRecording,
  ensureMicPermission,
  loadVoiceEnabled,
  loadVoiceMethod,
  modelStatus,
  startVoiceRecording,
  stopVoiceAndTranscribe,
  stopVoiceRecordingForGemini,
  voiceNativeAvailable,
  type VoiceMethod,
} from "@/hooks/AI/tinyAsr";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import moment from "jalali-moment";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ChatItem =
  | { kind: "msg"; id: number; role: "user" | "assistant"; text: string }
  | { kind: "proposal"; id: number; proposal: TransactionProposal; done?: string }
  | { kind: "consent"; id: number; question: string; summary: string; done?: string }
  | { kind: "voiceFallback"; id: number; text: string; done?: string };

const CHIPS = [
  "۵۰ هزار تومن ناهار",
  "این ماه کجا بیشتر خرج کردم؟",
  "برای پس‌انداز چه پیشنهادی داری؟",
];

const faAmount = (n: number) => Math.round(n).toLocaleString("fa-IR") + " تومان";

export default function AiChatPage() {
  const params = useLocalSearchParams<{ voice?: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ChatItem[]>([
    {
      kind: "msg",
      id: 1,
      role: "assistant",
      text: "سلام! می‌تونی خرج یا درآمدت رو با زبان خودت بگی تا قبل از ثبت، پیش‌نمایشش رو نشونت بدم؛ یا دربارهٔ خرج‌هات بپرسی.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [keyReady, setKeyReady] = useState<boolean | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceMethod, setVoiceMethod] = useState<VoiceMethod>("tinyasr");
  const [voiceState, setVoiceState] = useState<
    "idle" | "recording" | "processing"
  >("idle");
  const [voiceSettingsReady, setVoiceSettingsReady] = useState(false);
  const [appLocked, setAppLocked] = useState(isAppLocked());
  useEffect(() => subscribeAppLocked(setAppLocked), []);
  const [confirmingIds, setConfirmingIds] = useState<ReadonlySet<number>>(
    new Set(),
  );
  // Synchronous guards: a double tap must never record/send twice, even
  // before React re-renders the disabled state.
  const confirmingRef = useRef<Set<number>>(new Set());
  const actedRef = useRef<Set<number>>(new Set());
  const autoVoiceStartedRef = useRef(false);
  const idRef = useRef(2);
  const scrollRef = useRef<ScrollView>(null);
  const nextId = () => idRef.current++;

  useEffect(() => {
    loadAiSettings()
      .then((s) => hasAiKey(s.provider))
      .then(setKeyReady)
      .catch(() => setKeyReady(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      Promise.all([loadVoiceEnabled(), loadVoiceMethod()])
        .then(([enabled, method]) => {
          setVoiceEnabled(enabled);
          setVoiceMethod(method);
          setVoiceSettingsReady(true);
        })
        .catch(() => {
          setVoiceEnabled(false);
          setVoiceSettingsReady(true);
        });
    }, []),
  );

  useEffect(
    () => () => {
      cancelVoiceRecording().catch(() => undefined);
    },
    [],
  );

  const push = (item: ChatItem) =>
    setItems((prev) => {
      const next = [...prev, item];
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
      return next;
    });

  const history = (): AiMessage[] =>
    items
      .filter((i): i is Extract<ChatItem, { kind: "msg" }> => i.kind === "msg")
      .map((i) => ({ role: i.role, text: i.text }));

  async function runAsk(question: string, summary?: string) {
    setBusy(true);
    try {
      const text = summary
        ? `${question}\n\nخلاصهٔ مالی من (فقط بر اساس همین عددها جواب بده):\n${summary}`
        : question;
      const answer = await askAssistant(history(), text);
      const proposal =
        parseModelProposal(answer) ??
        (looksLikeTransaction(question) ? parseLocalProposal(question) : null);
      if (proposal) {
        push({ kind: "proposal", id: nextId(), proposal });
      } else {
        push({ kind: "msg", id: nextId(), role: "assistant", text: answer });
      }
    } catch (e: any) {
      const local = looksLikeTransaction(question)
        ? parseLocalProposal(question)
        : null;
      if (local) {
        push({
          kind: "msg",
          id: nextId(),
          role: "assistant",
          text: "به مدل وصل نشدم، ولی از متن خودت این پیش‌نمایش رو ساختم؛ قبل از ثبت بررسیش کن.",
        });
        push({ kind: "proposal", id: nextId(), proposal: local });
      } else {
        push({
          kind: "msg",
          id: nextId(),
          role: "assistant",
          text: e?.message || "خطایی پیش آمد؛ دوباره تلاش کن.",
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function send(raw?: string) {
    const question = (raw ?? input).trim();
    if (!question || busy) return;
    setInput("");
    push({ kind: "msg", id: nextId(), role: "user", text: question });

    if (looksLikeAnalysis(question)) {
      const settings = await loadAiSettings();
      if (settings.summaryConsent === "never") {
        push({
          kind: "msg",
          id: nextId(),
          role: "assistant",
          text: "طبق تنظیماتت خلاصهٔ مالی برای مدل فرستاده نمی‌شه. اگر خواستی، از تنظیمات ← دستیار هوش مصنوعی اجازهٔ ارسال خلاصه رو عوض کن؛ یا سؤال رو بدون دادهٔ مالی بپرس.",
        });
        return;
      }
      const summary = await buildFinancialSummary();
      if (settings.summaryConsent === "ask") {
        push({ kind: "consent", id: nextId(), question, summary });
        return;
      }
      await runAsk(question, summary);
      return;
    }
    await runAsk(question);
  }

  async function toggleVoice() {
    if (voiceState === "processing" || busy) return;
    if (voiceState === "recording") {
      setVoiceState("processing");
      try {
        if (voiceMethod === "gemini") {
          const audio = await stopVoiceRecordingForGemini();
          if (!audio) {
            setVoiceState("idle");
            push({
              kind: "msg",
              id: nextId(),
              role: "assistant",
              text: "ضبط خیلی کوتاه بود؛ نزدیک‌تر به گوشی و واضح‌تر بگو، مثلاً «پنجاه هزار تومن ناهار خرج شد».",
            });
            return;
          }
          const result = await askGeminiVoiceTransaction(audio);
          setVoiceState("idle");
          if (result.transcript) {
            push({
              kind: "msg",
              id: nextId(),
              role: "user",
              text: result.transcript,
            });
          }
          if (result.proposal) {
            push({ kind: "proposal", id: nextId(), proposal: result.proposal });
          } else {
            push({
              kind: "msg",
              id: nextId(),
              role: "assistant",
              text:
                result.message ||
                "از صدا تراکنش مشخصی درنیامد؛ مبلغ و موضوع را واضح‌تر بگو، مثلاً «پنجاه هزار تومن ناهار خرج شد».",
            });
          }
          return;
        }

        const text = await stopVoiceAndTranscribe();
        setVoiceState("idle");
        if (!text) {
          push({
            kind: "msg",
            id: nextId(),
            role: "assistant",
            text: "صدایی تشخیص داده نشد؛ نزدیک‌تر به گوشی و واضح‌تر بگو، مثلاً «پنجاه هزار تومن ناهار».",
          });
          return;
        }
        // tinyasr is fully offline: the transcript is parsed on-device and
        // never sent to the AI provider unless the user explicitly chooses
        // that in the fallback card below.
        push({ kind: "msg", id: nextId(), role: "user", text });
        const local = parseLocalProposal(text);
        if (local) {
          push({
            kind: "msg",
            id: nextId(),
            role: "assistant",
            text: "این پیش‌نمایش رو آفلاین و روی همین گوشی از حرفت ساختم؛ چیزی آنلاین فرستاده نشد. قبل از ثبت بررسیش کن.",
          });
          push({ kind: "proposal", id: nextId(), proposal: local });
        } else {
          push({ kind: "voiceFallback", id: nextId(), text });
        }
      } catch (e: any) {
        setVoiceState("idle");
        push({
          kind: "msg",
          id: nextId(),
          role: "assistant",
          text: e?.message || "ثبت صوتی ناموفق بود؛ دوباره تلاش کن.",
        });
      }
      return;
    }
    try {
      if (voiceMethod === "gemini") {
        await ensureGeminiVoiceReady();
      } else {
        const st = await modelStatus();
        if (!st.ready) {
          push({
            kind: "msg",
            id: nextId(),
            role: "assistant",
            text: "مدل فارسی tinyasr هنوز دانلود نشده؛ از تنظیمات ← ثبت صوتی آزمایشی دانلودش کن (حدود ۳۸ مگابایت)، یا روش جمنای را انتخاب کن.",
          });
          router.navigate("/voice-settings");
          return;
        }
      }
      if (!(await ensureMicPermission(voiceMethod))) {
        push({
          kind: "msg",
          id: nextId(),
          role: "assistant",
          text: "بدون اجازهٔ میکروفون نمی‌تونم صدا ضبط کنم؛ از تنظیمات گوشی اجازهٔ میکروفون نیست را بده.",
        });
        return;
      }
      await startVoiceRecording(voiceMethod);
      setVoiceState("recording");
    } catch (e: any) {
      setVoiceState("idle");
      push({
        kind: "msg",
        id: nextId(),
        role: "assistant",
        text: e?.message || "ضبط صدا شروع نشد؛ دوباره تلاش کن.",
      });
    }
  }

  // Widget / Quick Settings tile / app shortcut deep link: nist://ai?voice=1
  useEffect(() => {
    if (params.voice !== "1") {
      autoVoiceStartedRef.current = false;
      return;
    }
    // Widget/tile voice entry stays behind the app lock: wait for unlock.
    if (appLocked) return;
    if (!voiceSettingsReady || autoVoiceStartedRef.current) return;
    autoVoiceStartedRef.current = true;
    router.setParams({ voice: undefined });
    if (!voiceEnabled || !voiceNativeAvailable()) {
      push({
        kind: "msg",
        id: nextId(),
        role: "assistant",
        text: "ثبت صوتی هنوز فعال نیست؛ اول از تنظیمات ← ثبت صوتی آزمایشی روشنش کن و روش جمنای یا tinyasr را انتخاب کن.",
      });
      router.navigate("/voice-settings");
      return;
    }
    if (voiceState === "idle" && !busy) {
      void toggleVoice();
    }
    // toggleVoice/push are stable enough for this one-shot deep-link action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.voice, voiceSettingsReady, voiceEnabled, appLocked]);

  async function confirmProposal(item: Extract<ChatItem, { kind: "proposal" }>) {
    // Lock from the first tap until recording finishes: double-tapping
    // «تأیید و ثبت» must not create a duplicate transaction.
    if (item.done || confirmingRef.current.has(item.id)) return;
    confirmingRef.current.add(item.id);
    setConfirmingIds(new Set(confirmingRef.current));
    const p = item.proposal;
    try {
      if (p.type === "spending") {
        await addSpending({
          amount: p.amount,
          reasonTitle: p.category,
          importance: "1",
          transactionDate: p.date,
        });
      } else {
        await addIncome({
          amount: p.amount,
          reasonTitle: p.category,
          destinationTitle: p.destination || "نقد",
          transactionDate: p.date,
        });
      }
      bumpDataRevision();
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id && i.kind === "proposal"
            ? { ...i, done: "ثبت شد ✅" }
            : i,
        ),
      );
    } catch {
      // Leave the preview actionable so the user can really retry.
      push({
        kind: "msg",
        id: nextId(),
        role: "assistant",
        text: "ثبت نشد؛ پیش‌نمایش هنوز هست، دوباره «تأیید و ثبت» را بزن.",
      });
    } finally {
      confirmingRef.current.delete(item.id);
      setConfirmingIds(new Set(confirmingRef.current));
    }
  }

  const markDone = (id: number, done: string) =>
    setItems((prev) =>
      prev.map((i) =>
        i.id === id &&
        (i.kind === "proposal" || i.kind === "consent" || i.kind === "voiceFallback")
          ? { ...i, done }
          : i,
      ),
    );

  /** Run an action at most once per card (consent / voice-fallback buttons). */
  const actOnce = (id: number, action: () => void) => {
    if (actedRef.current.has(id)) return;
    actedRef.current.add(id);
    action();
  };

  return (
    <Mother _Hpadding={18}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <IconSymbol type="Ionicons" name="sparkles" size={24} color={colors.theOrange} />
            <Span type="title" style={styles.title}>دستیار هوشمند</Span>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="تنظیمات دستیار"
            onPress={() => router.navigate("/ai-settings")}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.divider, borderRadius: Math.min(colors.radiusControl, 20) }]}
          >
            <IconSymbol type="Ionicons" name="settings-outline" size={20} color={colors.tint} />
          </TouchableOpacity>
        </View>

        {keyReady === false && (
          <Reveal index={0}>
            <AcrylicCard style={styles.noKey}>
              <Span type="defaultSemiBold">هنوز کلید API نداری</Span>
              <Span style={{ color: colors.muted }}>
                برای چت با مدل، کلید خودت رو وارد کن؛ کلید رایگان Gemini از
                aistudio.google.com/apikey گرفته می‌شه و فقط رمزنگاری‌شده روی
                گوشی خودت می‌مونه.
              </Span>
              <PressableScale onPress={() => router.navigate("/ai-settings")}>
                <View style={[styles.primaryBtn, { backgroundColor: colors.mustard, borderRadius: Math.min(colors.radiusControl, 18) }]}>
                  <Span type="defaultBold" style={{ color: colors.onMustard }}>
                    تنظیم کلید دستیار
                  </Span>
                </View>
              </PressableScale>
            </AcrylicCard>
          </Reveal>
        )}

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {items.map((item, idx) => {
            if (item.kind === "msg") {
              const mine = item.role === "user";
              return (
                <Reveal key={item.id} index={Math.min(idx, 4)}>
                  <View
                    style={[
                      styles.bubble,
                      mine
                        ? { backgroundColor: colors.mustard, alignSelf: "flex-start", borderRadius: colors.radiusCard }
                        : { backgroundColor: colors.card, borderColor: colors.divider, alignSelf: "flex-end", borderRadius: colors.radiusCard },
                    ]}
                  >
                    <Span style={{ color: mine ? colors.onMustard : colors.text }}>
                      {item.text}
                    </Span>
                  </View>
                </Reveal>
              );
            }
            if (item.kind === "proposal") {
              const p = item.proposal;
              return (
                <Reveal key={item.id} index={1}>
                  <AcrylicCard style={styles.card}>
                    <Span type="defaultBold">
                      {p.type === "spending" ? "پیش‌نمایش هزینه" : "پیش‌نمایش درآمد"}
                    </Span>
                    <Span>مبلغ: {faAmount(p.amount)}</Span>
                    <Span>دسته‌بندی: {p.category}</Span>
                    {p.type === "income" && (
                      <Span>مقصد: {p.destination || "نقد"}</Span>
                    )}
                    <Span>
                      تاریخ: {moment(p.date).locale("fa").format("jD jMMMM jYYYY")}
                    </Span>
                    {!!p.note && <Span>توضیح: {p.note}</Span>}
                    {item.done ? (
                      <Span type="defaultSemiBold" style={{ color: colors.income }}>
                        {item.done}
                      </Span>
                    ) : (
                      <View style={styles.row}>
                        <PressableScale
                          accessibilityLabel="تأیید و ثبت"
                          onPress={() => confirmProposal(item)}
                        >
                          <View
                            style={[
                              styles.primaryBtn,
                              {
                                backgroundColor: colors.mustard,
                                borderRadius: Math.min(colors.radiusControl, 18),
                                opacity: confirmingIds.has(item.id) ? 0.45 : 1,
                              },
                            ]}
                          >
                            <Span type="defaultBold" style={{ color: colors.onMustard }}>
                              {confirmingIds.has(item.id)
                                ? "در حال ثبت…"
                                : "تأیید و ثبت"}
                            </Span>
                          </View>
                        </PressableScale>
                        <PressableScale
                          accessibilityLabel="لغو"
                          onPress={() => {
                            if (confirmingRef.current.has(item.id)) return;
                            markDone(item.id, "لغو شد؛ چیزی ثبت نشد.");
                          }}
                        >
                          <View
                            style={[
                              styles.ghostBtn,
                              {
                                borderColor: colors.divider,
                                borderRadius: Math.min(colors.radiusControl, 18),
                                opacity: confirmingIds.has(item.id) ? 0.45 : 1,
                              },
                            ]}
                          >
                            <Span type="defaultSemiBold">لغو</Span>
                          </View>
                        </PressableScale>
                      </View>
                    )}
                  </AcrylicCard>
                </Reveal>
              );
            }
            if (item.kind === "voiceFallback") {
              return (
                <Reveal key={item.id} index={1}>
                  <AcrylicCard style={styles.card}>
                    <Span type="defaultBold">
                      از متن صدا مبلغ مشخصی درنیامد
                    </Span>
                    <Span style={{ color: colors.muted }}>
                      متن تشخیص‌داده‌شده روی گوشی ماند و جایی فرستاده نشد:
                    </Span>
                    <Span>«{item.text}»</Span>
                    {item.done ? (
                      <Span type="defaultSemiBold">{item.done}</Span>
                    ) : (
                      <View style={styles.row}>
                        <PressableScale
                          accessibilityLabel="ویرایش متن"
                          onPress={() =>
                            actOnce(item.id, () => {
                              setInput(item.text);
                              markDone(
                                item.id,
                                "متن در کادر پیام گذاشته شد؛ ویرایشش کن و بفرست.",
                              );
                            })
                          }
                        >
                          <View style={[styles.primaryBtn, { backgroundColor: colors.mustard, borderRadius: Math.min(colors.radiusControl, 18) }]}>
                            <Span type="defaultBold" style={{ color: colors.onMustard }}>
                              ویرایش متن
                            </Span>
                          </View>
                        </PressableScale>
                        <PressableScale
                          accessibilityLabel="ارسال به هوش مصنوعی"
                          onPress={() =>
                            actOnce(item.id, () => {
                              markDone(
                                item.id,
                                "با انتخاب خودت متن برای هوش مصنوعی فرستاده شد.",
                              );
                              void runAsk(item.text);
                            })
                          }
                        >
                          <View style={[styles.ghostBtn, { borderColor: colors.divider, borderRadius: Math.min(colors.radiusControl, 18) }]}>
                            <Span type="defaultSemiBold">
                              ارسال به هوش مصنوعی
                            </Span>
                          </View>
                        </PressableScale>
                      </View>
                    )}
                  </AcrylicCard>
                </Reveal>
              );
            }
            return (
              <Reveal key={item.id} index={1}>
                <AcrylicCard style={styles.card}>
                  <Span type="defaultBold">اجازهٔ ارسال خلاصهٔ مالی؟</Span>
                  <Span style={{ color: colors.muted }}>
                    برای جواب این سؤال، فقط همین خلاصهٔ تجمیعی برای مدل
                    فرستاده می‌شه؛ اسم اشخاص و جزئیات تراکنش‌ها فرستاده نمی‌شه:
                  </Span>
                  <Span>{item.summary}</Span>
                  {item.done ? (
                    <Span type="defaultSemiBold">{item.done}</Span>
                  ) : (
                    <View style={styles.row}>
                      <PressableScale
                        onPress={() =>
                          actOnce(item.id, () => {
                            markDone(item.id, "اجازه دادی؛ خلاصه فرستاده شد.");
                            void runAsk(item.question, item.summary);
                          })
                        }
                      >
                        <View style={[styles.primaryBtn, { backgroundColor: colors.mustard, borderRadius: Math.min(colors.radiusControl, 18) }]}>
                          <Span type="defaultBold" style={{ color: colors.onMustard }}>
                            اجازه می‌دم
                          </Span>
                        </View>
                      </PressableScale>
                      <PressableScale
                        onPress={() =>
                          actOnce(item.id, () =>
                            markDone(item.id, "اجازه ندادی؛ چیزی فرستاده نشد."),
                          )
                        }
                      >
                        <View style={[styles.ghostBtn, { borderColor: colors.divider, borderRadius: Math.min(colors.radiusControl, 18) }]}>
                          <Span type="defaultSemiBold">نه</Span>
                        </View>
                      </PressableScale>
                    </View>
                  )}
                </AcrylicCard>
              </Reveal>
            );
          })}
          {busy && (
            <View style={styles.busy}>
              <ActivityIndicator color={colors.tint} />
              <Span style={{ color: colors.muted }}>دستیار داره فکر می‌کنه…</Span>
            </View>
          )}
        </ScrollView>

        <View style={styles.chips}>
          {CHIPS.map((chip) => (
            <TouchableOpacity
              key={chip}
              accessibilityRole="button"
              disabled={busy}
              onPress={() => send(chip)}
              style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.divider, borderRadius: 999 }]}
            >
              <Span style={styles.chipText}>{chip}</Span>
            </TouchableOpacity>
          ))}
        </View>

        {voiceState !== "idle" && (
          <View style={styles.busy}>
            <ActivityIndicator color={colors.tint} />
            <Span style={{ color: colors.muted }}>
              {voiceState === "recording"
                ? voiceMethod === "gemini"
                  ? "در حال ضبط برای جمنای… حرفت که تمام شد دکمهٔ توقف را بزن."
                  : "در حال ضبط… حرفت که تمام شد دکمهٔ توقف را بزن."
                : voiceMethod === "gemini"
                  ? "در حال ارسال صدا به جمنای و ساخت پیش‌نمایش…"
                  : "در حال تبدیل صدا به متن روی گوشی…"}
            </Span>
          </View>
        )}

        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: colors.card,
              borderColor: colors.divider,
              borderRadius: colors.radiusSheet,
              marginBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="پیامت رو بنویس…"
            placeholderTextColor={colors.placeHolderColor}
            accessibilityLabel="پیام به دستیار"
            multiline
            style={[styles.input, { color: colors.text }]}
          />
          {voiceEnabled && voiceNativeAvailable() && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                voiceState === "recording"
                  ? "توقف ضبط و تبدیل به متن"
                  : "ثبت صوتی"
              }
              disabled={busy || voiceState === "processing"}
              onPress={toggleVoice}
              style={[
                styles.sendBtn,
                {
                  backgroundColor:
                    voiceState === "recording" ? colors.theRed : colors.card,
                  borderColor: colors.divider,
                  borderWidth: 1,
                  borderRadius: 999,
                  opacity: busy || voiceState === "processing" ? 0.45 : 1,
                },
              ]}
            >
              {voiceState === "processing" ? (
                <ActivityIndicator color={colors.tint} />
              ) : (
                <IconSymbol
                  type="Ionicons"
                  name={voiceState === "recording" ? "stop" : "mic"}
                  size={20}
                  color={voiceState === "recording" ? "#FFFFFF" : colors.tint}
                />
              )}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="ارسال"
            disabled={busy || !input.trim()}
            onPress={() => send()}
            style={[
              styles.sendBtn,
              {
                backgroundColor: colors.mustard,
                borderRadius: 999,
                opacity: busy || !input.trim() ? 0.45 : 1,
              },
            ]}
          >
            <IconSymbol type="Ionicons" name="arrow-up" size={20} color={colors.onMustard} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    direction: "rtl",
  },
  headerTitle: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  title: { fontSize: 24, lineHeight: 32, flexShrink: 1 },
  iconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  noKey: { gap: 10, marginBottom: 12 },
  scroll: { direction: "rtl", gap: 10, paddingVertical: 8 },
  bubble: {
    maxWidth: "88%",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "transparent",
  },
  card: { gap: 8, alignSelf: "stretch" },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 },
  primaryBtn: { paddingVertical: 12, paddingHorizontal: 18, alignItems: "center" },
  ghostBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    borderWidth: 1,
  },
  busy: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 8, direction: "rtl" },
  chip: { borderWidth: 1, paddingVertical: 8, paddingHorizontal: 12 },
  chipText: { fontSize: 13 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    borderWidth: 1,
    padding: 8,
    direction: "rtl",
  },
  input: {
    flex: 1,
    fontFamily: "VazirRegular",
    fontSize: 16,
    lineHeight: 24,
    textAlign: "right",
    maxHeight: 110,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
