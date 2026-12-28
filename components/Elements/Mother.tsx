import { useThemeColor } from "@/hooks/useThemeColor";
import { ReactNode } from "react";
import { Dimensions, StyleSheet, type ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

export type MotherProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  children: ReactNode;
  _Hpadding?: number;
};

export function Mother({
  style,
  lightColor,
  darkColor,
  children,
  _Hpadding = 35,
  ...otherProps
}: MotherProps) {
  const backgroundColor = useThemeColor(
    { light: lightColor, dark: darkColor },
    "background",
  );
  const colors = Colors[useColorScheme()];

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        { backgroundColor, paddingHorizontal: _Hpadding, paddingTop: 12, paddingBottom: 96 },
        styles.container,
        style,
      ]}
      {...otherProps}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[colors.micaTop, colors.micaBottom]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </SafeAreaView>
  );
}

const windowWith = Dimensions.get("screen").width;

const styles = StyleSheet.create({
  container: {
    display: "flex",
    flex: 1,
    width: windowWith,
  },
});
