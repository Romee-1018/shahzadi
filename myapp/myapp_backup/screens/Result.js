import React from "react";
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Image, StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import BottomNav from "../components/BottomNav";

const COLORS = {
  primary: "#1565C0",
  dark: "#0D1B4B",
  background: "#F0F4FF",
  card: "#FFFFFF",
  border: "#D0DCF0",
  secondary: "#E8EEF9",
  foreground: "#0a1628",
  muted: "#6B7A99",
  highRisk: "#EF4444",
  mediumRisk: "#F59E0B",
  lowRisk: "#22C55E",
};

function getRiskColor(risk) {
  if (risk === "High") return COLORS.highRisk;
  if (risk === "Medium") return COLORS.mediumRisk;
  return COLORS.lowRisk;
}

export default function ResultScreen({ navigation, route }) {
  const scan = route.params?.scan;

  if (!scan) {
    return (
      <View style={[styles.root, styles.center]}>
        <Feather name="alert-circle" size={48} color={COLORS.border} />
        <Text style={styles.notFound}>Scan not found</Text>
        <TouchableOpacity
          style={[styles.goBackBtn, { backgroundColor: COLORS.primary }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.goBackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const riskColor = getRiskColor(scan.risk);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />

      {/* HEADER */}
      <View style={styles.header}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
            >
              <Feather name="arrow-left" size={18} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{scan.mode === "model" ? "Analysis Result" : "Sample Result"}</Text>
            <View style={{ width: 36 }} />
          </View>
          <Text style={styles.headerSub}>
            {scan.date} · {scan.time}
          </Text>
        </SafeAreaView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* MAIN RESULT CARD */}
        <View style={styles.mainCard}>
          {scan.imageUri ? (
            <Image source={{ uri: scan.imageUri }} style={styles.scanImage} />
          ) : (
            <View style={styles.scanImagePlaceholder}>
              <Feather name="camera" size={36} color={COLORS.muted} />
              <Text style={styles.noImageText}>No image available</Text>
            </View>
          )}

          <View style={styles.resultInfo}>
            <Text style={styles.diagnosisTitle}>{scan.diagnosis}</Text>

            {/* RISK BADGE */}
            <View style={styles.riskRow}>
              <View
                style={[
                  styles.riskBadge,
                  { backgroundColor: `${riskColor}22` },
                ]}
              >
                <View style={[styles.riskDot, { backgroundColor: riskColor }]} />
                <Text style={[styles.riskText, { color: riskColor }]}>
                  {scan.risk} Risk
                </Text>
              </View>
            </View>

            {/* CONFIDENCE BAR */}
            <Text style={styles.confLabel}>{scan.mode === "model" ? "Model score" : "Sample score"}</Text>
            <View style={styles.progressRow}>
              <View style={styles.progressBg}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${scan.confidence}%` },
                  ]}
                />
              </View>
              <Text style={styles.confValue}>{scan.confidence}%</Text>
            </View>

            {/* SCAN META */}
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Feather name="calendar" size={13} color={COLORS.muted} />
                <Text style={styles.metaText}>{scan.date}</Text>
              </View>
              <View style={styles.metaDot} />
              <View style={styles.metaItem}>
                <Feather name="clock" size={13} color={COLORS.muted} />
                <Text style={styles.metaText}>{scan.time}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* RISK SUMMARY CARD */}
        <View
          style={[
            styles.riskSummaryCard,
            { backgroundColor: `${riskColor}12`, borderColor: `${riskColor}33` },
          ]}
        >
          <Feather name="shield" size={20} color={riskColor} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.riskSummaryTitle, { color: riskColor }]}>
              {`${scan.mode === "model" ? "Model output" : "Sample output"} · ${scan.risk} category`}
            </Text>
            <Text style={[styles.riskSummaryText, { color: COLORS.muted }]}>
              {scan.disclaimer || "This result is not a medical diagnosis. Contact a qualified clinician about any skin concern."}
            </Text>
          </View>
        </View>

        {/* RECOMMENDATIONS */}
        <Text style={styles.sectionTitle}>Next steps</Text>
        {["Do not rely on this result alone for a health decision.", "For a new or changing spot, arrange an assessment with a qualified clinician.", "Seek urgent care if you have severe or rapidly worsening symptoms."].map((r, i) => (
          <View key={i} style={styles.recRow}>
            <View style={styles.recNum}>
              <Text style={styles.recNumText}>{i + 1}</Text>
            </View>
            <Text style={styles.recText}>{r}</Text>
          </View>
        ))}

        {/* AI DISCLAIMER */}
        <View style={styles.infoCard}>
          <Feather name="info" size={16} color={COLORS.primary} />
          <Text style={styles.infoText}>
            AI screening output is not a medical diagnosis. Consult a licensed clinician for advice. Uploaded images are processed in memory and are not saved by the API.
          </Text>
        </View>

        {/* ACTIONS */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.secondaryBtn, { borderColor: COLORS.primary }]}
            onPress={() => navigation.navigate("History")}
          >
            <Feather name="clock" size={16} color={COLORS.primary} />
            <Text style={[styles.secondaryBtnText, { color: COLORS.primary }]}>
              View History
            </Text>
          </TouchableOpacity>
          <View style={{ width: 12 }} />
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => navigation.navigate("Upload")}
          >
            <Feather name="camera" size={16} color="#fff" />
            <Text style={styles.primaryBtnText}>New Scan</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <BottomNav navigation={navigation} currentRoute="Result" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  center: { alignItems: "center", justifyContent: "center", gap: 16 },

  // HEADER
  header: { backgroundColor: COLORS.dark, paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", paddingTop: 12, marginBottom: 6,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#fff" },
  headerSub: { fontSize: 13, color: "rgba(255,255,255,0.65)" },

  // SCROLL
  scroll: { padding: 20, paddingBottom: 132 },

  // MAIN CARD
  mainCard: {
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, overflow: "hidden", marginBottom: 16,
  },
  scanImage: { width: "100%", height: 230 },
  scanImagePlaceholder: {
    width: "100%", height: 160, backgroundColor: COLORS.secondary,
    alignItems: "center", justifyContent: "center", gap: 8,
  },
  noImageText: { fontSize: 13, color: COLORS.muted },
  resultInfo: { padding: 16 },
  diagnosisTitle: {
    fontSize: 22, fontWeight: "700", color: COLORS.foreground, marginBottom: 10,
  },
  riskRow: { flexDirection: "row", marginBottom: 16 },
  riskBadge: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, gap: 7,
  },
  riskDot: { width: 8, height: 8, borderRadius: 4 },
  riskText: { fontSize: 13, fontWeight: "600" },
  confLabel: { fontSize: 12, color: COLORS.muted, marginBottom: 8 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  progressBg: {
    flex: 1, height: 9, borderRadius: 5, overflow: "hidden",
    backgroundColor: COLORS.secondary,
  },
  progressFill: { height: 9, borderRadius: 5, backgroundColor: COLORS.primary },
  confValue: { fontSize: 14, fontWeight: "700", color: COLORS.primary, minWidth: 38 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, color: COLORS.muted },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.border },

  // RISK SUMMARY
  riskSummaryCard: {
    borderRadius: 14, borderWidth: 1, padding: 14,
    flexDirection: "row", alignItems: "flex-start", marginBottom: 24,
  },
  riskSummaryTitle: { fontSize: 14, fontWeight: "700", marginBottom: 4 },
  riskSummaryText: { fontSize: 12, lineHeight: 18 },

  // RECOMMENDATIONS
  sectionTitle: {
    fontSize: 16, fontWeight: "700", color: COLORS.foreground, marginBottom: 12,
  },
  recRow: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, padding: 13, marginBottom: 10, gap: 12,
  },
  recNum: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center",
  },
  recNumText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  recText: { flex: 1, fontSize: 14, color: COLORS.foreground, lineHeight: 20 },

  // INFO CARD
  infoCard: {
    borderRadius: 12, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.secondary, padding: 14,
    flexDirection: "row", gap: 10, marginTop: 8, marginBottom: 20,
  },
  infoText: { flex: 1, fontSize: 12, color: COLORS.muted, lineHeight: 18 },

  // BUTTONS
  actionRow: { flexDirection: "row" },
  secondaryBtn: {
    flex: 1, height: 50, borderRadius: 14, borderWidth: 1.5,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: "600" },
  primaryBtn: {
    flex: 1, height: 50, borderRadius: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  primaryBtnText: { fontSize: 14, fontWeight: "700", color: "#fff" },

  // FALLBACK
  notFound: { fontSize: 16, color: COLORS.muted },
  goBackBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  goBackText: { color: "#fff", fontWeight: "600", fontSize: 14 },
});