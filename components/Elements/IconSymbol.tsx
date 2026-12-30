import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps } from "react";
import { OpaqueColorValue, StyleProp, TextStyle, View } from "react-native";

import { useTheme } from "@/hooks/useTheme";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];
type MaterialIconsName = ComponentProps<typeof MaterialIcons>["name"];

type IconSymbolProps =
  | {
      type: "Ionicons";
      name: IoniconsName;
      size?: number;
      color: string | OpaqueColorValue;
      style?: StyleProp<TextStyle>;
    }
  | {
      type?: "MaterialIcons"; // default type
      name: MaterialIconsName;
      size?: number;
      color: string | OpaqueColorValue;
      style?: StyleProp<TextStyle>;
    };

/**
 * Icons rebuilt per UI style (0.0.4):
 * - WinUI 3: Fluent-like uniform line icons (Ionicons outline forms).
 * - Pixel UI / Material You: rounded filled Material Symbols (MaterialIcons).
 * - Liquid Glass: filled forms inside a translucent glass chip with a
 *   bright edge highlight kept inside the icon bounds.
 * Call sites keep their original names; this component translates them.
 */
const ION_TO_MATERIAL: Record<string, string> = {
  home: "home",
  cart: "shopping-cart",
  cash: "payments",
  wallet: "account-balance-wallet",
  "stats-chart": "bar-chart",
  settings: "settings",
  add: "add",
  "add-circle": "add-circle",
  close: "close",
  "close-circle": "cancel",
  trash: "delete",
  notifications: "notifications",
  "notifications-off": "notifications-off",
  "notifications-circle": "notifications",
  search: "search",
  create: "edit",
  "checkmark-circle": "check-circle",
  "check-circle": "check-circle",
  "help-circle": "help",
  "information-circle": "info",
  "shield-checkmark": "verified-user",
  "color-palette": "palette",
  pricetags: "sell",
  book: "menu-book",
  "document-text": "description",
  download: "download",
  "cloud-upload": "cloud-upload",
  "cloud-offline": "cloud-off",
  "file-tray": "inbox",
  "file-tray-full": "inventory",
  "phone-portrait": "smartphone",
  layers: "layers",
  person: "person",
  sparkles: "auto-awesome",
  "swap-vertical": "swap-vert",
  "swap-horizontal": "swap-horiz",
  list: "list",
  mail: "mail",
  heart: "favorite",
  "chatbubble-ellipses": "chat",
  "play-circle": "play-circle",
  "hand-right": "waving-hand",
  "trending-up": "trending-up",
  "trending-down": "trending-down",
  "arrow-down-circle": "arrow-circle-down",
  "arrow-up-circle": "arrow-circle-up",
  "arrow-back": "arrow-back",
  "chevron-back": "chevron-left",
  "chevron-down": "expand-more",
  "chevron-up": "expand-less",
  "finger-print": "fingerprint",
  backspace: "backspace",
  "lock-closed": "lock",
};

const MATERIAL_TO_ION: Record<string, string> = {
  "account-balance-wallet": "wallet",
  "list-alt": "list",
  "zoom-in": "search",
  "zoom-out": "search",
  "zoom-out-map": "expand",
};

const stripOutline = (name: string) => name.replace(/-outline$/, "");

export function IconSymbol(props: IconSymbolProps) {
  const { size = 24, color, style } = props;
  const { uiStyle } = useTheme();
  const rawName = String(props.name);
  const isIon = props.type === "Ionicons";
  const ionName = isIon ? rawName : (MATERIAL_TO_ION[rawName] ?? rawName);

  if (uiStyle === "pixel") {
    const materialName = isIon
      ? (ION_TO_MATERIAL[stripOutline(rawName)] ?? stripOutline(rawName))
      : rawName;
    return (
      <MaterialIcons
        name={materialName as MaterialIconsName}
        size={size}
        color={color}
        style={style}
      />
    );
  }

  if (uiStyle === "glass") {
    const filled = stripOutline(ionName);
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(255,255,255,0.14)",
          borderWidth: 0.75,
          borderColor: "rgba(255,255,255,0.38)",
          overflow: "hidden",
        }}
      >
        <Ionicons
          name={filled as IoniconsName}
          size={Math.round(size * 0.78)}
          color={color}
          style={style}
        />
      </View>
    );
  }

  // WinUI 3: uniform Fluent-like line icons.
  const lineName = ionName.endsWith("-outline") ? ionName : `${ionName}-outline`;
  const glyphMap = (Ionicons as any).glyphMap ?? {};
  const name = glyphMap[lineName] ? lineName : ionName;
  return (
    <Ionicons name={name as IoniconsName} size={size} color={color} style={style} />
  );
}
