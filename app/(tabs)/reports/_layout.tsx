import { Stack } from "expo-router";
import "react-native-reanimated";

import { useColors } from "@/hooks/useColorScheme";

export default function RootLayout() {
  const colors = useColors();

  return (
    <Stack
      initialRouteName="report"
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen name="report" />
      <Stack.Screen name="transactionsList" />
    </Stack>
  );
}
