import { useColors } from "@/hooks/useColorScheme";
import { useUserName } from "@/hooks/useUserName";
import { Redirect } from "expo-router";
import { Image, StyleSheet, View } from "react-native";

/**
 * Entry gate: until a name is saved, the first screen is the welcome
 * name entry; afterwards the app opens on Home. This also covers users
 * updating from a version that had no name entry.
 */
export default function Index() {
  const colors = useColors();
  const { name, loaded } = useUserName();

  if (!loaded) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Image
          source={require("@/assets/images/logo.png")}
          style={styles.logo}
          accessibilityLabel="لوگوی نیست"
        />
      </View>
    );
  }

  return <Redirect href={name ? "/(tabs)/home" : "/welcome"} />;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  logo: { width: 116, height: 116, borderRadius: 28 },
});
