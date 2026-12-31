import { Div, IconSymbol, Mother, Span } from "@/components/Elements";
import { useColors } from "@/hooks/useColorScheme";
import Constants from "expo-constants";
import { router } from "expo-router";
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

const contactEmail = "pooyabehravesh@gmail.com";
const NIST_REPO_URL = "https://github.com/MajorMorteza/Nist";
const PARA_REPO_URL = "https://github.com/pooyabe/Para";

export default function AboutPage() {
  const colors = useColors();

  return (
    <Mother style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Div style={styles.hero}>
          <Div
            style={[
              styles.logoFrame,
              { backgroundColor: colors.infoBackground },
            ]}
          >
            <Image
              source={require("@/assets/images/icon.png")}
              style={styles.logo}
            />
          </Div>
          <Span type="title" style={styles.title}>
            نیست
          </Span>
          <Span
            type="subtitle"
            style={[styles.tagline, { color: colors.muted }]}
          >
            مدیریت مالی، ساده و بی‌دردسر
          </Span>
          <Span style={[styles.versionLine, { color: colors.muted }]}>
            nist نسخهٔ {Constants.expoConfig?.version} (
            {Constants.expoConfig?.android?.versionCode})
          </Span>
        </Div>

        <Div
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.divider },
          ]}
        >
          <Div style={styles.sectionHeading}>
            <IconSymbol
              type="Ionicons"
              name="heart-outline"
              size={21}
              color={colors.tint}
            />
            <Span type="defaultSemiBold" style={styles.sectionTitle}>
              داستان نیست — بر پایهٔ Para
            </Span>
          </Div>
          <Span style={[styles.body, { color: colors.text }]}>
            نیست از یک نیاز ساده شروع شد: اینکه دخل‌وخرج روزانه‌ام را بدون دردسر
            و اصطلاحات پیچیده حسابداری ببینم. درآمدت را ثبت کن، هزینه‌هایت را
            بنویس و راحت بفهم پولت کجا رفته.
          </Span>
          <Span style={[styles.body, { color: colors.muted }]}>
            نیست (nist) فورک و بازطراحی WinUI 3 از اپ متن‌باز Para ساختهٔ
            pooyabe است و با همان لایسنس AGPL-3.0-or-later منتشر می‌شود.
          </Span>
        </Div>

        <Div
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.divider },
          ]}
        >
          <Div style={styles.sectionHeading}>
            <IconSymbol
              type="Ionicons"
              name="logo-github"
              size={21}
              color={colors.tint}
            />
            <Span type="defaultSemiBold" style={styles.sectionTitle}>
              مخزن‌های گیت‌هاب
            </Span>
          </Div>
          <TouchableOpacity
            accessibilityRole="link"
            accessibilityLabel="مخزن نیست در گیت‌هاب"
            onPress={() => Linking.openURL(NIST_REPO_URL)}
            style={styles.repoRow}
          >
            <View style={styles.repoText}>
              <Span type="defaultSemiBold">مخزن نیست (nist)</Span>
              <Span style={[styles.repoUrl, { color: colors.tint }]}>
                github.com/MajorMorteza/Nist
              </Span>
            </View>
            <IconSymbol
              type="Ionicons"
              name="open-outline"
              size={18}
              color={colors.muted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="link"
            accessibilityLabel="مخزن Para در گیت‌هاب"
            onPress={() => Linking.openURL(PARA_REPO_URL)}
            style={styles.repoRow}
          >
            <View style={styles.repoText}>
              <Span type="defaultSemiBold">مخزن Para (پروژهٔ اصلی)</Span>
              <Span style={[styles.repoUrl, { color: colors.tint }]}>
                github.com/pooyabe/Para
              </Span>
            </View>
            <IconSymbol
              type="Ionicons"
              name="open-outline"
              size={18}
              color={colors.muted}
            />
          </TouchableOpacity>
          <Span style={[styles.body, { color: colors.muted }]}>
            نیست فورک Para است؛ سورس هر دو پروژه متن‌باز و در دسترس است.
          </Span>
        </Div>

        <Div
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.divider },
          ]}
        >
          <Div style={styles.sectionHeading}>
            <IconSymbol
              type="Ionicons"
              name="document-text-outline"
              size={21}
              color={colors.tint}
            />
            <Span type="defaultSemiBold" style={styles.sectionTitle}>
              لایسنس‌ها و لاگ‌ها
            </Span>
          </Div>
          <Span style={[styles.body, { color: colors.muted }]}>
            نیست و Para با لایسنس AGPL-3.0-or-later؛ تشخیص گفتار آفلاین
            tinyasr با GPL-3.0-or-later و Silero VAD با لایسنس MIT منتشر
            می‌شوند.
          </Span>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="لاگ‌ها"
            onPress={() => router.navigate("/logs")}
            style={styles.repoRow}
          >
            <View style={styles.repoText}>
              <Span type="defaultSemiBold">لاگ‌ها</Span>
              <Span style={{ color: colors.muted }}>
                لاگ محلی روی همین گوشی؛ اشتراک‌گذاری و پاک‌کردن
              </Span>
            </View>
            <IconSymbol
              type="Ionicons"
              name="chevron-back-outline"
              size={18}
              color={colors.muted}
            />
          </TouchableOpacity>
        </Div>

        <Div
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.divider },
          ]}
        >
          <Div style={styles.sectionHeading}>
            <IconSymbol
              type="Ionicons"
              name="shield-checkmark-outline"
              size={21}
              color={colors.tint}
            />
            <Span type="defaultSemiBold" style={styles.sectionTitle}>
              حریم خصوصی
            </Span>
          </Div>
          <Span style={[styles.body, { color: colors.text }]}>
            نیست رایگان و بدون تبلیغ است؛ نیازی به ساخت حساب یا ثبت‌نام نداری.
            اطلاعاتت روی دستگاه خودت ذخیره می‌شود. ثبت صوتی دو روش دارد که خودت انتخاب می‌کنی: tinyasr با کتابخانهٔ متن‌باز (لایسنس GPL-3.0-or-later) و Silero VAD کاملاً آفلاین روی همین گوشی کار می‌کند؛ روش جمنای آنلاین است و فایل صدا را با کلید خودت برای پردازش به سرور گوگل می‌فرستد.
          </Span>
        </Div>

        <Div
          style={[
            styles.contactCard,
            {
              backgroundColor: colors.infoBackground,
              borderColor: colors.divider,
            },
          ]}
        >
          <Div style={styles.sectionHeading}>
            <IconSymbol
              type="Ionicons"
              name="chatbubble-ellipses-outline"
              size={21}
              color={colors.tint}
            />
            <Span type="defaultSemiBold" style={styles.sectionTitle}>
              حرفی برای گفتن داری؟
            </Span>
          </Div>
          <Span style={[styles.body, { color: colors.text }]}>
            پیشنهادها و ایده‌هایت کمک می‌کنند نیست بهتر شود. خوشحال می‌شوم ازت
            بشنوم:
          </Span>
          <TouchableOpacity
            accessibilityRole="link"
            onPress={() => Linking.openURL(`mailto:${contactEmail}`)}
            style={styles.emailLink}
          >
            <IconSymbol
              type="Ionicons"
              name="mail-outline"
              size={19}
              color={colors.tint}
            />
            <Span type="link" style={styles.emailText}>
              {contactEmail}
            </Span>
          </TouchableOpacity>
        </Div>

        <Span type="subtitle" style={[styles.signoff, { color: colors.muted }]}>
          خوش باشی و پولدار ;)
        </Span>
      </ScrollView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  container: {
    direction: "rtl",
  },
  content: {
    paddingTop: 12,
    paddingBottom: 32,
    rowGap: 16,
  },
  hero: {
    alignItems: "center",
    paddingVertical: 12,
  },
  logoFrame: {
    width: 104,
    height: 104,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 22,
  },
  title: {
    fontSize: 30,
  },
  tagline: {
    marginTop: 8,
    fontSize: 14,
  },
  versionLine: {
    marginTop: 6,
    fontSize: 13,
  },
  repoRow: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 10,
    minHeight: 52,
    paddingVertical: 6,
  },
  repoText: {
    flex: 1,
    rowGap: 2,
  },
  repoUrl: {
    direction: "ltr",
    textAlign: "right",
    fontSize: 13,
  },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    rowGap: 12,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    columnGap: 9,
  },
  sectionTitle: {
    fontSize: 17,
  },
  body: {
    textAlign: "justify",
    lineHeight: 29,
    fontSize: 15,
  },
  contactCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    rowGap: 12,
  },
  emailLink: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    columnGap: 8,
    paddingVertical: 4,
  },
  emailText: {
    direction: "ltr",
    textAlign: "left",
  },
  signoff: {
    textAlign: "center",
    paddingTop: 4,
  },
});
