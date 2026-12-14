import React from "react";
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const items = [
  { key: "Dashboard", label: "Home", icon: "home-variant" },
  { key: "Upload", label: "Scan", icon: "camera-outline" },
  { key: "History", label: "History", icon: "history" },
  { key: "About", label: "About", icon: "information-outline" },
  { key: "Profile", label: "Profile", icon: "account-outline" },
];

export default function BottomNav({ navigation, currentRoute }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const compact = width < 360;

  return (
    <View
      style={[
        styles.wrapper,
        {
          left: compact ? 8 : 14,
          right: compact ? 8 : 14,
          bottom: Math.max(insets.bottom, 8) + 1,
        },
      ]}
      accessibilityRole="tablist"
    >
      {items.map((item) => {
        const active = currentRoute === item.key || (currentRoute === "Result" && item.key === "History");
        const isScan = item.key === "Upload";

        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.item, active && styles.itemActive]}
            activeOpacity={0.85}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                navigation.navigate(item.key);
              }
            }}
          >
            <View style={[styles.iconBox, compact && styles.iconBoxCompact, isScan && styles.scanIconBox, active && !isScan && styles.iconBoxActive]}>
              <MaterialCommunityIcons
                name={item.icon}
                size={compact ? 20 : 22}
                color={active ? "#FFFFFF" : "#AFC8EE"}
              />
            </View>
            <Text numberOfLines={1} style={[styles.label, compact && styles.labelCompact, (active || isScan) && styles.labelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    bottom: 8,
    backgroundColor: "rgba(10, 31, 68, 0.92)",
    borderRadius: 18,
    paddingHorizontal: 5,
    paddingVertical: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 0,
    minHeight: 56,
    paddingHorizontal: 1,
    paddingVertical: 3,
    borderRadius: 12,
  },
  itemActive: {
    backgroundColor: "rgba(48, 111, 211, 0.16)",
  },
  iconBox: {
    width: 38,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.09)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  iconBoxActive: {
    backgroundColor: "#1E63D9",
    borderColor: "rgba(255,255,255,0.24)",
  },
  scanIconBox: {
    backgroundColor: "#2F7BFF",
    borderColor: "rgba(255,255,255,0.28)",
    shadowColor: "#2F7BFF",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.38,
    shadowRadius: 5,
    elevation: 5,
  },
  iconBoxCompact: {
    width: 34,
    height: 32,
    borderRadius: 9,
  },
  label: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: "600",
    color: "#B7C8E2",
  },
  labelCompact: {
    fontSize: 9,
  },
  labelActive: {
    color: "#FFFFFF",
  },
});
