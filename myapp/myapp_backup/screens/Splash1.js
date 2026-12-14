import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Image, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";



export default function Screen1({ navigation }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Image
        source={require("../assets/onboard1.png")}
        style={[styles.image, { width, height: height * 0.65 }]}
        resizeMode="cover"
      />
      <LinearGradient
        colors={["rgba(10,31,77,0)","rgba(10,31,77,0.55)","rgba(10,31,77,0.95)","#0a1f4d"]}
        locations={[0, 0.35, 0.65, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => navigation.replace("Login")} hitSlop={12}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.iconBadge}>
          <Feather name="cpu" size={26} color="#fff" />
        </View>
        <Text style={styles.titleTop}>AI-Powered</Text>
        <Text style={styles.titleBottom}>Skin Analysis</Text>
        <Text style={styles.description}>
          Advanced deep learning technology to detect skin conditions with high
          accuracy and reliability.
        </Text>
      </View>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.dotsRow}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={[styles.dot, styles.dotInactive]} />
          <View style={[styles.dot, styles.dotInactive]} />
        </View>
        <Pressable onPress={() => navigation.navigate("Splash2")}>
          <LinearGradient
            colors={["#3f8bff", "#1f5fdc"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>Next</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a1f4d" },
  image: { position: "absolute", top: 0, left: 0 },
  topBar: { position: "absolute", top: 0, right: 24, flexDirection: "row", justifyContent: "flex-end" },
  skipText: { fontSize: 16, fontWeight: "500", color: "#fff" },
  content: { position: "absolute", paddingHorizontal: 28, bottom: 200, left: 0, right: 0 },
  iconBadge: {
    width: 56, height: 56, borderRadius: 14, backgroundColor: "#2f7bff",
    alignItems: "center", justifyContent: "center", marginBottom: 22,
  },
  iconText: { fontSize: 22, fontWeight: "700", color: "#fff" },
  titleTop: { fontSize: 32, fontWeight: "700", color: "#fff", lineHeight: 38 },
  titleBottom: { fontSize: 32, fontWeight: "700", color: "#6aa6ff", lineHeight: 38, marginBottom: 18 },
  description: { fontSize: 15, lineHeight: 22, color: "rgba(255,255,255,0.78)" },
  bottomBar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 28 },
  dotsRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: 24 },
  dot: { height: 8, borderRadius: 4, marginHorizontal: 4 },
  dotActive: { width: 22, backgroundColor: "#fff" },
  dotInactive: { width: 8, backgroundColor: "rgba(255,255,255,0.35)" },
  ctaGradient: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingVertical: 18, borderRadius: 32,
  },
  ctaText: { fontSize: 17, fontWeight: "600", color: "#fff", letterSpacing: 0.5 },
});
