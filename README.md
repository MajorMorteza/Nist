# nist — 0.2 beta

Personal finance manager, a WinUI 3 redesign/fork of [Para](https://github.com/pooyabe/Para) by pooyabe. Offline, private, Jalali calendar, Persian RTL.

Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later), same as Para. See LICENSE. Original project: Para — Personal Accountant Application by pooyabe.

Settings are grouped into «دستیار و ثبت صوتی», «ظاهر و ویجت», «داده‌ها و امنیت» and «درباره», with a summary card (name, version, lock and voice-entry status) and settings search on top. About links both repositories: nist (https://github.com/MajorMorteza/Nist) and Para (https://github.com/pooyabe/Para), the upstream project nist is a fork of.

Settings → «داده‌ها و امنیت» → «قفل برنامه» is an optional app lock: numeric PIN (4–8 digits, stored only as a salted PBKDF2 hash on the phone) plus fingerprint unlock via the platform BiometricPrompt (USE_BIOMETRIC). The lock screen appears on launch and when returning from the background; widget/Quick Settings voice entry stays behind it. A forgotten PIN has no recovery.

Settings → «درباره» → «لاگ‌ها» keeps a local-only technical log on the phone (share/copy/clear, nothing sent automatically, no financial data or API keys in it).

Voice entry can use Gemini online (audio sent to Google with the user's own key/model) or tinyasr fully offline (audio and transcript stay on the phone; the preview is built by a local Persian parser and nothing goes online unless the user explicitly chooses to send the text to the AI); the user chooses in Settings → «دستیار و ثبت صوتی» → «ثبت صوتی آزمایشی». A home-screen widget, Quick Settings tile and app shortcut («ثبت صوتی») open the same recording flow directly; the result always needs the user's confirmation before anything is recorded.

Experimental offline Persian voice entry uses [tinyasr](https://github.com/dkaraush/tinyasr) (GPL-3.0-or-later, with app-store exception) and Silero VAD (MIT). The Persian model is an optional in-app download, not bundled.

Note for building 0.2 beta: the prebuilt native library ships in this repository as text-encoded `android/app/src/main/jniLibs/arm64-v8a/libtinyasr.so.b64`; `android/app/build.gradle` decodes it to `libtinyasr.so` at configuration time and verifies its SHA-256, so a plain clone builds. The raw `.so` is also included in the the source archive.

---

# Para - (simple) Personal Finance Manager
## See where your money goes.
Para is a free and open-source personal finance manager designed to help you track your income and expenses without compromising your privacy.

Simple, private, and completely offline.

## Download and Install

[Get APK for all versions](https://github.com/pooyabe/Para/releases)
[Install from Bazaar](https://cafebazaar.ir/app/com.Para.app)



## Contribute
Para developed on ReactNative/Expo. so just clone and:
1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the app**

   ```bash
   npx expo start
   ```
---

**Happy coding!**



## License

Para is free and open-source software licensed under
the GNU Affero General Public License v3.0 or later
([AGPL-3.0-or-later](./LICENSE)).

See the [LICENSE](./LICENSE) file for the full license text.
