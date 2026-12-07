import React, { useEffect, useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { useToast } from "../state/toast";
import { clean } from "../lib/format";
import { Button, Card, Chip, Divider, Field, Gap, ProgressBar, Screen, Sheet, T, TopBar } from "../ui/kit";
import ResumeBox from "../ui/ResumeBox";
import { color, space } from "../ui/theme";
import { PRIVACY_URL } from "./auth";
import { profile as profileApi } from "../api";

const SUPPORT_PHONE = "+919636315150";

export function ProfileScreen({ navigation }) {
  const { t, lang, toggle } = useT();
  const { profile, completion, logout, refreshProfile } = useSession();
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    const unsub = navigation.addListener("focus", () => refreshProfile());
    return unsub;
  }, [navigation, refreshProfile]);

  const score = completion?.score ?? 0;
  const missing = completion?.missingRequired || [];
  const prefs = profile?.preferences || {};
  const details = [
    [t("auth.mobile"), profile?.phone],
    [t("auth.email"), profile?.email],
    [t("edit.city"), profile?.city],
    [t("edit.qualification"), profile?.highestQualification],
    [t("edit.experience"), profile?.experienceStatus === "experienced" ? t("edit.experienced") : profile?.experienceStatus === "fresher" ? t("edit.fresher") : ""],
    [t("edit.skills"), (profile?.skills || []).join(", ")],
    [t("edit.preferredRole"), prefs.preferredRole],
    [t("edit.preferredLocation"), prefs.preferredLocation],
  ];

  function confirmLogout() {
    Alert.alert(t("profile.logout"), "", [
      { text: t("profile.cancel"), style: "cancel" },
      { text: t("profile.logout"), onPress: logout },
    ]);
  }

  return (
    <Screen>
      <Gap h={space.sm} />
      <T v="title">{clean(profile?.fullName) || t("profile.title")}</T>
      {profile?.email ? <T v="bodySmall" style={{ color: color.textMuted }}>{profile.email}</T> : null}

      <T v="heading" style={styles.section}>{t("resume.title")}</T>
      <ResumeBox />

      <Card style={{ marginTop: space.xl }}>
        <T v="label">{t("profile.strength", { n: score })}</T>
        <Gap h={space.sm} />
        <ProgressBar value={score / 100} tone={missing.length ? color.pending : color.action} />
        {missing.length ? (
          <>
            <T v="bodySmall" style={{ color: color.textMuted, marginTop: space.md }}>{t("profile.strengthBody")}</T>
            {missing.map((m) => (
              <Pressable key={m.key} onPress={() => navigation.navigate("EditProfile")} style={styles.missingRow} accessibilityRole="button">
                <Ionicons name="add-circle-outline" size={20} color={color.primary} />
                <T v="body" style={{ marginLeft: space.sm, color: color.primary, flex: 1 }}>{m.label}</T>
              </Pressable>
            ))}
          </>
        ) : completion ? (
          <T v="bodySmall" style={{ color: color.action, marginTop: space.md }}>{t("profile.ready")}</T>
        ) : null}
      </Card>

      <View style={[styles.sectionRow]}>
        <T v="heading" style={{ flex: 1 }}>{t("profile.details")}</T>
        <Button title={t("profile.edit")} kind="quiet" small icon="create-outline" onPress={() => navigation.navigate("EditProfile")} />
      </View>
      <Card style={{ paddingVertical: space.xs }}>
        {details.map(([k, v], i) => (
          <View key={k}>
            {i ? <Divider /> : null}
            <View style={styles.detailRow}>
              <T v="caption">{k}</T>
              <T v="body" style={!clean(v) ? { color: color.textFaint } : null}>{clean(v) || t("profile.notSet")}</T>
            </View>
          </View>
        ))}
      </Card>

      <Gap h={space.x3} />
      <Card style={{ paddingVertical: 0, paddingHorizontal: 0, overflow: "hidden" }}>
        <Row icon="language-outline" label={t("profile.language")} value={lang === "en" ? "English" : "हिंदी"} onPress={toggle} />
        <Divider inset={36} />
        <Row icon="call-outline" label={t("profile.help")} onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)} />
        <Divider inset={36} />
        <Row icon="shield-checkmark-outline" label={t("profile.privacy")} onPress={() => Linking.openURL(PRIVACY_URL)} external />
        <Divider inset={36} />
        <Row icon="log-out-outline" label={t("profile.logout")} onPress={confirmLogout} />
      </Card>
      <Gap h={space.lg} />
      <Button title={t("profile.delete")} kind="danger" small onPress={() => setDeleteOpen(true)} style={{ alignSelf: "flex-start" }} />

      <DeleteSheet visible={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </Screen>
  );
}

function Row({ icon, label, value, onPress, external }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.surfaceAlt }]} accessibilityRole="button">
      <Ionicons name={icon} size={20} color={color.primary} style={{ width: 36 }} />
      <T v="body" style={{ flex: 1 }}>{label}</T>
      {value ? <T v="bodySmall" style={{ color: color.textMuted, marginRight: space.sm }}>{value}</T> : null}
      <Ionicons name={external ? "open-outline" : "chevron-forward"} size={18} color={color.textFaint} />
    </Pressable>
  );
}

function DeleteSheet({ visible, onClose }) {
  const { t } = useT();
  const toast = useToast();
  const { deleteAccount } = useSession();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await deleteAccount(password);
      toast(t("profile.deleted"));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={t("profile.deleteTitle")}>
      <T v="body" style={{ marginBottom: space.lg }}>{t("profile.deleteBody")}</T>
      <Field label={t("profile.deletePassword")} value={password} onChangeText={setPassword} secure />
      {error ? <T v="bodySmall" style={{ color: color.danger, marginBottom: space.md }}>{error}</T> : null}
      <Button title={t("profile.deleteConfirm")} kind="danger" onPress={confirm} loading={busy} />
      <Gap h={space.sm} />
      <Button title={t("profile.cancel")} kind="quiet" onPress={onClose} />
      <Gap h={space.lg} />
    </Sheet>
  );
}

/* --------------------------------------------------------- edit details */

const QUALIFICATIONS = ["10th", "12th", "ITI", "Diploma", "Graduate", "Post Graduate"];
const WORK_MODES = ["On-site", "Hybrid", "Remote"];

const toMMYYYY = (ym) => (/^\d{4}-\d{2}$/.test(ym || "") ? `${ym.slice(5)}/${ym.slice(0, 4)}` : "");
const toYM = (mmyyyy) => {
  const m = String(mmyyyy).trim().match(/^(0?[1-9]|1[0-2])\s*\/\s*(\d{4})$/);
  return m ? `${m[2]}-${m[1].padStart(2, "0")}` : null;
};

export function EditProfileScreen({ navigation }) {
  const { t } = useT();
  const toast = useToast();
  const { profile, refreshProfile } = useSession();
  const p = profile || {};
  const firstJob = (p.experience || [])[0] || {};
  const [f, setF] = useState({
    fullName: p.fullName || "",
    mobile: (p.phone || "").replace(/\D/g, "").slice(-10),
    city: p.city || "",
    highestQualification: p.highestQualification || "",
    experienceStatus: p.experienceStatus || "",
    company: firstJob.company || "",
    role: firstJob.role || "",
    started: toMMYYYY(firstJob.startDate),
    skills: (p.skills || []).join(", "),
    preferredRole: p.preferences?.preferredRole || "",
    preferredLocation: p.preferences?.preferredLocation || "",
    workModes: p.preferences?.workModes || [],
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));

  async function save() {
    const e = {};
    if (f.fullName.trim().length < 2) e.fullName = t("err.name");
    if (f.mobile && !/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = t("err.mobile");
    const started = f.started ? toYM(f.started) : "";
    if (f.experienceStatus === "experienced" && f.started && !started) e.started = t("edit.badDate");
    setErrors(e);
    if (Object.keys(e).length) return;

    const skills = [...new Set(f.skills.split(",").map((s) => s.trim()).filter((s) => s.length > 1))].slice(0, 60);
    const preferences = {};
    if (f.preferredRole.trim().length >= 2) preferences.preferredRole = f.preferredRole.trim();
    if (f.preferredLocation.trim().length >= 2) preferences.preferredLocation = f.preferredLocation.trim();
    if (f.workModes.length) preferences.workModes = f.workModes;

    const patch = { fullName: f.fullName.trim(), skills };
    if (f.mobile) patch.mobile = f.mobile;
    if (f.city.trim()) patch.city = f.city.trim();
    if (f.highestQualification.trim().length >= 2) patch.highestQualification = f.highestQualification.trim();
    if (f.experienceStatus) patch.experienceStatus = f.experienceStatus;
    if (f.experienceStatus === "experienced" && (f.company.trim() || f.role.trim())) {
      const rest = (p.experience || []).slice(1).map(({ company, role, startDate, endDate, current }) => ({ company, role, startDate, endDate, current }));
      patch.experience = [{ company: f.company.trim(), role: f.role.trim(), startDate: started || "", current: true }, ...rest];
    }
    if (Object.keys(preferences).length) patch.preferences = { ...(p.preferences || {}), ...preferences };

    setBusy(true);
    setError("");
    try {
      await profileApi.update(patch);
      await refreshProfile();
      toast(t("edit.saved"));
      navigation.goBack();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const toggleMode = (m) => set("workModes")(f.workModes.includes(m) ? f.workModes.filter((x) => x !== m) : [...f.workModes, m]);

  return (
    <Screen footer={<Button title={t("edit.save")} onPress={save} loading={busy} />}>
      <TopBar title={t("edit.title")} onBack={() => navigation.goBack()} />
      <Field label={t("auth.fullName")} value={f.fullName} onChangeText={set("fullName")} error={errors.fullName} />
      <Field label={t("auth.mobile")} value={f.mobile} onChangeText={(v) => set("mobile")(v.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" maxLength={10} error={errors.mobile} />
      <Field label={t("edit.city")} value={f.city} onChangeText={set("city")} />

      <T v="label" style={styles.groupLabel}>{t("edit.qualification")}</T>
      <View style={styles.chips}>
        {QUALIFICATIONS.map((q) => (
          <Chip key={q} label={q} selected={f.highestQualification === q} onPress={() => set("highestQualification")(q)} />
        ))}
      </View>
      {!QUALIFICATIONS.includes(f.highestQualification) && f.highestQualification ? (
        <Field value={f.highestQualification} onChangeText={set("highestQualification")} />
      ) : null}

      <T v="label" style={styles.groupLabel}>{t("edit.experience")}</T>
      <View style={styles.chips}>
        <Chip label={t("edit.fresher")} selected={f.experienceStatus === "fresher"} onPress={() => set("experienceStatus")("fresher")} />
        <Chip label={t("edit.experienced")} selected={f.experienceStatus === "experienced"} onPress={() => set("experienceStatus")("experienced")} />
      </View>
      {f.experienceStatus === "experienced" ? (
        <>
          <Field label={t("edit.company")} value={f.company} onChangeText={set("company")} />
          <Field label={t("edit.role")} value={f.role} onChangeText={set("role")} />
          <Field label={t("edit.started")} hint={t("edit.startedHint")} value={f.started} onChangeText={set("started")} keyboardType="numbers-and-punctuation" maxLength={7} error={errors.started} />
        </>
      ) : null}

      <Gap h={space.sm} />
      <Field label={t("edit.skills")} hint={t("edit.skillsHint")} value={f.skills} onChangeText={set("skills")} />
      <Field label={t("edit.preferredRole")} value={f.preferredRole} onChangeText={set("preferredRole")} />
      <Field label={t("edit.preferredLocation")} value={f.preferredLocation} onChangeText={set("preferredLocation")} />

      <T v="label" style={styles.groupLabel}>{t("edit.workMode")}</T>
      <View style={styles.chips}>
        {WORK_MODES.map((m) => (
          <Chip key={m} label={m} selected={f.workModes.includes(m)} onPress={() => toggleMode(m)} />
        ))}
      </View>
      {error ? <T v="bodySmall" style={{ color: color.danger, marginTop: space.md }}>{error}</T> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.xxl, marginBottom: space.sm },
  sectionRow: { flexDirection: "row", alignItems: "center", marginTop: space.xxl, marginBottom: space.xs },
  missingRow: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  detailRow: { paddingVertical: space.md },
  row: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingHorizontal: space.lg },
  groupLabel: { marginBottom: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", marginBottom: space.md },
});
