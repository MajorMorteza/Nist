# nist — 0.0.7

Personal finance manager, a WinUI 3 redesign/fork of [Para](https://github.com/pooyabe/Para) by pooyabe. Offline, private, Jalali calendar, Persian RTL.

Licensed under GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later), same as Para. See LICENSE. Original project: Para — Personal Accountant Application by pooyabe.

Experimental offline Persian voice entry uses [tinyasr](https://github.com/dkaraush/tinyasr) (GPL-3.0-or-later, with app-store exception) and Silero VAD (MIT). The Persian model is an optional in-app download, not bundled.

Note for building 0.0.7: the prebuilt native library `android/app/src/main/jniLibs/arm64-v8a/libtinyasr.so` is a binary file and is not carried by the text-only snapshot commit to this repository; it is included in the `nist-0.0.7-source.zip` source archive. Place it at that path before building, or rebuild tinyasr for arm64-v8a with its C API.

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
