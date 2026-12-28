import { Mother, Span } from "@/components/Elements";
import { AcrylicCard, PressableScale, Reveal } from "@/components/WinUI";
import { useColors } from "@/hooks/useColorScheme";
import { setUserName, useUserName } from "@/hooks/useUserName";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * First-run name entry (concept approved by Morteza, 7 Dey 1405):
 * empty-wallet logo, «سلام! اسمت چیه؟», name input, «شروع کنیم».
 * Shown whenever no name is saved yet, including after updating.
 * The name is stored locally and greets the user on Home.
 */
export default function WelcomePage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { name, loaded } = useUserName();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const trimmed = value.trim();
  const canStart = trimmed.length > 0 && !saving;

  // A name already exists (e.g. deep link): go straight home.
  useEffect(() => {
    if (loaded && name) router.replace("/(tabs)/home");
  }, [loaded, name]);

  const start = async () => {
    if (!canStart) return;
    setSaving(true);
    await setUserName(trimmed);
    router.replace("/(tabs)/home");
  };

  return (
    <Mother _Hpadding={22}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: Math.max(28, insets.top + 16),
              paddingBottom: Math.max(28, insets.bottom + 16),
            },
          ]}
        >
          <Reveal index={0}>
            <View
              style={[
                styles.logoFrame,
                {
                  backgroundColor: colors.infoBackground,
                  borderRadius: Math.min(colors.radiusSheet, 32),
                },
              ]}
            >
              <Image
                source={require("@/assets/images/logo.png")}
                style={styles.logo}
                accessibilityLabel="لوگوی نیست"
              />
            </View>
          </Reveal>

          <Reveal index={1}>
            <Span type="title" style={styles.title}>
              سلام! اسمت چیه؟
            </Span>
            <Span style={[styles.subtitle, { color: colors.muted }]}>
              اسمت رو بنویس تا نیست با همون اسم بهت سلام کنه. فقط روی گوشی
              خودت ذخیره می‌شه.
            </Span>
          </Reveal>

          <Reveal index={2}>
            <AcrylicCard style={styles.card}>
              <Span type="defaultSemiBold" style={styles.label}>
                نام تو
              </Span>
              <TextInput
                value={value}
                onChangeText={setValue}
                placeholder="مثلاً مرتضی"
                placeholderTextColor={colors.placeHolderColor}
                accessibilityLabel="نام تو"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={start}
                maxLength={40}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.cardAlt,
                    borderColor: colors.divider,
                    borderRadius: Math.min(colors.radiusControl, 18),
                  },
                ]}
              />
              {trimmed.length === 0 ? (
                <Span style={[styles.hint, { color: colors.muted }]}>
                  برای شروع، اول اسمت رو بنویس.
                </Span>
              ) : null}
            </AcrylicCard>
          </Reveal>

          <Reveal index={3}>
            <PressableScale
              onPress={canStart ? start : undefined}
              accessibilityLabel="شروع کنیم"
              style={[
                styles.button,
                {
                  backgroundColor: colors.tabIconActiveBackground,
                  borderRadius: Math.min(colors.radiusControl, 18),
                  opacity: canStart ? 1 : 0.45,
                },
              ]}
            >
              <Span type="defaultBold" style={styles.buttonText}>
                شروع کنیم
              </Span>
            </PressableScale>
          </Reveal>
        </ScrollView>
      </KeyboardAvoidingView>
    </Mother>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    direction: "rtl",
    flexGrow: 1,
    justifyContent: "center",
    gap: 18,
  },
  logoFrame: {
    width: 132,
    height: 132,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logo: { width: 116, height: 116, borderRadius: 28 },
  title: { fontSize: 30, lineHeight: 44, textAlign: "center" },
  subtitle: { fontSize: 16, lineHeight: 26, textAlign: "center", marginTop: 6 },
  card: { gap: 10 },
  label: { fontSize: 16, textAlign: "right" },
  input: {
    minHeight: 58,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 19,
    fontFamily: "VazirRegular",
    textAlign: "right",
    writingDirection: "rtl",
  },
  hint: { fontSize: 14, lineHeight: 22, textAlign: "right" },
  button: {
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  buttonText: { color: "#ffffff", fontSize: 19, lineHeight: 28, textAlign: "center" },
});
