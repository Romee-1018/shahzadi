import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useScanHistory } from "../contexts/ScanContext";
import BottomNav from "../components/BottomNav";

const COLORS = {
  primary: "#1565C0", dark: "#0D1B4B", background: "#F0F4FF",
  card: "#FFFFFF", border: "#D0DCF0", secondary: "#E8EEF9",
  foreground: "#0a1628", muted: "#6B7A99",
  highRisk: "#EF4444", mediumRisk: "#F59E0B", lowRisk: "#22C55E",
};

const RISK_FILTERS = ["All", "High", "Medium", "Low"];

function getRiskColor(risk) {
  if (risk === "High") return COLORS.highRisk;
  if (risk === "Medium") return COLORS.mediumRisk;
  return COLORS.lowRisk;
}

export default function HistoryScreen({ navigation }) {
  const { scans, clearScans } = useScanHistory();
  const [activeFilter, setActiveFilter] = useState("All");
  const visibleScans = activeFilter === "All"
    ? scans
    : scans.filter((scan) => scan.risk === activeFilter);

  function handleClear() {
    Alert.alert("Clear History", "Remove all scans?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          try {
            await clearScans();
          } catch (error) {
            Alert.alert("Could not clear history", error.message);
          }
        },
      },
    ]);
  }

  function renderItem({ item }) {
    const riskColor = getRiskColor(item.risk);
    return (
      <TouchableOpacity
        style={[styles.scanCard, { backgroundColor: COLORS.card, borderColor: COLORS.border }]}
        onPress={() => navigation.navigate("Result", { scan: item })}
        activeOpacity={0.82}
      >
        <View style={[styles.scanIcon, { backgroundColor: COLORS.secondary }]}>
          <Feather name="activity" size={22} color={COLORS.primary} />
        </View>
        <View style={styles.scanInfo}>
          <Text style={styles.diagnosisText}>{item.diagnosis}</Text>
          <Text style={styles.dateText}>{item.date} · {item.time}</Text>
          <View style={styles.progressRow}>
            <View style={styles.progressBg}>
              <View style={[styles.progressFill, { width: `${item.confidence}%` }]} />
            </View>
            <Text style={styles.confText}>{item.confidence}%*</Text>
          </View>
        </View>
        <View style={styles.rightBlock}>
          <View style={[styles.riskBadge, { backgroundColor: `${riskColor}22` }]}>
            <Text style={[styles.riskText, { color: riskColor }]}>{item.risk}</Text>
          </View>
          <Feather name="chevron-right" size={16} color={COLORS.muted} style={{ marginTop: 8 }} />
        </View>
      </TouchableOpacity>
    );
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
            <Text style={styles.headerTitle}>Scan History</Text>
            {scans.length > 0
              ? <TouchableOpacity onPress={handleClear} accessibilityRole="button" accessibilityLabel="Clear scan history"><Feather name="trash-2" size={18} color="rgba(255,255,255,0.8)" /></TouchableOpacity>
              : <View style={{ width: 36 }} />
            }
          </View>
          <Text style={styles.headerSub}>{scans.length} saved scan{scans.length !== 1 ? "s" : ""}</Text>
        </SafeAreaView>
      </View>

      {scans.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="clock" size={48} color={COLORS.border} />
          <Text style={styles.emptyTitle}>No scans yet</Text>
          <Text style={styles.emptyText}>Upload a skin image to start your analysis</Text>
          <TouchableOpacity
            style={[styles.scanNowBtn, { backgroundColor: COLORS.primary }]}
            onPress={() => navigation.navigate("Upload")}
          >
            <Text style={styles.scanNowText}>Scan Now</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={visibleScans}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={(
            <View style={styles.filtersSection}>
              <View style={styles.filtersTitleRow}>
                <Feather name="filter" size={15} color={COLORS.muted} />
                <Text style={styles.filtersTitle}>Filter by risk</Text>
              </View>
              <View style={styles.filtersRow}>
                {RISK_FILTERS.map((risk) => {
                  const selected = activeFilter === risk;
                  return (
                    <TouchableOpacity
                      key={risk}
                      style={[styles.filterButton, selected && styles.filterButtonSelected]}
                      onPress={() => setActiveFilter(risk)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{risk}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
          ListEmptyComponent={(
            <View style={styles.filteredEmpty}>
              <Feather name="search" size={28} color={COLORS.muted} />
              <Text style={styles.emptyTitle}>No {activeFilter.toLowerCase()} risk scans</Text>
              <Text style={styles.emptyText}>Choose another risk level to see matching scans.</Text>
            </View>
          )}
        />
      )}
      <BottomNav navigation={navigation} currentRoute="History" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.dark, paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 12, marginBottom: 4 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#fff" },
  headerSub: { fontSize: 13, color: "rgba(255,255,255,0.65)" },
  list: { padding: 20, paddingBottom: 132 },
  filtersSection: { marginBottom: 16 },
  filtersTitleRow: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 10 },
  filtersTitle: { fontSize: 12, fontWeight: "600", color: COLORS.muted },
  filtersRow: { flexDirection: "row", gap: 8 },
  filterButton: { minWidth: 58, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, alignItems: "center", backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  filterButtonSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  filterTextSelected: { color: "#fff" },
  filteredEmpty: { alignItems: "center", gap: 10, paddingHorizontal: 24, paddingVertical: 36 },
  scanCard: { borderRadius: 16, borderWidth: 1, padding: 14, flexDirection: "row", alignItems: "center", marginBottom: 12 },
  scanIcon: { width: 46, height: 46, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
  scanInfo: { flex: 1 },
  diagnosisText: { fontSize: 14, fontWeight: "700", color: COLORS.foreground, marginBottom: 2 },
  dateText: { fontSize: 11, color: COLORS.muted, marginBottom: 8 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  progressBg: { flex: 1, height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: COLORS.secondary },
  progressFill: { height: 5, borderRadius: 3, backgroundColor: COLORS.primary },
  confText: { fontSize: 11, color: COLORS.muted, minWidth: 30 },
  rightBlock: { alignItems: "center", marginLeft: 8 },
  riskBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  riskText: { fontSize: 11, fontWeight: "600" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingBottom: 120 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: COLORS.foreground },
  emptyText: { fontSize: 14, color: COLORS.muted, textAlign: "center", paddingHorizontal: 40 },
  scanNowBtn: { paddingHorizontal: 28, paddingVertical: 12, borderRadius: 14, marginTop: 4 },
  scanNowText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});