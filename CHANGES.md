# Changes

## nist 0.2 beta (11 Dey 1405)

- Fix restoring a backup file failing on Android with «Unsupported scheme for location 'content://…'»: the document picker was used with `copyToCacheDirectory: false`, so it returned a `content://` URI that the legacy `readAsStringAsync` cannot read, and every import failed before parsing — including a valid Para backup. The picked file is now copied into the app cache (`copyToCacheDirectory: true`, a `file://` URI), with a new-API `File.text()` fallback if a `content://` URI still comes back. Restore stays transactional, so a failed import leaves existing data untouched. Version numbering follows the published 0.1 beta: this build is 0.2 beta (versionCode 17)

## nist 0.0.15 (10 Dey 1405)

- Fix three offline voice-entry parser mistakes found by testing realistic spoken sentences: «و نیم» after a scale is no longer dropped («یک میلیون و نیم حقوق گرفتم» = ۱٬۵۰۰٬۰۰۰, «۲ میلیون و نیم» = ۲٬۵۰۰٬۰۰۰, and «نیم» no longer leaks into the category); a quantity/unit/weekday number no longer wins over the real amount («دو تا نون خریدم پنجاه هزار تومن» = ۵۰٬۰۰۰ not ۲, «سه شنبه پنجاه هزار تومن بنزین زدم» = ۵۰٬۰۰۰ not ۳ — a number with هزار/میلیون or a currency word is preferred); and the verb decides income vs spending («حقوق کارگر رو دادم پنج میلیون تومن» is spending, «حقوق گرفتم» stays income)

## nist 0.0.14 (10 Dey 1405)

- Fix the first-run interactive tour appearing over the welcome name-entry screen («سلام! اسمت چیه؟»): the tour auto-started from the root layout as soon as the app opened, before onboarding. It now auto-starts only after a name is saved and the user is on the Home screen, so a first run is welcome → name → Home → tour, and the tour never covers the name entry. Re-running it from Settings → «راهنما» is unchanged
- Saving the entered name now retries once if the settings write fails, so the welcome screen does not come back on the next launch because of a transient database error

## nist 0.0.13 (10 Dey 1405)

- tinyasr voice entry is now truly offline end to end: the transcript is parsed on-device by a local Persian parser (digits and spoken number words, e.g. «پنجاه هزار تومن ناهار», colloquial «پنجاه تومن» = ۵۰٬۰۰۰ تومان, income/expense, category, امروز/دیروز/پریروز) into the same confirm preview. Nothing is sent to the AI provider unless the user explicitly taps «ارسال به هوش مصنوعی» on the fallback card shown when no amount could be parsed (raw transcript shown there, with an edit option). Gemini online voice entry is unchanged
- Double-tapping «تأیید و ثبت» can no longer record a transaction twice: the preview buttons lock synchronously from the first tap until recording finishes (cancel included); consent and voice-fallback cards act at most once. A failed recording leaves the preview actionable for a real retry
- App lock warm return: going to the background immediately covers the financial screen with an opaque privacy cover (also in the recents snapshot), and returning after the 30 s grace swaps the cover for the lock synchronously, so the financial screen never flashes for a frame

## nist 0.0.12 (9 Dey 1405)

- Settings reorganized into four groups agreed with Morteza: «دستیار و ثبت صوتی» (AI assistant key/model, voice entry method and Persian model), «ظاهر و ویجت» (style/palette/light-dark/animations, widget & Quick Settings guide on its own page), «داده‌ها و امنیت» (backup/restore, app lock & fingerprint, categories, reminders) and «درباره» (version, local logs, help, privacy, licenses). Summary card on top (logo, user name, version, lock and voice-entry status chips) plus settings search across every item. All previous sub-pages keep their routes; nothing was removed
- About now links both repositories: nist (https://github.com/MajorMorteza/Nist) and Para (https://github.com/pooyabe/Para), with clear attribution that nist is a fork of Para, plus the live app version and a licenses section (AGPL-3.0-or-later for nist/Para, GPL-3.0-or-later tinyasr, MIT Silero VAD)

## nist 0.0.11 (9 Dey 1405)

- Optional app lock (Settings → «قفل برنامه»): numeric PIN 4–8 digits with confirm entry, stored only as a salted PBKDF2 hash on the phone (never plain text, never logged), plus optional fingerprint unlock through the platform BiometricPrompt with the USE_BIOMETRIC permission. Lock screen with a palette/style-aware PIN pad on launch and when returning from the background (30 s grace), growing delay after wrong PINs, change/disable only after entering the current PIN, and a clear no-recovery warning before enabling. Widget/Quick Settings/shortcut voice entry waits behind the lock instead of recording. Local log records lock events without the PIN

## nist 0.0.10 (9 Dey 1405)

- Gemini online voice entry beside tinyasr offline: Settings → «ثبت صوتی آزمایشی» lets the user choose «جمنای (آنلاین)» or «tinyasr (آفلاین)». In Gemini mode the recorded WAV clip is sent inline to Gemini with the user's own key/model and the structured result (amount/type/category/destination/date/note) enters the same transaction preview/confirm flow; nothing is recorded without confirmation. Clear Persian errors when the provider is not Gemini or key/model is missing. Local log records Gemini voice events with HTTP status only — no amounts, transaction text or API keys
- Quick voice entry without opening nist first: home-screen widget «ثبت صوتی», Quick Settings tile and app shortcut all deep-link to the assistant recording flow with the selected method; setup guide added to voice settings

## nist 0.0.9 (9 Dey 1405)

- Fix experimental voice entry failing on device with «کتابخانهٔ بومی tinyasr در این بیلد نیست»: `libtinyasr.so` has no DT_SONAME, so linking the JNI bridge by full path recorded the build-machine path as DT_NEEDED and Android could not find the library on the phone. The bridge now links by name (`-l:libtinyasr.so`, DT_NEEDED = `libtinyasr.so`), `tinyasr` is loaded before the bridge, and R8 keep rules protect the JNI class/methods
- Native load failures now show the real UnsatisfiedLinkError in the UI and local log instead of a generic message

## nist 0.0.8 (8 Dey 1405)

- Carries Hark's 0.0.7 crash fix (de5835a): custom CMake moved to `src/main/jni` and also builds React Native's `libappmodules.so`, so the app no longer crashes after the splash screen
- Local log section (Settings → «لاگ‌ها»), like Vivlume's log but fully on-device: technical events and errors only (app start/version, database, tinyasr model download/load, recording/recognition, AI provider errors without the API key, backup import/export), Jalali timestamps, level filter (all/info/warning/error), share sheet, copy and clear. Nothing is sent automatically; amounts, transaction text, names and API keys never enter the log (messages are sanitized before saving). Rotating store capped at 400 entries / 256 KB

## nist 0.0.7 (8 Dey 1405)

- Experimental offline Persian voice entry with tinyasr (GPL-3.0-or-later): Settings → «ثبت صوتی آزمایشی» toggle (off removes the mic button, data stays), optional in-app download of the Persian model + Silero VAD (~38 MB, not bundled), mic button in the AI chat, on-device recording/recognition (AudioRecord 16 kHz, no audio uploaded), recognized text enters the same transaction preview/confirm flow; nothing is recorded without the user's confirmation
- Native tinyasr library built for arm64-v8a (API 10) with a Kotlin/JNI bridge; RECORD_AUDIO permission added

## nist 0.0.6 (7 Dey 1405)

- AI model picker in Settings → «دستیار هوش مصنوعی»: after the key is saved, the live model list of that provider is fetched with the user's own key (Gemini `GET /v1beta/models`, only `generateContent` models; OpenAI `/v1/models`, chat models only; OpenRouter/Meta/custom `/models`), shown in a searchable picker with a refresh button; the chosen model is saved and used by chat. Manual model-name entry stays as fallback, with clear Persian errors. The key is never logged

## nist 0.0.5 (7 Dey 1405)

- AI assistant with the user's own provider key (Gemini/OpenAI/OpenRouter/Meta/custom), adapted from Vibe Player's protocol with prompt caching; key encrypted on-device with Android Keystore, never in plain text or logs
- Bold «دستیار هوشمند» button on Home under the balance card; small AI icon in the header of the other pages
- Chat: natural-language Persian transaction entry with preview and explicit confirm/cancel before anything is recorded; financial analysis only from a local aggregate summary, sent only with the user's consent setting (ask/always/never)
- Settings → «دستیار هوش مصنوعی»: provider, model, base URL, key save/test/delete, free Gemini key guide, privacy explanation

## nist 0.0.3 (7 Dey 1405)

- Welcome name-entry screen on first run (and after updating when no name is saved): empty-wallet logo, «سلام! اسمت چیه؟», name input, «شروع کنیم»; name stored locally in app_settings (`user_name`)
- Home header greets the saved user name instead of a hardcoded name
- Name can be edited later in Settings → Appearance («نام تو»)

- Fix category rename modal staying under the keyboard on Android
- Add a loan reminders management section to Settings with an instructional empty state
- Add an Appearance settings page separating theme and category sort order (by name or most used) across category selectors
- Group Settings navigation links inside a single framed list card
- Apply the framed list card and icon header template to all Settings sub-pages
- Removed mustard + FAB from tab bar (app/(tabs)/_layout.tsx)
- New nist logo/icon (empty wallet + spiderweb): launcher icons, adaptive icon, splash, in-app logo (assets/images/logo.png); icon background #013640
