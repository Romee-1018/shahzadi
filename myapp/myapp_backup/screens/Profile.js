import React from "react";
import {
  View, Text, StyleSheet, ScrollView, Image,
  TouchableOpacity, StatusBar, Switch, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useScanHistory } from "../contexts/ScanContext";
import { useAppPreferences } from "../contexts/AppPreferencesContext";
import { useAuth } from "../contexts/AuthContext";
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

export default function ProfileScreen({ navigation }) {
  const { scans } = useScanHistory();
  const { hapticsEnabled, setHapticsEnabled, scanTipsEnabled, setScanTipsEnabled } = useAppPreferences();
  const { account, logout } = useAuth();

  function handlePrivacy() {
    Alert.alert(
      "Privacy & data",
      "Your account and scan result records are stored in the backend database. Uploaded images are sent to the API for in-memory processing and are not saved. AI screening output is not medical advice.",
    );
  }

  function handleSupport() {
    Alert.alert(
      "Help & support",
      "Support contact details are not configured. Visit About AI Model to check analysis API availability.",
      [{ text: "View app info", onPress: () => navigation.navigate("About") }, { text: "Close", style: "cancel" }],
    );
  }

  function handleSignOut() {
    Alert.alert("Sign out", "Return to the sign-in screen?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => { logout(); navigation.replace("Login"); } },
    ]);
  }

  const totalScans = scans.length;
  const highRisk = scans.filter((scan) => scan.risk === "High").length;
  const medRisk = scans.filter((scan) => scan.risk === "Medium").length;
  const lowRisk = scans.filter((scan) => scan.risk === "Low").length;
  const lastScan = scans[0];

  const menuSections = [
    {
      title: "Activity",
      items: [
        {
          icon: "activity",
          label: "My Scan History",
          value: `${totalScans} scans`,
          onPress: () => navigation.navigate("History"),
          arrow: true,
        },
        {
          icon: "cpu",
          label: "About AI Model",
          value: "v2.0",
          onPress: () => navigation.navigate("About"),
          arrow: true,
        },
      ],
    },
    {
      title: "Preferences",
      items: [
        {
          icon: "bell",
          label: "Haptic feedback",
          toggle: true,
          toggleValue: hapticsEnabled,
          onToggle: setHapticsEnabled,
        },
        {
          icon: "moon",
          label: "Scan capture tips",
          toggle: true,
          toggleValue: scanTipsEnabled,
          onToggle: setScanTipsEnabled,
        },
      ],
    },
    {
      title: "Support",
      items: [
        { icon: "shield", label: "Privacy & Data", onPress: handlePrivacy, arrow: true },
        { icon: "help-circle", label: "Help & Support", onPress: handleSupport, arrow: true },
      ],
    },
    {
      title: "App",
      items: [
        { icon: "info", label: "App Version", value: "1.0.0" },
      ],
    },
  ];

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
            <Text style={styles.headerTitle}>Profile</Text>
            <View style={styles.headerActionSpacer} />
          </View>
          <Text style={styles.headerSub}>Your account & preferences</Text>
        </SafeAreaView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* PROFILE CARD */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarCircle}>
              {account?.avatar_url ? (
                <Image source={{ uri: account.avatar_url }} style={styles.avatarImage} />
              ) : (
                <Feather name="user" size={38} color={COLORS.primary} />
              )}
            </View>
            <View style={styles.avatarBadge}>
              <Feather name="check" size={10} color="#fff" />
            </View>
          </View>
          <Text style={styles.userName}>{account?.name || "Your profile"}</Text>
          <Text style={styles.userEmail}>{account?.email || "Signed-in account"}</Text>
          {account?.doctor_id ? (
            <Text style={styles.userEmail}>Doctor ID: {account.doctor_id}</Text>
          ) : null}
          <View style={styles.memberBadge}>
            <Feather name="award" size={12} color={COLORS.primary} />
            <Text style={styles.memberText}>Registered account</Text>
          </View>
        </View>

        {/* STATS ROW */}
        <View style={styles.statsRow}>
          {[
            { label: "Total Scans", value: totalScans, color: COLORS.primary, bg: COLORS.secondary },
            { label: "High Risk", value: highRisk, color: COLORS.highRisk, bg: "#FEE2E2" },
            { label: "Medium", value: medRisk, color: COLORS.mediumRisk, bg: "#FEF3C7" },
            { label: "Low Risk", value: lowRisk, color: COLORS.lowRisk, bg: "#DCFCE7" },
          ].map((s) => (
            <View
              key={s.label}
              style={[styles.statCard, { backgroundColor: s.bg, borderColor: COLORS.border }]}
            >
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* LAST SCAN QUICK SUMMARY */}
        <TouchableOpacity
          style={styles.quickScanCard}
          onPress={() => navigation.navigate(lastScan ? "Result" : "Upload", lastScan ? { scan: lastScan } : undefined)}
          activeOpacity={0.82}
        >
          <View style={[styles.quickScanIcon, { backgroundColor: COLORS.secondary }]}>
            <Feather name="activity" size={20} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.quickScanLabel}>{lastScan ? "Last scan" : "Get started"}</Text>
            <Text style={styles.quickScanDiagnosis}>{lastScan ? `${lastScan.diagnosis} · ${lastScan.confidence}% ${lastScan.mode === "model" ? "model score" : "sample score"}` : "Start your first skin check"}</Text>
          </View>
          {lastScan ? (
            <View style={[styles.riskBadge, { backgroundColor: `${getRiskColor(lastScan.risk)}22` }]}>
              <Text style={[styles.riskText, { color: getRiskColor(lastScan.risk) }]}>{lastScan.risk}</Text>
            </View>
          ) : null}
          <Feather name="chevron-right" size={16} color={COLORS.muted} style={{ marginLeft: 6 }} />
        </TouchableOpacity>

        {/* MENU SECTIONS */}
        {menuSections.map((section, si) => (
          <View key={si} style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>{section.title}</Text>
            <View style={[styles.menuCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.menuRow,
                    i < section.items.length - 1 && {
                      borderBottomWidth: 1, borderBottomColor: COLORS.border,
                    },
                  ]}
                  onPress={item.toggle ? undefined : item.onPress}
                  activeOpacity={item.toggle ? 1 : 0.75}
                >
                  <View style={[styles.menuIcon, { backgroundColor: COLORS.secondary }]}>
                    <Feather name={item.icon} size={17} color={COLORS.primary} />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  {item.toggle ? (
                    <Switch
                      value={item.toggleValue}
                      onValueChange={item.onToggle}
                      accessibilityLabel={item.label}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: item.toggleValue }}
                      trackColor={{ false: COLORS.border, true: `${COLORS.primary}55` }}
                      thumbColor={item.toggleValue ? COLORS.primary : "#fff"}
                    />
                  ) : item.value ? (
                    <Text style={styles.menuValue}>{item.value}</Text>
                  ) : item.arrow ? (
                    <Feather name="chevron-right" size={16} color={COLORS.muted} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* SIGN OUT BUTTON */}
        <TouchableOpacity style={styles.signOutBtn} activeOpacity={0.82} onPress={handleSignOut} accessibilityRole="button">
          <Feather name="log-out" size={18} color={COLORS.highRisk} />
          <Text style={[styles.signOutText, { color: COLORS.highRisk }]}>Sign Out</Text>
        </TouchableOpacity>

        {/* DISCLAIMER */}
        <View style={styles.disclaimerCard}>
          <Feather name="alert-circle" size={14} color={COLORS.primary} />
          <Text style={styles.disclaimerText}>
            AI Skin Analysis is for educational use only. Not a substitute for
            professional medical advice.
          </Text>
        </View>
      </ScrollView>
      <BottomNav navigation={navigation} currentRoute="Profile" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },

  // HEADER
  header: { backgroundColor: COLORS.dark, paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", paddingTop: 12, marginBottom: 4,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerActionSpacer: {
    width: 36, height: 36, borderRadius: 18,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#fff" },
  headerSub: { fontSize: 13, color: "rgba(255,255,255,0.65)" },

  // SCROLL
  scroll: { padding: 20, paddingBottom: 132 },

  // PROFILE CARD
  profileCard: {
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, padding: 24, alignItems: "center", marginBottom: 16,
  },
  avatarWrapper: { marginBottom: 14, position: "relative" },
  avatarCircle: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: COLORS.secondary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: COLORS.primary + "33",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarBadge: {
    position: "absolute", bottom: 2, right: 2,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: COLORS.lowRisk,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#fff",
  },
  userName: { fontSize: 20, fontWeight: "700", color: COLORS.foreground, marginBottom: 4 },
  userEmail: { fontSize: 13, color: COLORS.muted, marginBottom: 10 },
  memberBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 5,
    backgroundColor: COLORS.secondary, borderRadius: 20,
  },
  memberText: { fontSize: 12, color: COLORS.primary, fontWeight: "500" },

  // STATS
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  statCard: {
    flex: 1, borderRadius: 12, borderWidth: 1,
    alignItems: "center", paddingVertical: 12, paddingHorizontal: 4,
  },
  statValue: { fontSize: 18, fontWeight: "700" },
  statLabel: { fontSize: 9, color: COLORS.muted, textAlign: "center", marginTop: 2 },

  // QUICK SCAN
  quickScanCard: {
    borderRadius: 14, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, padding: 14,
    flexDirection: "row", alignItems: "center", marginBottom: 20, gap: 10,
  },
  quickScanIcon: {
    width: 42, height: 42, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  quickScanLabel: { fontSize: 11, color: COLORS.muted, marginBottom: 2 },
  quickScanDiagnosis: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  riskBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  riskText: { fontSize: 11, fontWeight: "600" },

  // MENU
  menuSection: { marginBottom: 16 },
  menuSectionTitle: {
    fontSize: 12, fontWeight: "600", color: COLORS.muted,
    textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8, marginLeft: 4,
  },
  menuCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  menuRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: "500", color: COLORS.foreground },
  menuValue: { fontSize: 13, color: COLORS.muted },

  // SIGN OUT
  signOutBtn: {
    borderRadius: 14, borderWidth: 1.5, borderColor: `${COLORS.highRisk}44`,
    backgroundColor: "#FEE2E2", height: 50,
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, marginBottom: 16,
  },
  signOutText: { fontSize: 15, fontWeight: "700" },

  // DISCLAIMER
  disclaimerCard: {
    borderRadius: 12, borderWidth: 1, borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF", padding: 14,
    flexDirection: "row", gap: 10, alignItems: "flex-start",
  },
  disclaimerText: { flex: 1, fontSize: 12, lineHeight: 18, color: "#1E40AF" },
});
