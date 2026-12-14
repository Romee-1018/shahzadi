import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { resetPassword } from "../services/api";

export default function ResetPassword({ navigation, route }) {
  const email = route.params?.email || "";
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleReset() {
    if (submitting) return;
    if (!/^\d{6}$/.test(code.trim())) {
      Alert.alert("Check the code", "Enter the 6-digit code sent to your email.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Password too short", "Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords do not match", "Enter the same new password in both fields.");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email, code.trim(), password);
      Alert.alert("Password updated", "You can now sign in with your new password.", [
        { text: "Continue to login", onPress: () => navigation.navigate("Login", { registeredIdentifier: email }) },
      ]);
    } catch (error) {
      Alert.alert("Could not reset password", error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0A1F44" />
      <LinearGradient
        colors={["#0A1F44", "#0B356B", "#0E5AA7"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.container}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
          <View style={styles.topRow}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.backButton}>
              <Feather name="arrow-left" size={20} color="#fff" />
            </Pressable>
          </View>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Feather name="lock" size={28} color="#fff" />
            </View>
            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>Enter the code sent to {email}, then choose a new password.</Text>

            <TextInput
              style={styles.input}
              placeholder="6-digit email code"
              placeholderTextColor="#9aa6bf"
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TextInput
              style={styles.input}
              placeholder="New password"
              placeholderTextColor="#9aa6bf"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="Confirm new password"
              placeholderTextColor="#9aa6bf"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
            />

            <Pressable onPress={handleReset} disabled={submitting}>
              <LinearGradient colors={["#3f8bff", "#1f5fdc"]} style={styles.ctaButton}>
                <Text style={styles.ctaText}>{submitting ? "Updating..." : "Update Password"}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0A1F44" },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  flex: { flex: 1 },
  topRow: { marginBottom: 18 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.10)", alignItems: "center", justifyContent: "center" },
  card: { flex: 1, marginTop: 30, backgroundColor: "#fff", borderRadius: 32, paddingHorizontal: 26, paddingVertical: 32, justifyContent: "center" },
  iconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#2f7bff", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: 22 },
  title: { fontSize: 28, fontWeight: "800", color: "#1a2b5c", textAlign: "center", marginBottom: 8 },
  subtitle: { fontSize: 14, lineHeight: 22, color: "#8090aa", textAlign: "center", marginBottom: 24 },
  input: { height: 54, backgroundColor: "#f5f7fb", borderWidth: 1, borderColor: "#e5e9f2", borderRadius: 14, paddingHorizontal: 16, color: "#1a2b5c", fontSize: 15, marginBottom: 14 },
  ctaButton: { borderRadius: 28, height: 56, alignItems: "center", justifyContent: "center", marginTop: 8 },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});