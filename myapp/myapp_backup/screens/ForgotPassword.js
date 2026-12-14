import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { requestPasswordReset } from "../services/api";
import { isValidEmail } from "../services/validation";

export default function ForgotPassword({ navigation }) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  async function handleResetRequest() {
    if (sending) return;
    if (!email.trim()) {
      Alert.alert("Email required", "Enter the email address associated with your account.");
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert("Check your email", "Please enter a valid email address.");
      return;
    }

    setSending(true);
    try {
      await requestPasswordReset(email.trim());
      navigation.navigate("ResetPassword", { email: email.trim() });
    } catch (error) {
      Alert.alert(error.status === 404 ? "Account not found" : "Could not send reset code", error.message);
    } finally {
      setSending(false);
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
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <View style={styles.topRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={10}
              style={styles.backButton}
            >
              <Feather name="arrow-left" size={20} color="#fff" />
            </Pressable>
          </View>

          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Feather name="key" size={28} color="#fff" />
            </View>

            <Text style={styles.title}>Forgot Password</Text>
            <Text style={styles.subtitle}>
              Enter your account email and we&apos;ll send a one-time reset code.
            </Text>

            <View style={styles.inputWrap}>
              <Feather name="mail" size={18} color="#8090aa" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor="#9aa6bf"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <Pressable onPress={handleResetRequest} disabled={sending}>
              <LinearGradient
                colors={["#3f8bff", "#1f5fdc"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaButton}
              >
                <Text style={styles.ctaText}>{sending ? "Sending..." : "Send Reset Code"}</Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate("Login")}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryText}>Back to Login</Text>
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
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    flex: 1,
    marginTop: 30,
    backgroundColor: "#fff",
    borderRadius: 32,
    paddingHorizontal: 26,
    paddingVertical: 32,
    justifyContent: "center",
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2f7bff",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 22,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1a2b5c",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: "#8090aa",
    textAlign: "center",
    marginBottom: 28,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f7fb",
    borderWidth: 1,
    borderColor: "#e5e9f2",
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 18,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: "#1a2b5c", fontSize: 15 },
  ctaButton: {
    borderRadius: 30,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  secondaryBtn: { alignItems: "center", paddingVertical: 10 },
  secondaryText: { color: "#2f7bff", fontSize: 14, fontWeight: "700" },
});
