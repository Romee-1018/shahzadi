import React, { useState } from "react";

import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, Platform, StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { useScanHistory } from "../contexts/ScanContext";
import { useAppPreferences } from "../contexts/AppPreferencesContext";
import { useAuth } from "../contexts/AuthContext";
import BottomNav from "../components/BottomNav";
import { createScan } from "../services/api";

const COLORS = {
  primary: "#1565C0", dark: "#0D1B4B", background: "#F0F4FF",
  card: "#FFFFFF", border: "#D0DCF0", secondary: "#E8EEF9",
  foreground: "#0a1628", muted: "#6B7A99",
  highRisk: "#EF4444", mediumRisk: "#F59E0B", lowRisk: "#22C55E",
};

export default function UploadScreen({ navigation }) {
  const { addScan } = useScanHistory();
  const { hapticsEnabled, scanTipsEnabled } = useAppPreferences();
  const { token } = useAuth();
  const [imageUri, setImageUri] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") { Alert.alert("Permission Required", "Camera roll access is needed."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, allowsEditing: true, aspect: [1, 1] });
    if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") { Alert.alert("Permission Required", "Camera access is needed."); return; }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.85, allowsEditing: true, aspect: [1, 1] });
    if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
  }

  async function analyzeImage() {
    if (!imageUri) return;
    if (hapticsEnabled) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setAnalyzing(true);
    try {
      const result = await createScan(imageUri, token);
      const createdAt = new Date(result.created_at);
      const scan = {
        ...result,
        id: String(result.id),
        date: createdAt.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }),
        time: createdAt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        imageUri,
      };
      addScan(scan);
      if (hapticsEnabled) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      navigation.navigate("Result", { scan });
    } catch (error) {
      if (Platform.OS === "web") {
        window.alert(`Analysis unavailable: ${error.message}`);
      } else {
        Alert.alert("Analysis unavailable", error.message);
      }
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <View style={styles.header}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Feather name="arrow-left" size={18} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Scan Skin</Text>
            <View style={{ width: 36 }} />
          </View>
          <Text style={styles.headerSub}>Upload a skin photo for analysis</Text>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          style={[styles.uploadZone, { backgroundColor: imageUri ? "transparent" : COLORS.card, borderColor: imageUri ? "transparent" : COLORS.border }]}
          onPress={pickImage} activeOpacity={0.85}
        >
          {imageUri ? <Image source={{ uri: imageUri }} style={styles.previewImage} /> : (
            <View style={styles.uploadContent}>
              <View style={[styles.uploadIconBg, { backgroundColor: COLORS.secondary }]}>
                <Feather name="upload-cloud" size={40} color={COLORS.primary} />
              </View>
              <Text style={styles.uploadTitle}>Choose a skin photo</Text>
              <Text style={styles.uploadSub}>Tap to select from gallery</Text>
              <View style={[styles.uploadHint, { backgroundColor: COLORS.secondary }]}>
                <Text style={styles.uploadHintText}>JPG, PNG up to 10MB</Text>
              </View>
            </View>
          )}
        </TouchableOpacity>

        {imageUri && (
          <TouchableOpacity style={styles.retakeBtn} onPress={() => setImageUri(null)}>
            <Feather name="x" size={16} color={COLORS.muted} />
            <Text style={styles.retakeText}>Remove image</Text>
          </TouchableOpacity>
        )}

        <View style={styles.optionRow}>
          <TouchableOpacity style={styles.optionBtn} onPress={pickImage}>
            <Feather name="image" size={22} color={COLORS.primary} />
            <Text style={styles.optionLabel}>Gallery</Text>
          </TouchableOpacity>
          <View style={{ width: 14 }} />
          <TouchableOpacity style={styles.optionBtn} onPress={takePhoto}>
            <Feather name="camera" size={22} color={COLORS.primary} />
            <Text style={styles.optionLabel}>Camera</Text>
          </TouchableOpacity>
        </View>

        {scanTipsEnabled && <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>Photo guidance</Text>
          {["Ensure good lighting on the skin area", "Keep the camera steady and close", "Capture only the affected skin area", "Avoid shadows or reflections"].map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <View style={[styles.tipDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>}

        <TouchableOpacity
          style={[styles.analyzeBtn, { backgroundColor: imageUri ? COLORS.primary : COLORS.secondary, opacity: analyzing ? 0.8 : 1 }]}
          onPress={analyzeImage} disabled={!imageUri || analyzing} activeOpacity={0.88}
        >
          {analyzing ? (
            <View style={styles.analyzingRow}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={[styles.analyzeBtnText, { color: "#fff", marginLeft: 10 }]}>Analyzing...</Text>
            </View>
          ) : (
            <Text style={[styles.analyzeBtnText, { color: imageUri ? "#fff" : COLORS.muted }]}>Analyze image</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
      <BottomNav navigation={navigation} currentRoute="Upload" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.dark, paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6, paddingTop: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#fff" },
  headerSub: { fontSize: 13, color: "rgba(255,255,255,0.65)" },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 132 },
  uploadZone: { borderRadius: 20, borderWidth: 1.5, borderStyle: "dashed", minHeight: 200, alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 12 },
  uploadContent: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 24 },
  uploadIconBg: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  uploadTitle: { fontSize: 18, fontWeight: "700", color: COLORS.foreground, marginBottom: 6 },
  uploadSub: { fontSize: 13, color: COLORS.muted, marginBottom: 12 },
  uploadHint: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  uploadHintText: { fontSize: 11, color: COLORS.muted },
  previewImage: { width: "100%", height: 300 },
  retakeBtn: { flexDirection: "row", alignItems: "center", alignSelf: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  retakeText: { fontSize: 13, color: COLORS.muted },
  optionRow: { flexDirection: "row", marginBottom: 20 },
  optionBtn: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, alignItems: "center", paddingVertical: 18, gap: 8 },
  optionLabel: { fontSize: 13, fontWeight: "600", color: COLORS.foreground },
  tipsCard: { borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, marginBottom: 24 },
  tipsTitle: { fontSize: 14, fontWeight: "700", color: COLORS.foreground, marginBottom: 12 },
  tipRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  tipDot: { width: 6, height: 6, borderRadius: 3, marginRight: 10 },
  tipText: { fontSize: 13, color: COLORS.muted },
  analyzeBtn: { height: 54, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  analyzeBtnText: { fontSize: 16, fontWeight: "700" },
  analyzingRow: { flexDirection: "row", alignItems: "center" },
});
