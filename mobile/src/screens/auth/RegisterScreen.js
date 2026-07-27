import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert,
  KeyboardAvoidingView, Platform, Animated, Pressable, ActivityIndicator,
  Image, useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import AuthSocials from "../../components/landing/AuthSocials";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { isWeb } from "../../utils/webAnim";
import { spacing, radius } from "../../theme/colors";

// The brand gradient is the one intentional hardcode (a fixed blue→green that
// reads the same in light and dark). Everything else comes from theme tokens.
const BRAND = ["#3d6bae", "#7cbf52"];

const WIDE = 900; // px — split-screen from here up, stacked below

const BULLETS = [
  { icon: "shield-checkmark", text: "Verified jobs only" },
  { icon: "chatbubbles", text: "Direct recruiter chat" },
  { icon: "trending-up", text: "Track applications live" },
];

export default function RegisterScreen({ navigation }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const { register } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE;

  const [role, setRole] = useState("candidate");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", companyName: "" });
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function handleRegister() {
    const { name, email, password } = form;
    if (!name || !email || !password) {
      return Alert.alert("Missing details", "Name, email and password are required.");
    }
    if (password.length < 6) {
      return Alert.alert("Weak password", "Password must be at least 6 characters.");
    }
    if (role === "employer" && !form.companyName) {
      return Alert.alert("Missing details", "Please enter your company name.");
    }
    setLoading(true);
    try {
      await register({ ...form, email: form.email.trim(), role });
    } catch (e) {
      Alert.alert("Sign up failed", e.message);
    } finally {
      setLoading(false);
    }
  }

  // Staggered entrance — six rows fade+rise on mount (skipped on web/reduced).
  const reduced = useReducedMotion();
  const rows = useRef([...Array(6)].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (isWeb || reduced) { rows.forEach((v) => v.setValue(1)); return; }
    Animated.stagger(70, rows.map((v) =>
      Animated.timing(v, { toValue: 1, duration: 420, useNativeDriver: true })
    )).start();
  }, [rows, reduced]);
  const rise = (v) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  });

  const Form = (
    <View style={styles.formCard}>
      <Animated.View style={rise(rows[0])}>
        {/* Header: gradient icon box (left) + home shortcut (right) — same
            structure as the Login screen so the two pages read identically. */}
        <View style={styles.headerRow}>
          <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.iconBox}>
            <Ionicons name="person-add" size={26} color="#FFFFFF" />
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
        {!isWide && <View style={styles.mobilePill}><Text style={styles.mobilePillText}>🚀 Join 10,000+ job seekers</Text></View>}
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Join RecruitKR today</Text>
      </Animated.View>

      <Animated.View style={rise(rows[1])}>
        <Segmented
          value={role}
          onChange={setRole}
          options={[
            { key: "candidate", label: "Job Seeker", icon: "person" },
            { key: "employer", label: "Employer", icon: "business" },
          ]}
          colors={colors}
          styles={styles}
        />
      </Animated.View>

      <Animated.View style={rise(rows[2])}>
        <FloatingInput label="Full Name" icon="person-outline" value={form.name} onChangeText={set("name")} colors={colors} styles={styles} />
        {role === "employer" && (
          <FloatingInput label="Company Name" icon="business-outline" value={form.companyName} onChangeText={set("companyName")} colors={colors} styles={styles} />
        )}
        <FloatingInput label="Email" icon="mail-outline" value={form.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" colors={colors} styles={styles} />
        <FloatingInput label="Phone (optional)" icon="call-outline" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" colors={colors} styles={styles} />
        <FloatingInput label="Password" icon="lock-closed-outline" value={form.password} onChangeText={set("password")} secureTextEntry colors={colors} styles={styles} />
        <PasswordStrength password={form.password} colors={colors} styles={styles} />
      </Animated.View>

      <Animated.View style={rise(rows[3])}>
        <GradientSubmit title="Sign Up" onPress={handleRegister} loading={loading} colors={colors} styles={styles} />
      </Animated.View>

      <Animated.View style={rise(rows[4])}>
        <AuthSocials />
      </Animated.View>

      <Animated.View style={[styles.footer, rise(rows[5])]}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate("Login")}>
          <Text style={styles.link}>Log in</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? ["top", "bottom"] : ["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={[styles.root, isWide && styles.rootWide]}>
          {isWide ? <BrandPanel styles={styles} colors={colors} /> : <BrandBanner styles={styles} colors={colors} navigation={navigation} />}

          <ScrollView
            style={styles.formSide}
            contentContainerStyle={styles.formSideContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {!isWide && (
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityRole="button" accessibilityLabel="Go back">
                <Ionicons name="arrow-back" size={22} color={colors.text} />
              </TouchableOpacity>
            )}
            {Form}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---- Left branded panel (web/tablet) ---------------------------------------
function BrandPanel({ styles, colors }) {
  return (
    <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.brandPanel}>
      {/* decorative floating shapes */}
      <View style={[styles.blob, styles.blobA]} />
      <View style={[styles.blob, styles.blobB]} />
      <View style={[styles.blob, styles.blobC]} />

      <View style={styles.brandInner}>
        <Image source={require("../../assets/logo.png")} style={styles.brandLogo} tintColor="#FFFFFF" resizeMode="contain" />
        <Text style={styles.brandHeading}>Find your dream job in minutes</Text>
        <View style={styles.bullets}>
          {BULLETS.map((b) => (
            <View key={b.text} style={styles.bulletRow}>
              <View style={styles.bulletIcon}>
                <Ionicons name={b.icon} size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.bulletText}>{b.text}</Text>
            </View>
          ))}
        </View>
      </View>
    </LinearGradient>
  );
}

// ---- Compact banner (mobile) -----------------------------------------------
function BrandBanner({ styles }) {
  return (
    <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.banner}>
      <Image source={require("../../assets/logo.png")} style={styles.bannerLogo} tintColor="#FFFFFF" resizeMode="contain" />
      <Text style={styles.bannerText}>Find your dream job in minutes</Text>
    </LinearGradient>
  );
}

// ---- iOS-style segmented control with a sliding gradient thumb --------------
function Segmented({ value, onChange, options, colors, styles }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.key === value));
  const x = useRef(new Animated.Value(idx)).current;
  useEffect(() => {
    if (isWeb) { x.setValue(idx); return; }
    Animated.spring(x, { toValue: idx, useNativeDriver: true, friction: 9, tension: 120 }).start();
  }, [idx, x]);

  const pad = 4;
  const segW = w > 0 ? (w - pad * 2) / options.length : 0;
  const translateX = x.interpolate({
    inputRange: [0, Math.max(1, options.length - 1)],
    outputRange: [0, segW * (options.length - 1)],
  });

  return (
    <View style={styles.segment} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Animated.View style={[styles.segThumbWrap, { width: segW, transform: [{ translateX }] }]}>
          <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.segThumb} />
        </Animated.View>
      )}
      {options.map((o) => {
        const active = o.key === value;
        return (
          <TouchableOpacity key={o.key} style={styles.segBtn} activeOpacity={0.9} onPress={() => onChange(o.key)} accessibilityRole="button" accessibilityState={{ selected: active }}>
            <Ionicons name={o.icon} size={17} color={active ? "#FFFFFF" : colors.textMuted} />
            <Text style={[styles.segText, active && styles.segTextActive]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ---- Floating-label input ---------------------------------------------------
function FloatingInput({ label, icon, value, onChangeText, secureTextEntry, colors, styles, ...props }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const floated = focused || Boolean(value);
  const anim = useRef(new Animated.Value(floated ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: floated ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [floated, anim]);

  return (
    <View style={[styles.inputWrap, focused && styles.inputWrapFocused]}>
      <Ionicons name={icon} size={19} color={focused ? colors.primary : colors.textMuted} style={styles.inputIcon} />
      <View style={styles.inputBody}>
        <Animated.Text
          pointerEvents="none"
          style={[
            styles.floatLabel,
            {
              color: focused ? colors.primary : colors.textMuted,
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
  );
}

// ---- Password strength bar --------------------------------------------------
function scorePassword(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 6) s++;
  if (pw.length >= 10) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s; // 0..5
}
function PasswordStrength({ password, colors, styles }) {
  if (!password) return null;
  const s = scorePassword(password);
  const level = s <= 2 ? 0 : s <= 3 ? 1 : 2; // weak / medium / strong
  const meta = [
    { label: "Weak", color: colors.danger },
    { label: "Medium", color: colors.warning },
    { label: "Strong", color: colors.success },
  ][level];
  return (
    <View style={styles.strengthWrap}>
      <View style={styles.strengthBars}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.strengthBar, { backgroundColor: i <= level ? meta.color : colors.border }]} />
        ))}
      </View>
      <Text style={[styles.strengthLabel, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

// ---- Gradient submit --------------------------------------------------------
function GradientSubmit({ title, onPress, loading, colors, styles }) {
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
  root: { flex: 1 },
  rootWide: { flexDirection: "row" },

  // Left brand panel (web)
  brandPanel: { width: "42%", padding: spacing.xxl, justifyContent: "center", overflow: "hidden" },
  brandInner: { zIndex: 1 },
  brandLogo: { width: 170, height: 48, marginBottom: spacing.xl },
  brandHeading: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", lineHeight: 38, letterSpacing: -0.5, marginBottom: spacing.xl },
  bullets: { gap: spacing.md },
  bulletRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  bulletIcon: { width: 30, height: 30, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  bulletText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  blob: { position: "absolute", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.10)" },
  blobA: { width: 220, height: 220, top: -60, right: -50 },
  blobB: { width: 140, height: 140, bottom: 40, left: -40 },
  blobC: { width: 90, height: 90, bottom: -20, right: 60, backgroundColor: "rgba(255,255,255,0.08)" },

  // Mobile banner
  banner: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.lg },
  bannerLogo: { width: 40, height: 40 },
  bannerText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", flex: 1 },

  // Form side
  formSide: { flex: 1 },
  formSideContent: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  back: { alignSelf: "flex-start", width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },

  // Floating form card
  formCard: {
    width: "100%", maxWidth: 440, alignSelf: "center",
    backgroundColor: colors.surface, borderRadius: 24,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.xl + spacing.sm,
    shadowColor: "#000", shadowOffset: { width: 0, height: 20 },
    shadowOpacity: isDark ? 0.45 : 0.12, shadowRadius: 40, elevation: 12,
  },
  mobilePill: { alignSelf: "flex-start", backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, marginTop: spacing.lg },
  mobilePillText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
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
  title: { fontSize: 26, fontWeight: "800", color: colors.text, letterSpacing: -0.4, marginTop: spacing.md },
  subtitle: { fontSize: 14.5, color: colors.textMuted, marginTop: spacing.xs },

  // Segmented control
  segment: { flexDirection: "row", backgroundColor: colors.primaryLight, borderRadius: radius.pill, padding: 4, marginTop: spacing.xl, position: "relative" },
  segThumbWrap: { position: "absolute", top: 4, bottom: 4, left: 4, borderRadius: radius.pill, overflow: "hidden" },
  segThumb: { flex: 1, borderRadius: radius.pill },
  segBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 11, zIndex: 1 },
  segText: { color: colors.textMuted, fontWeight: "700", fontSize: 14 },
  segTextActive: { color: "#FFFFFF" },

  // Floating input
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
  inputIcon: { marginRight: 10 },
  inputBody: { flex: 1, position: "relative", justifyContent: "center", height: 54 },
  floatLabel: { position: "absolute", left: 0, fontWeight: "600" },
  inputField: { paddingTop: 22, paddingBottom: 4, fontSize: 15, color: colors.text },

  // Password strength
  strengthWrap: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.sm, paddingHorizontal: 2 },
  strengthBars: { flexDirection: "row", gap: 6, flex: 1 },
  strengthBar: { flex: 1, height: 5, borderRadius: 3 },
  strengthLabel: { fontSize: 12, fontWeight: "700" },

  // Submit
  submit: { height: 56, borderRadius: 30, alignItems: "center", justifyContent: "center", shadowColor: BRAND[0], shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 5 },
  submitText: { color: "#FFFFFF", fontWeight: "800", fontSize: 16, letterSpacing: 0.3 },

  footer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: spacing.xl },
  footerText: { color: colors.textMuted },
  link: { color: colors.primary, fontWeight: "800" },
});
