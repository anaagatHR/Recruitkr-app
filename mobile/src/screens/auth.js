import React, { useRef, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { auth } from "../api";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { Button, Field, Gap, Screen, T, TopBar } from "../ui/kit";
import ResumeBox from "../ui/ResumeBox";
import { color, hit, space } from "../ui/theme";

export const PRIVACY_URL = "https://www.recruitkr.com/privacy-policy";
export const OS_URL = "https://recruitkr-business-os.vercel.app";
const logo = require("../assets/logo.png");

/** Staff link: the RecruitKr OS app (scheme rkos) if installed, else the OS in the browser. */
function openTeamLogs() {
  if (Platform.OS === "web") return Linking.openURL(OS_URL);
  Linking.openURL("rkos://").catch(() => Linking.openURL(OS_URL).catch(() => {}));
}

function LangSwitch() {
  const { t, toggle } = useT();
  return (
    <Pressable onPress={toggle} style={styles.lang} accessibilityRole="button" hitSlop={8}>
      <Ionicons name="language-outline" size={18} color={color.primary} />
      <T v="label" style={{ color: color.primary, marginLeft: 6 }}>{t("lang.toggle")}</T>
    </Pressable>
  );
}

export function WelcomeScreen({ navigation }) {
  const { t } = useT();
  const points = [
    ["wallet-outline", t("welcome.point1")],
    ["shield-checkmark-outline", t("welcome.point2")],
    ["chatbubbles-outline", t("welcome.point3")],
  ];
  return (
    <Screen
      footer={
        <>
          <Button title={t("welcome.create")} onPress={() => navigation.navigate("Register")} />
          <Gap h={space.sm} />
          <Button title={t("welcome.login")} kind="quiet" onPress={() => navigation.navigate("Login")} />
          <Pressable onPress={openTeamLogs} accessibilityRole="link" style={styles.teamLogs}>
            <T v="caption">{t("welcome.teamLogs")}</T>
          </Pressable>
        </>
      }
    >
      <View style={styles.welcomeTop}>
        <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel="RecruitKr" />
        <LangSwitch />
      </View>
      <View style={{ flex: 1, justifyContent: "center", paddingVertical: space.x3 }}>
        <T v="title" style={{ fontSize: 28, lineHeight: 36 }}>{t("welcome.title")}</T>
        <Gap h={space.md} />
        <T v="body" style={{ color: color.textMuted }}>{t("welcome.body")}</T>
        <Gap h={space.x3} />
        {points.map(([icon, text]) => (
          <View key={icon} style={styles.point}>
            <Ionicons name={icon} size={22} color={color.primary} />
            <T v="body" style={{ marginLeft: space.md, flex: 1 }}>{text}</T>
          </View>
        ))}
      </View>
    </Screen>
  );
}

/** "or" + Continue with Google. Not on web: the recruitkr:// redirect only reaches the installed app. */
function GoogleSignIn() {
  const { t } = useT();
  const { loginWithGoogle } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  if (Platform.OS === "web") return null;

  async function start() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      await loginWithGoogle();
    } catch (e) {
      setError(e.oauth === "role_client" ? t("auth.googleEmployer") : e.oauth ? t("auth.googleFailed") : e.message);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <View style={styles.or}>
        <View style={styles.orLine} />
        <T v="caption" style={{ marginHorizontal: space.md }}>{t("auth.or")}</T>
        <View style={styles.orLine} />
      </View>
      <Button title={t("auth.google")} kind="secondary" icon="logo-google" onPress={start} loading={busy} />
      {error ? <T v="bodySmall" style={[styles.error, { marginTop: space.sm }]} accessibilityLiveRegion="polite">{error}</T> : null}
    </>
  );
}

const isEmail = (v) => /^\S+@\S+\.\S+$/.test(v.trim());

export function LoginScreen({ navigation }) {
  const { t } = useT();
  const { login } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const passRef = useRef(null);

  async function submit() {
    setError("");
    setNotice("");
    if (!isEmail(email)) return setError(t("err.email"));
    if (!password) return setError(t("err.password"));
    setBusy(true);
    try {
      await login(email, password);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  async function forgot() {
    setError("");
    if (!isEmail(email)) return setNotice(t("auth.forgotNeedEmail"));
    await auth.forgotPassword(email.trim().toLowerCase()).catch(() => {});
    setNotice(t("auth.forgotSent", { email: email.trim() }));
  }

  return (
    <Screen
      footer={<Button title={t("auth.login")} onPress={submit} loading={busy} />}
    >
      <TopBar title="" onBack={() => navigation.goBack()} right={<LangSwitch />} />
      <T v="title">{t("auth.loginTitle")}</T>
      <Gap h={space.sm} />
      <T v="bodySmall" style={{ color: color.textMuted }}>{t("auth.loginBody")}</T>
      <Gap h={space.xxl} />
      <Field
        label={t("auth.email")}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passRef.current?.focus()}
      />
      <Field
        label={t("auth.password")}
        value={password}
        onChangeText={setPassword}
        secure
        autoComplete="password"
        textContentType="password"
        inputRef={passRef}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error ? <T v="bodySmall" style={styles.error} accessibilityLiveRegion="polite">{error}</T> : null}
      {notice ? <T v="bodySmall" style={styles.notice}>{notice}</T> : null}
      <Button title={t("auth.forgot")} kind="quiet" small onPress={forgot} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} />
      <GoogleSignIn />
      <Gap h={space.lg} />
      <Button title={t("auth.noAccount")} kind="quiet" small onPress={() => navigation.replace("Register")} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} />
    </Screen>
  );
}

export function RegisterScreen({ navigation }) {
  const { t } = useT();
  const { register } = useSession();
  const [form, setForm] = useState({ fullName: "", mobile: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: k === "mobile" ? v.replace(/\D/g, "").slice(-10) : v }));
  const refs = { mobile: useRef(null), email: useRef(null), password: useRef(null) };

  async function submit() {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = t("err.name");
    if (!/^[6-9]\d{9}$/.test(form.mobile)) next.mobile = t("err.mobile");
    if (!isEmail(form.email)) next.email = t("err.email");
    if (form.password.length < 8) next.password = t("err.password");
    setErrors(next);
    setError("");
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await register({ ...form, fullName: form.fullName.trim() });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Screen footer={<Button title={t("auth.register")} onPress={submit} loading={busy} />}>
      <TopBar title="" onBack={() => navigation.goBack()} right={<LangSwitch />} />
      <T v="title">{t("auth.registerTitle")}</T>
      <Gap h={space.sm} />
      <T v="bodySmall" style={{ color: color.textMuted }}>{t("auth.registerBody")}</T>
      <Gap h={space.xxl} />
      <Field
        label={t("auth.fullName")}
        value={form.fullName}
        onChangeText={set("fullName")}
        autoComplete="name"
        textContentType="name"
        error={errors.fullName}
        returnKeyType="next"
        onSubmitEditing={() => refs.mobile.current?.focus()}
      />
      <Field
        label={t("auth.mobile")}
        hint={t("auth.mobileHint")}
        value={form.mobile}
        onChangeText={set("mobile")}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={10}
        error={errors.mobile}
        inputRef={refs.mobile}
        returnKeyType="next"
        onSubmitEditing={() => refs.email.current?.focus()}
      />
      <Field
        label={t("auth.email")}
        value={form.email}
        onChangeText={set("email")}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={errors.email}
        inputRef={refs.email}
        returnKeyType="next"
        onSubmitEditing={() => refs.password.current?.focus()}
      />
      <Field
        label={t("auth.password")}
        hint={t("auth.passwordHint")}
        value={form.password}
        onChangeText={set("password")}
        secure
        autoComplete="password-new"
        error={errors.password}
        inputRef={refs.password}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error ? <T v="bodySmall" style={styles.error} accessibilityLiveRegion="polite">{error}</T> : null}
      <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} accessibilityRole="link">
        <T v="caption">{t("auth.terms")}</T>
      </Pressable>
      <GoogleSignIn />
      <Gap h={space.lg} />
      <Button title={t("auth.haveAccount")} kind="quiet" small onPress={() => navigation.replace("Login")} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} />
    </Screen>
  );
}

/** Shown once, right after sign-up: the single most useful next step. */
export function ResumeOnboardingScreen() {
  const { t } = useT();
  const { resume, finishOnboarding } = useSession();
  return (
    <Screen
      footer={
        resume ? (
          <Button title={t("resume.continue")} onPress={finishOnboarding} />
        ) : (
          <Button title={t("resume.skip")} kind="quiet" onPress={finishOnboarding} />
        )
      }
    >
      <Gap h={space.x4} />
      <T v="title">{t("resume.onboardTitle")}</T>
      <Gap h={space.sm} />
      <T v="body" style={{ color: color.textMuted }}>{t("resume.onboardBody")}</T>
      <Gap h={space.xxl} />
      <ResumeBox />
    </Screen>
  );
}

const styles = StyleSheet.create({
  welcomeTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: space.lg },
  logo: { width: 150, height: 44 },
  lang: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingHorizontal: space.sm },
  point: { flexDirection: "row", alignItems: "center", paddingVertical: space.sm },
  teamLogs: { alignSelf: "center", minHeight: hit, justifyContent: "center", paddingHorizontal: space.md },
  error: { color: color.danger, marginBottom: space.md },
  notice: { color: color.primary, marginBottom: space.md },
  or: { flexDirection: "row", alignItems: "center", marginVertical: space.lg },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: color.border },
});
