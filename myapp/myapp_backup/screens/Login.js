import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, View, useWindowDimensions, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { isValidEmail } from "../services/validation";
import { useGoogleSignIn } from "../services/googleSignIn";

export default function LoginScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { authenticate, authenticateWithGoogle } = useAuth();
  const { ready: googleReady, signIn: getGoogleIdToken } = useGoogleSignIn();
  const [email, setEmail] = useState(route.params?.registeredIdentifier || "");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(false);
  const [identifierType, setIdentifierType] = useState("email");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  async function handleLogin() {
    if (submitting) return;
    if (!email.trim() || !password) {
      Alert.alert("Complete both fields", "Enter your email or doctor ID and password to sign in.");
      return;
    }
    if (identifierType === "email" && !isValidEmail(email)) {
      Alert.alert("Check your email", "Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      await authenticate(email.trim(), password, identifierType);
      navigation.replace("Dashboard");
    } catch (error) {
      Alert.alert("Sign-in failed", error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    const clientId = Platform.select({
      web: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      android: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
      ios: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
      default: undefined,
    });
    if (!clientId || !googleReady) {
      Alert.alert("Google sign-in setup needed", "Add the Google OAuth client ID for this platform to the project environment, then restart Expo.");
      return;
    }
    setGoogleSubmitting(true);
    try {
      const idToken = await getGoogleIdToken();
      if (!idToken) return;
      await authenticateWithGoogle(idToken);
      navigation.replace("Dashboard");
    } catch (error) {
      Alert.alert("Google sign-in failed", error.message);
    } finally {
      setGoogleSubmitting(false);
    }
  }

  const heroH = height * 0.4;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Image
        source={require("../assets/onboard1.png")}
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
              onPress={() => navigation.navigate("Splash3")}
              hitSlop={10}
              style={styles.backButton}
            >
              <Feather name="arrow-left" size={20} color="#fff" />
            </Pressable>
          </View>

          <View style={[styles.card, { paddingBottom: insets.bottom + 28 }]}>
            <View style={styles.avatarBadge}>
              <Text style={styles.avatarText}>AI</Text>
            </View>

            <View style={styles.titleRow}>
              <Text style={styles.titleBlue}>Skin</Text>
              <Text style={styles.titleDark}>AI Detect</Text>
            </View>
            <Text style={styles.tagline}>Secure sign-in to your SkinAI account</Text>

            <View style={styles.divider} />

            <Text style={styles.welcomeTitle}>Welcome Back</Text>
            {route.params?.registeredIdentifier ? (
              <Text style={styles.accountCreated}>Account created. Sign in with your new credentials.</Text>
            ) : null}
              <Text style={styles.welcomeSub}>
              Sign in to continue to your account
            </Text>

              <View style={styles.loginTypeRow} accessibilityRole="tablist">
                {[
                  { value: "email", label: "Email" },
                  { value: "doctor_id", label: "Doctor ID" },
                ].map((option) => {
                  const selected = identifierType === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setIdentifierType(option.value)}
                      style={[styles.loginTypeButton, selected && styles.loginTypeButtonSelected]}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <Text style={[styles.loginTypeText, selected && styles.loginTypeTextSelected]}>{option.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

            <View style={styles.inputWrap}>
                <Feather name={identifierType === "email" ? "mail" : "credit-card"} size={18} color="#8090aa" />
              <TextInput
                style={styles.input}
                  placeholder={identifierType === "email" ? "Email address" : "Doctor ID"}
                placeholderTextColor="#9aa6bf"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                  keyboardType={identifierType === "email" ? "email-address" : "default"}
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
              <Pressable
                onPress={() => setShowPwd(!showPwd)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={showPwd ? "Hide password" : "Show password"}
              >
                <Feather name={showPwd ? "eye-off" : "eye"} size={18} color="#8090aa" />
              </Pressable>
            </View>

            <View style={styles.row}>
              <Pressable
                style={styles.checkRow}
                onPress={() => setRemember(!remember)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: remember }}
              >
                <View style={[styles.checkbox, remember && styles.checkboxOn]}>
                  {remember && <Feather name="check" size={13} color="#fff" />}
                </View>
                <Text style={styles.checkLabel}>Remember me</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate("ForgotPassword")}>
                <Text style={styles.linkBlue}>Forgot Password?</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={submitting}
              style={styles.ctaShadow}
            >
              <LinearGradient
                colors={["#3f8bff", "#1f5fdc"]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.ctaButton}
              >
                <Text style={styles.ctaText}>{submitting ? "Signing in..." : "Login"}</Text>
              </LinearGradient>
            </Pressable>

            <View style={styles.signupRow}>
              <Text style={styles.muted}>Don't have an account? </Text>
              <Pressable onPress={() => navigation.navigate("Signup")}>
                <Text style={styles.linkBlue}>Sign Up</Text>
              </Pressable>
            </View>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable style={styles.googleButton} onPress={handleGoogleSignIn} disabled={googleSubmitting} accessibilityRole="button">
              <FontAwesome name="google" size={18} color="#4285f4" />
              <Text style={styles.googleButtonText}>{googleSubmitting ? "Connecting..." : "Continue with Google"}</Text>
            </Pressable>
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
  avatarText: { color: "#fff", fontSize: 22, fontWeight: "800", letterSpacing: 0.5 },
  titleRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 8 },
  titleBlue: { fontSize: 28, fontWeight: "800", color: "#2f7bff" },
  titleDark: { fontSize: 28, fontWeight: "800", color: "#1a2b5c" },
  tagline: { fontSize: 13, color: "#8090aa", textAlign: "center", marginTop: 4, marginBottom: 20 },
  divider: { height: 1, backgroundColor: "#eef1f7", marginBottom: 20 },
  welcomeTitle: { fontSize: 22, fontWeight: "700", color: "#1a2b5c" },
  welcomeSub: { fontSize: 13, color: "#8090aa", marginTop: 4, marginBottom: 20 },
  accountCreated: { fontSize: 13, color: "#16804a", marginTop: 6, lineHeight: 18 },
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#f5f7fb",
    borderWidth: 1, borderColor: "#e5e9f2",
    borderRadius: 14, paddingHorizontal: 16, height: 54,
    marginBottom: 14, gap: 12,
  },
  input: { flex: 1, color: "#1a2b5c", fontSize: 15 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4, marginBottom: 20 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkbox: {
    width: 18, height: 18, borderRadius: 4,
    borderWidth: 1.5, borderColor: "#c2c9d6",
    alignItems: "center", justifyContent: "center",
  },
  checkboxOn: { backgroundColor: "#2f7bff", borderColor: "#2f7bff" },
  checkLabel: { fontSize: 13, color: "#8090aa" },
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
  signupRow: { flexDirection: "row", justifyContent: "center", marginTop: 18, marginBottom: 18 },
  muted: { fontSize: 13, color: "#8090aa" },
  loginTypeRow: { flexDirection: "row", padding: 4, backgroundColor: "#f5f7fb", borderRadius: 12, marginBottom: 12 },
  loginTypeButton: { flex: 1, minHeight: 38, alignItems: "center", justifyContent: "center", borderRadius: 9 },
  loginTypeButtonSelected: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#d8e2f2" },
  loginTypeText: { fontSize: 13, color: "#8090aa", fontWeight: "600" },
  loginTypeTextSelected: { color: "#1a2b5c" },
  dividerRow: { flexDirection: "row", alignItems: "center", marginVertical: 8, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#e5e9f2" },
  dividerText: { fontSize: 12, color: "#8090aa" },
  googleButton: {
    height: 54, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12,
    backgroundColor: "#fff", borderWidth: 1, borderColor: "#d8deea", borderRadius: 14, marginTop: 16,
  },
  googleButtonText: { color: "#25324b", fontSize: 15, fontWeight: "600" },
});
