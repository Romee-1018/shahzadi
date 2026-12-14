import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useScanHistory } from "../contexts/ScanContext";
import BottomNav from "../components/BottomNav";
import { fetchHealth } from "../services/api";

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

export default function DashboardScreen({ navigation }) {
  const { scans } = useScanHistory();
  const lastScan = scans[0] || null;
  const [modelAvailable, setModelAvailable] = useState(null);

  useEffect(() => {
    fetchHealth()
      .then((health) => setModelAvailable(Boolean(health.model_available)))
      .catch(() => setModelAvailable(false));
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.dark} />
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        stickyHeaderIndices={[0]}
      >
        {/* ── HEADER ── */}
        <View style={styles.header}>
          <SafeAreaView edges={["top"]} style={styles.headerInner}>
            <View style={styles.headerTopRow}>
              <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate("Profile")} accessibilityRole="button" accessibilityLabel="Open profile and settings">
                <Feather name="menu" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.avatarBtn}
                onPress={() => navigation.navigate("Profile")}
              >
                <Feather name="user" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            <View style={styles.headerTitleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.welcomeText}>Welcome back</Text>
                <Text style={styles.dashTitle}>Skin Check Dashboard</Text>
                <Text style={styles.tagline}>Your scan activity and app tools</Text>
              </View>
              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeText}>AI</Text>
              </View>
            </View>
          </SafeAreaView>
        </View>

        {/* ── QUICK ACTIONS ── */}
        <View style={styles.quickActions}>
          <View style={styles.actionRow}>
            {/* Scan Skin – highlighted */}
            <TouchableOpacity
              style={[styles.actionCard, styles.actionCardHighlight]}
              onPress={() => navigation.navigate("Upload")}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconBgWhite}>
                <Feather name="camera" size={26} color="#fff" />
              </View>
              <Text style={[styles.actionTitle, { color: "#fff" }]}>Scan Skin</Text>
                <Text style={[styles.actionDesc, { color: "rgba(255,255,255,0.75)" }]}>
                Send an image to the analysis API
              </Text>
            </TouchableOpacity>

            <View style={{ width: 10 }} />

            {/* History */}
            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}
              onPress={() => navigation.navigate("History")}
              activeOpacity={0.85}
            >
              <View style={[styles.actionIconBg, { backgroundColor: COLORS.secondary }]}>
                <Feather name="clock" size={26} color={COLORS.primary} />
              </View>
              <Text style={[styles.actionTitle, { color: COLORS.foreground }]}>History</Text>
              <Text style={[styles.actionDesc, { color: COLORS.muted }]}>View Previous Results</Text>
            </TouchableOpacity>

            <View style={{ width: 10 }} />

            {/* AI Info */}
            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}
              onPress={() => navigation.navigate("About")}
              activeOpacity={0.85}
            >
              <View style={[styles.actionIconBg, { backgroundColor: COLORS.secondary }]}>
                <Feather name="cpu" size={26} color={COLORS.primary} />
              </View>
              <Text style={[styles.actionTitle, { color: COLORS.foreground }]}>AI Info</Text>
              <Text style={[styles.actionDesc, { color: COLORS.muted }]}>About Model & Diseases</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── OVERVIEW STATS ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Overview</Text>
            <TouchableOpacity onPress={() => navigation.navigate("History")}>
              <Text style={[styles.seeAll, { color: COLORS.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.statsGrid}>
            <StatCard icon="clipboard" iconColor="#1565C0" iconBg="#E3ECFB" label="Total scans" value={String(scans.length)} sub="Saved records" />
            <StatCard icon="cpu" iconColor="#22C55E" iconBg="#DCFCE7" label="Analysis model" value={modelAvailable === null ? "Checking" : modelAvailable ? "Ready" : "Unavailable"} sub={modelAvailable ? "API connected" : modelAvailable === null ? "Checking API" : "Model required"} />
            <StatCard icon="shield" iconColor="#8B5CF6" iconBg="#EDE9FE" label="Latest result" value={lastScan ? (lastScan.mode === "model" ? "AI result" : "Sample") : "None yet"} sub="Not a diagnosis" />
            <StatCard
              icon="calendar" iconColor="#F59E0B" iconBg="#FEF3C7"
              label="Last Scan"
              value={lastScan ? lastScan.date.split(",")[0] : "--"}
              sub={lastScan ? lastScan.time : "No scans yet"}
            />
          </View>
        </View>

        {/* ── LAST SCAN RESULT ── */}
        {lastScan && (
          <View style={[styles.lastScanCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}>
            <View style={styles.lastScanHeader}>
              <Text style={[styles.lastScanTitle, { color: COLORS.foreground }]}>Last Scan Result</Text>
              <TouchableOpacity onPress={() => navigation.navigate("Result", { scan: lastScan })}>
                <Text style={[styles.viewDetails, { color: COLORS.primary }]}>View Details</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.lastScanBody}>
              <View style={styles.lastScanImageBox}>
                {lastScan.imageUri ? (
                  <Image source={{ uri: lastScan.imageUri }} style={styles.lastScanImagePlaceholder} />
                ) : (
                  <View style={[styles.lastScanImagePlaceholder, { backgroundColor: COLORS.secondary }]}>
                    <Feather name="camera" size={24} color={COLORS.muted} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lastDiagnosis, { color: COLORS.foreground }]}>{lastScan.diagnosis}</Text>
                <Text style={[styles.confLabel, { color: COLORS.muted }]}>{lastScan.mode === "model" ? "Model score" : "Sample score"}</Text>
                <View style={styles.progressRow}>
                  <View style={[styles.progressBg, { backgroundColor: COLORS.secondary }]}>
                    <View style={[styles.progressFill, { backgroundColor: COLORS.primary, width: `${lastScan.confidence}%` }]} />
                  </View>
                  <Text style={[styles.confVal, { color: COLORS.primary }]}>{lastScan.confidence}%</Text>
                </View>
                <View style={[styles.riskBadge, { backgroundColor: `${getRiskColor(lastScan.risk)}22` }]}>
                  <Text style={[styles.riskText, { color: getRiskColor(lastScan.risk) }]}>{lastScan.risk} Risk</Text>
                </View>
              </View>
              <Feather name="activity" size={40} color={`${COLORS.primary}44`} style={{ marginLeft: 8 }} />
            </View>
          </View>
        )}

        {/* ── RECENT SCANS LIST ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Scans</Text>
            <TouchableOpacity onPress={() => navigation.navigate("History")}>
              <Text style={[styles.seeAll, { color: COLORS.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          {scans.length === 0 ? (
            <View style={styles.emptyScans}>
              <Feather name="activity" size={18} color={COLORS.muted} />
              <Text style={styles.emptyScansText}>Completed scans will appear here.</Text>
            </View>
          ) : scans.slice(0, 3).map((scan) => (
            <TouchableOpacity
              key={scan.id}
              style={[styles.scanRow, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}
              onPress={() => navigation.navigate("Result", { scan })}
              activeOpacity={0.82}
            >
              <View style={[styles.scanRowIcon, { backgroundColor: COLORS.secondary }]}>
                <Feather name="activity" size={20} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scanRowDiagnosis, { color: COLORS.foreground }]}>{scan.diagnosis}</Text>
                <Text style={[styles.scanRowDate, { color: COLORS.muted }]}>{scan.date} · {scan.time}</Text>
              </View>
              <View style={[styles.riskBadge, { backgroundColor: `${getRiskColor(scan.risk)}22` }]}>
                <Text style={[styles.riskText, { color: getRiskColor(scan.risk) }]}>{scan.risk}</Text>
              </View>
              <Feather name="chevron-right" size={16} color={COLORS.muted} style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── DISCLAIMER ── */}
        <View style={[styles.disclaimer, { backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }]}>
          <Feather name="alert-circle" size={14} color={COLORS.primary} />
          <Text style={styles.disclaimerText}>
            AI screening output is not a medical diagnosis. Consult a qualified clinician about health concerns.
          </Text>
        </View>
      </ScrollView>
      <BottomNav navigation={navigation} currentRoute="Dashboard" />
    </View>
  );
}

function StatCard({ icon, iconColor, iconBg, label, value, sub }) {
  return (
    <View style={[styles.statCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}>
      <View style={[styles.statIconBox, { backgroundColor: iconBg }]}>
        <Feather name={icon} size={17} color={iconColor} />
      </View>
      <Text style={[styles.statLabel, { color: COLORS.muted }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.statValue, { color: COLORS.foreground }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>{value}</Text>
      {sub ? <Text style={[styles.statSub, { color: COLORS.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 132 },

  // HEADER
  header: { backgroundColor: COLORS.dark },
  headerInner: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  menuBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  avatarBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  headerTitleRow: { flexDirection: "row", alignItems: "flex-start" },
  welcomeText: { fontSize: 24, fontWeight: "700", color: "#fff", marginBottom: 4 },
  dashTitle: { fontSize: 14, color: "rgba(255,255,255,0.85)", fontWeight: "600", marginBottom: 2 },
  tagline: { fontSize: 12, color: "rgba(255,255,255,0.55)" },
  aiBadge: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.4)", alignItems: "center", justifyContent: "center", marginLeft: 12 },
  aiBadgeText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  // QUICK ACTIONS
  quickActions: { backgroundColor: COLORS.dark, paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  actionRow: { flexDirection: "row" },
  actionCard: { flex: 1, borderRadius: 16, padding: 14, borderWidth: 1, alignItems: "flex-start", minHeight: 156 },
  actionCardHighlight: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  actionIconBgWhite: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginBottom: 10 },
  actionIconBg: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  actionTitle: { fontSize: 14, fontWeight: "700", marginBottom: 4 },
  actionDesc: { fontSize: 11, lineHeight: 15, marginBottom: 12, flex: 1 },
  // SECTION
  section: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: COLORS.foreground },
  seeAll: { fontSize: 13, fontWeight: "500" },

  // STAT CARDS
  statsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  statCard: { width: "48%", minHeight: 132, borderRadius: 14, padding: 13, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  statIconBox: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statLabel: { fontSize: 12, fontWeight: "500", textAlign: "center", marginBottom: 3 },
  statValue: { fontSize: 18, fontWeight: "700", textAlign: "center" },
  statSub: { fontSize: 10, textAlign: "center", marginTop: 2 },

  // LAST SCAN CARD
  lastScanCard: { marginHorizontal: 20, marginTop: 20, marginBottom: 4, borderRadius: 16, padding: 16, borderWidth: 1 },
  lastScanHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  lastScanTitle: { fontSize: 15, fontWeight: "700" },
  viewDetails: { fontSize: 13, fontWeight: "500" },
  lastScanBody: { flexDirection: "row", alignItems: "center" },
  lastScanImageBox: { marginRight: 12 },
  lastScanImagePlaceholder: { width: 72, height: 72, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  lastDiagnosis: { fontSize: 15, fontWeight: "700", marginBottom: 4 },
  confLabel: { fontSize: 11, marginBottom: 6 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  progressBg: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: 6, borderRadius: 3 },
  confVal: { fontSize: 12, fontWeight: "600", minWidth: 34 },
  riskBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  riskText: { fontSize: 11, fontWeight: "600" },

  // RECENT SCAN ROWS
  scanRow: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 13, marginBottom: 10 },
  scanRowIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
  scanRowDiagnosis: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  scanRowDate: { fontSize: 11 },
  emptyScans: { flexDirection: "row", alignItems: "center", gap: 10, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card },
  emptyScansText: { color: COLORS.muted, fontSize: 13 },

  // DISCLAIMER
  disclaimer: { marginHorizontal: 20, marginTop: 16, marginBottom: 8, borderRadius: 12, borderWidth: 1, padding: 14, flexDirection: "row", gap: 10, alignItems: "flex-start" },
  disclaimerText: { flex: 1, fontSize: 12, lineHeight: 18, color: "#1E40AF" },
});
