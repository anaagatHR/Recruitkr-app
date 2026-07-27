import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  KeyboardAvoidingView, Platform, Animated, Pressable, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import AuthSocials from "../../components/landing/AuthSocials";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { isWeb } from "../../utils/webAnim";
import { spacing, radius } from "../../theme/colors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same fixed blue→green brand gradient the Register screen uses, so the two
// auth pages read as one design language in both light and dark.
const BRAND = ["#3d6bae", "#7cbf52"];

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { colors, isDark } = useTheme();
  const toast = useToast();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Entrance fade + slide (reduce-motion aware).
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    // No native animated module on web — jump straight to the end state rather
    // than running the entrance on the JS thread.
    if (reduced || isWeb) { anim.setValue(1); return; }
    Animated.timing(anim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [reduced, anim]);

  const validate = useCallback(() => {
    const e = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [email, password]);

  async function handleLogin() {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      // Navigation switches automatically via auth state.
    } catch (err) {
      toast.show(err.message || "Login failed", { type: "error" });
    } finally {
      setLoading(false);
    }
  }

  const forgot = () => toast.show("Password reset coming soon", { type: "info" });

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button" accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>

          <Animated.View
            style={{
              opacity: anim,
              transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
            }}
          >
            <View style={styles.formCard}>
              {/* Header: gradient icon box (left) + home shortcut (right) */}
              <View style={styles.headerRow}>
                <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.iconBox}>
                  <Ionicons name="log-in" size={26} color="#FFFFFF" />
                </LinearGradient>
                <TouchableOpacity
                  style={styles.homeBtn}
                  onPress={() => navigation.navigate("Welcome")}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Go to home"
                >
                  <Ionicons name="home-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>

              {/* Social-proof badge — mirrors Register's "🚀 Join 10,000+…" pill */}
              <View style={styles.badge}>
                <Text style={styles.badgeText}>🔐 10,000+ active job seekers</Text>
              </View>

              <Text style={styles.title}>Welcome back 👋</Text>
              <Text style={styles.subtitle}>Log in to continue your job search</Text>

              <FloatingInput
                label="Email"
                icon="mail-outline"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={(v) => { setEmail(v); if (errors.email) setErrors((e) => ({ ...e, email: null })); }}
                error={errors.email}
                colors={colors}
                styles={styles}
              />
              <FloatingInput
                label="Password"
                icon="lock-closed-outline"
                secureTextEntry
                value={password}
                onChangeText={(v) => { setPassword(v); if (errors.password) setErrors((e) => ({ ...e, password: null })); }}
                error={errors.password}
                colors={colors}
                styles={styles}
              />

              <TouchableOpacity onPress={forgot} style={styles.forgot} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>

              <GradientSubmit title="Log In" onPress={handleLogin} loading={loading} styles={styles} />

              <AuthSocials />

              <View style={styles.footer}>
                <Text style={styles.footerText}>Don't have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate("Register")} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                  <Text style={styles.link}>Sign up</Text>
                </TouchableOpacity>
              </View>

              {/* Small trust strip — echoes the homepage CTA's social proof */}
              <View style={styles.trustRow}>
                <View style={styles.trustItem}>
                  <Ionicons name="star" size={13} color={colors.warning} />
                  <Text style={styles.trustText}>4.8/5 rated</Text>
                </View>
                <View style={styles.trustDivider} />
                <View style={styles.trustItem}>
                  <Ionicons name="shield-checkmark" size={13} color={colors.success} />
                  <Text style={styles.trustText}>Verified jobs only</Text>
                </View>
                <View style={styles.trustDivider} />
                <View style={styles.trustItem}>
                  <Ionicons name="people" size={13} color={colors.primary} />
                  <Text style={styles.trustText}>10K+ hired</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---- Floating-label input with focus glow (identical feel to Register) ------
function FloatingInput({ label, icon, value, onChangeText, secureTextEntry, error, colors, styles, ...props }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const floated = focused || Boolean(value);
  const anim = useRef(new Animated.Value(floated ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: floated ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [floated, anim]);

  return (
    <View>
      <View style={[styles.inputWrap, focused && styles.inputWrapFocused, !!error && styles.inputWrapError]}>
        <Ionicons name={icon} size={19} color={error ? colors.danger : focused ? colors.primary : colors.textMuted} style={styles.inputIcon} />
        <View style={styles.inputBody}>
          <Animated.Text
            pointerEvents="none"
            style={[
              styles.floatLabel,
              {
                color: error ? colors.danger : focused ? colors.primary : colors.textMuted,
                top: anim.interpolate({ inputRange: [0, 1], outputRange: [17, 5] }),
                fontSize: anim.interpolate({ inputRange: [0, 1], outputRange: [15, 11] }),
              },
            ]}
          >
            {label}
          </Animated.Text>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            secureTextEntry={secureTextEntry ? hidden : false}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={styles.inputField}
            {...props}
          />
        </View>
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel={hidden ? "Show password" : "Hide password"}>
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

// ---- Gradient submit with press-scale (identical to Register's Sign Up) -----
function GradientSubmit({ title, onPress, loading, styles }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => { if (isWeb) return; Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start(); };
  return (
    <Animated.View style={{ transform: [{ scale }], marginTop: spacing.lg }}>
      <Pressable onPress={onPress} disabled={loading} onPressIn={() => to(0.97)} onPressOut={() => to(1)} accessibilityRole="button" accessibilityLabel={title}>
        <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.submit}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>{title}</Text>}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (colors, isDark) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, flexGrow: 1, justifyContent: "center" },
  back: {
    alignSelf: "flex-start", width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", marginBottom: spacing.md,
  },

  // Floating form card — same tokens as RegisterScreen.formCard.
  formCard: {
    width: "100%", maxWidth: 440, alignSelf: "center",
    backgroundColor: colors.surface, borderRadius: 24,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.xl + spacing.sm,
    shadowColor: "#000", shadowOffset: { width: 0, height: 20 },
    shadowOpacity: isDark ? 0.45 : 0.12, shadowRadius: 40, elevation: 12,
  },

  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  iconBox: {
    width: 56, height: 56, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
    shadowColor: BRAND[0], shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 5,
  },
  homeBtn: {
    width: 38, height: 38, borderRadius: radius.pill,
    backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center",
  },

  badge: { alignSelf: "flex-start", backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, marginTop: spacing.lg },
  badgeText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },

  title: { fontSize: 26, fontWeight: "800", color: colors.text, letterSpacing: -0.4, marginTop: spacing.md },
  subtitle: { fontSize: 14.5, color: colors.textMuted, marginTop: spacing.xs },

  // Floating input (focus glow) — matches RegisterScreen.inputWrap/*.
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border,
    borderRadius: 14, paddingHorizontal: 14, minHeight: 58, marginTop: spacing.md,
  },
  inputWrapFocused: {
    borderColor: colors.primary,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 3,
  },
  inputWrapError: { borderColor: colors.danger },
  inputIcon: { marginRight: 10 },
  inputBody: { flex: 1, position: "relative", justifyContent: "center", height: 54 },
  floatLabel: { position: "absolute", left: 0, fontWeight: "600" },
  inputField: { paddingTop: 22, paddingBottom: 4, fontSize: 15, color: colors.text },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: "600", marginTop: 5, marginLeft: 4 },

  forgot: { alignSelf: "flex-end", marginTop: spacing.sm },
  forgotText: { color: colors.primary, fontWeight: "700", fontSize: 13 },

  // Gradient submit — matches RegisterScreen.submit/submitText.
  submit: { height: 56, borderRadius: 30, alignItems: "center", justifyContent: "center", shadowColor: BRAND[0], shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 5 },
  submitText: { color: "#FFFFFF", fontWeight: "800", fontSize: 16, letterSpacing: 0.3 },

  footer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: spacing.xl },
  footerText: { color: colors.textMuted },
  link: { color: colors.primary, fontWeight: "800" },

  trustRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.lg },
  trustItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  trustText: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  trustDivider: { width: 1, height: 14, backgroundColor: colors.border },
});
