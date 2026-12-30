# nist — 0.0.9

Personal finance manager, a WinUI 3 redesign/fork of [Para](https://github.com/pooyabe/Para) by pooyabe. Offline, private, Jalali calendar, Persian RTL.

Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later), same as Para. See LICENSE. Original project: Para — Personal Accountant Application by pooyabe.

Settings → «لاگ‌ها» keeps a local-only technical log on the phone (share/copy/clear, nothing sent automatically, no financial data or API keys in it).

Experimental offline Persian voice entry uses [tinyasr](https://github.com/dkaraush/tinyasr) (GPL-3.0-or-later, with app-store exception) and Silero VAD (MIT). The Persian model is an optional in-app download, not bundled.

Note for building 0.0.9: the prebuilt native library ships in this repository as text-encoded `android/app/src/main/jniLibs/arm64-v8a/libtinyasr.so.b64`; `android/app/build.gradle` decodes it to `libtinyasr.so` at configuration time and verifies its SHA-256, so a plain clone builds. The raw `.so` is also included in the `nist-0.0.9-source.zip` source archive.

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
