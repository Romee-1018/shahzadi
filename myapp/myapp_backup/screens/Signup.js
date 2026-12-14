import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, View, useWindowDimensions, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { isValidEmail } from "../services/validation";

export default function SignupScreen({ navigation }) {
  const { registerAccount } = useAuth();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSignUp() {
    if (submitting) return;
    if (!name.trim() || !email.trim() || !password || !confirm) {
      Alert.alert("Complete required fields", "Enter your name, email, and password to continue.");
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert("Check your email", "Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Password too short", "Use at least 8 characters for your account.");
      return;
    }
    if (password !== confirm) {
      Alert.alert("Passwords do not match", "Check both password fields and try again.");
      return;
    }
    if (!agree) {
      Alert.alert("Agreement required", "Accept the terms to create your account.");
      return;
    }
    setSubmitting(true);
    try {
      await registerAccount({ name, email, doctorId, password });
      navigation.replace("Login", { registeredIdentifier: email.trim() });
    } catch (error) {
      Alert.alert("Sign-up failed", error.message);
    } finally {
      setSubmitting(false);
    }
  }

  const heroH = height * 0.32;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Image
        source={require("../assets/onboard3.png")}
        style={[styles.hero, { width, height: heroH }]}
        resizeMode="cover"
      />
      <LinearGradient
        colors={["rgba(10,31,77,0.1)", "rgba(10,31,77,0.4)"]}
        style={[styles.heroOverlay, { width, height: heroH }]}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: heroH - 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={10}
              style={styles.backButton}
            >
              <Feather name="arrow-left" size={20} color="#fff" />
            </Pressable>
          </View>

          <View style={[styles.card, { paddingBottom: insets.bottom + 28 }]}>
            <View style={styles.avatarBadge}>
              <Feather name="user-plus" size={26} color="#fff" />
            </View>

            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.tagline}>Create your SkinAI account</Text>

            <View style={styles.inputWrap}>
              <Feather name="user" size={18} color="#8090aa" />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#9aa6bf"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputWrap}>
              <Feather name="mail" size={18} color="#8090aa" />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#9aa6bf"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.inputWrap}>
              <Feather name="credit-card" size={18} color="#8090aa" />
              <TextInput
                style={styles.input}
                placeholder="Doctor / License ID"
                placeholderTextColor="#9aa6bf"
                value={doctorId}
                onChangeText={setDoctorId}
              />
            </View>

            <View style={styles.inputWrap}>
              <Feather name="lock" size={18} color="#8090aa" />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#9aa6bf"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
              />
              <Pressable onPress={() => setShowPwd(!showPwd)} hitSlop={8} accessibilityRole="button" accessibilityLabel={showPwd ? "Hide password" : "Show password"}>
                <Feather name={showPwd ? "eye-off" : "eye"} size={18} color="#8090aa" />
              </Pressable>
            </View>
            <Text style={styles.passwordHint}>
              At least 8 characters ({password.length}/8)
            </Text>

            <View style={styles.inputWrap}>
              <Feather name="lock" size={18} color="#8090aa" />
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                placeholderTextColor="#9aa6bf"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry={!showConf}
              />
              <Pressable onPress={() => setShowConf(!showConf)} hitSlop={8} accessibilityRole="button" accessibilityLabel={showConf ? "Hide password" : "Show password"}>
                <Feather name={showConf ? "eye-off" : "eye"} size={18} color="#8090aa" />
              </Pressable>
            </View>

            <Pressable style={styles.checkRow} onPress={() => setAgree(!agree)} accessibilityRole="checkbox" accessibilityState={{ checked: agree }}>
              <View style={[styles.checkbox, agree && styles.checkboxOn]}>
                {agree && <Feather name="check" size={13} color="#fff" />}
              </View>
              <Text style={styles.checkLabel}>
                I agree to the <Text style={styles.linkBlue}>Terms & Conditions</Text>
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSignUp}
              disabled={submitting}
              style={styles.ctaShadow}
            >
              <LinearGradient
                colors={["#3f8bff", "#1f5fdc"]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.ctaButton}
              >
                <Text style={styles.ctaText}>{submitting ? "Creating account..." : "Sign Up"}</Text>
              </LinearGradient>
            </Pressable>

            <View style={styles.loginRow}>
              <Text style={styles.muted}>Already have an account? </Text>
              <Pressable onPress={() => navigation.navigate("Login")}>
                <Text style={styles.linkBlue}>Login</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a1f4d" },
  hero: { position: "absolute", top: 0, left: 0 },
  heroOverlay: { position: "absolute", top: 0, left: 0 },
  scroll: { flexGrow: 1 },
  topBar: {
    position: "absolute",
    top: 0,
    left: 20,
    zIndex: 2,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 40, borderTopRightRadius: 40,
    paddingHorizontal: 28, paddingTop: 56, minHeight: 600,
  },
  avatarBadge: {
    position: "absolute", top: -36, alignSelf: "center",
    width: 72, height: 72, borderRadius: 36, backgroundColor: "#2f7bff",
    alignItems: "center", justifyContent: "center",
    borderWidth: 4, borderColor: "#fff",
    shadowColor: "#2f7bff", shadowOpacity: 0.3,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  avatarText: { color: "#fff", fontSize: 36, fontWeight: "300", lineHeight: 38 },
  title: { fontSize: 26, fontWeight: "800", color: "#1a2b5c", textAlign: "center", marginTop: 8 },
  tagline: { fontSize: 13, color: "#8090aa", textAlign: "center", marginTop: 6, marginBottom: 24 },
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#f5f7fb",
    borderWidth: 1, borderColor: "#e5e9f2",
    borderRadius: 14, paddingHorizontal: 16, height: 54,
    marginBottom: 14, gap: 12,
  },
  input: { flex: 1, color: "#1a2b5c", fontSize: 15 },
  passwordHint: { color: "#8090aa", fontSize: 12, marginTop: -8, marginBottom: 12, marginLeft: 4 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6, marginBottom: 20 },
  checkbox: {
    width: 18, height: 18, borderRadius: 4,
    borderWidth: 1.5, borderColor: "#c2c9d6",
    alignItems: "center", justifyContent: "center",
  },
  checkboxOn: { backgroundColor: "#2f7bff", borderColor: "#2f7bff" },
  checkLabel: { fontSize: 13, color: "#8090aa", flex: 1 },
  linkBlue: { fontSize: 13, color: "#2f7bff", fontWeight: "600" },
  ctaShadow: {
    shadowColor: "#2f7bff", shadowOpacity: 0.3,
    shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  ctaButton: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 8, paddingVertical: 6, borderRadius: 32, height: 56,
  },
  ctaText: { color: "#fff", fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  ctaArrow: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
  },
  loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 16 },
  muted: { fontSize: 13, color: "#8090aa" },
});
