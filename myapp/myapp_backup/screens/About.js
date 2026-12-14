import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";
import { fetchHealth } from "../services/api";

const SAMPLE_LABELS = [
  { name: "Melanoma", icon: "alert-circle", color: "#ef4444" },
  { name: "Eczema", icon: "droplet", color: "#10b981" },
  { name: "Psoriasis", icon: "layers", color: "#8b5cf6" },
  { name: "Acne", icon: "circle", color: "#f59e0b" },
  { name: "Rosacea", icon: "sun", color: "#ec4899" },
  { name: "Vitiligo", icon: "moon", color: "#3b82f6" },
];

export default function AboutScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [modelAvailable, setModelAvailable] = useState(null);

  useEffect(() => {
    fetchHealth()
      .then((health) => setModelAvailable(Boolean(health.model_available)))
      .catch(() => setModelAvailable(false));
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={["#0a1f4d", "#1a3a8c", "#2f7bff"]} style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.topRow}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
            <Feather name="arrow-left" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>About AI Model</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.brainWrap}>
          <View style={styles.brainBadge}>
            <MaterialCommunityIcons name="brain" size={36} color="#fff" />
          </View>
          <Text style={styles.brainTitle}>Skin Analysis API</Text>
          <Text style={styles.brainSub}>Model integration status</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 132 }}>
        <Text style={styles.sectionTitle}>API status</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <View style={[styles.statIcon, { backgroundColor: "#eaf1ff" }]}>
              <Feather name="layers" size={16} color="#2f7bff" />
            </View>
            <Text style={styles.statVal}>{modelAvailable === null ? "Checking" : modelAvailable ? "Ready" : "Unavailable"}</Text>
            <Text style={styles.statLbl}>Analysis model</Text>
          </View>
          <View style={styles.statBox}>
            <View style={[styles.statIcon, { backgroundColor: "#e8f7f0" }]}>
              <Feather name="shield" size={16} color="#16804a" />
            </View>
            <Text style={styles.statVal}>Not stored</Text>
            <Text style={styles.statLbl}>Images processed in memory</Text>
          </View>
          <View style={styles.statBox}>
            <View style={[styles.statIcon, { backgroundColor: "#edf0ff" }]}>
              <Feather name="database" size={16} color="#5963bd" />
            </View>
            <Text style={styles.statVal}>Saved</Text>
            <Text style={styles.statLbl}>History linked to account</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>About the Model</Text>
        <View style={styles.card}>
          <Text style={styles.desc}>
            {modelAvailable
              ? "The API reports an analysis model is available. Its output is for screening support only, not a medical diagnosis. Images are processed in memory; scan result records are stored in the backend database."
              : "No analysis model is currently available through the API. Add backend/app/services/model.py with predict_image(image_bytes, content_type) to enable scan uploads. Images are processed in memory; scan result records are stored in the backend database."}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Illustrative conditions, not model outputs</Text>
        <View style={styles.diseaseGrid}>
          {SAMPLE_LABELS.map((d) => (
            <View key={d.name} style={styles.diseaseCard}>
              <View style={[styles.diseaseIcon, { backgroundColor: d.color + "20" }]}>
                <Feather name={d.icon} size={20} color={d.color} />
              </View>
              <Text style={styles.diseaseName}>{d.name}</Text>
            </View>
          ))}
        </View>

        <View style={styles.disclaimer}>
          <Feather name="info" size={16} color="#f59e0b" />
          <Text style={styles.disclaimerText}>
            AI screening output is not medical advice and must not be used to diagnose, monitor, or treat a skin condition. Consult a qualified clinician for concerns.
          </Text>
        </View>
      </ScrollView>
      <BottomNav navigation={navigation} currentRoute="About" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fb" },
  header: { paddingHorizontal: 20, paddingBottom: 32, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  brainWrap: { alignItems: "center", marginTop: 16 },
  brainBadge: { width: 72, height: 72, borderRadius: 36, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  brainTitle: { color: "#fff", fontSize: 22, fontWeight: "700" },
  brainSub: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 2 },

  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#0a1f4d", marginTop: 20, marginBottom: 10 },
  statsRow: { flexDirection: "row", gap: 8 },
  statBox: { flex: 1, minWidth: 0, backgroundColor: "#fff", borderRadius: 12, paddingVertical: 12, paddingHorizontal: 7, alignItems: "center", borderWidth: 1, borderColor: "#e5eaf3" },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statVal: { fontSize: 13, fontWeight: "700", color: "#0a1f4d", textAlign: "center" },
  statLbl: { fontSize: 10, lineHeight: 14, color: "#6b7a99", marginTop: 4, textAlign: "center" },
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 16 },
  desc: { fontSize: 14, lineHeight: 21, color: "#475067" },
  diseaseGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  diseaseCard: {
    width: "31%", backgroundColor: "#fff", borderRadius: 14, padding: 14, alignItems: "center",
  },
  diseaseIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  diseaseName: { fontSize: 12, fontWeight: "600", color: "#0a1f4d", textAlign: "center" },
  disclaimer: {
    flexDirection: "row", gap: 10, backgroundColor: "#fff8e7",
    padding: 14, borderRadius: 12, marginTop: 24,
  },
  disclaimerText: { flex: 1, fontSize: 12, color: "#7a5a17", lineHeight: 18 },
});