import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { jobs as jobsApi } from "../api";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { useToast } from "../state/toast";
import { firstName, jobView, timeAgo } from "../lib/format";
import { Button, Card, Divider, Field, Gap, Pill, Screen, Sheet, SkeletonRows, StateMessage, T, TopBar } from "../ui/kit";
import ResumeBox from "../ui/ResumeBox";
import { color, radius, space, type } from "../ui/theme";

/* ----------------------------------------------------------- job list */

export function JobsScreen({ navigation }) {
  const { t } = useT();
  const { profile, resume, appliedJobIds } = useSession();
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [state, setState] = useState("loading"); // loading | ready | error
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const query = useRef("");

  const load = useCallback(async (page = 1) => {
    const res = await jobsApi.list({ q: query.current, page });
    setMeta(res.meta);
    setItems((prev) => (page === 1 ? res.items : [...prev, ...res.items]));
    setState("ready");
  }, []);

  useEffect(() => {
    load().catch(() => setState("error"));
  }, [load]);

  // Search as the candidate types, without a request per keystroke.
  useEffect(() => {
    const id = setTimeout(() => {
      if (query.current === q.trim()) return;
      query.current = q.trim();
      setState("loading");
      load().catch(() => setState("error"));
    }, 400);
    return () => clearTimeout(id);
  }, [q, load]);

  async function refresh() {
    setRefreshing(true);
    await load().catch(() => setState("error"));
    setRefreshing(false);
  }

  async function more() {
    if (loadingMore || !meta.totalPages || (meta.page || 1) >= meta.totalPages) return;
    setLoadingMore(true);
    await load((meta.page || 1) + 1).catch(() => {});
    setLoadingMore(false);
  }

  const name = firstName(profile?.fullName);

  const header = (
    <View>
      <View style={styles.headRow}>
        <T v="title">{name ? t("jobs.hello", { name }) : t("jobs.title")}</T>
      </View>
      <View style={styles.search}>
        <Ionicons name="search" size={20} color={color.textMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t("jobs.search")}
          placeholderTextColor={color.textFaint}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel={t("jobs.search")}
        />
        {q ? (
          <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("jobs.clear")} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={20} color={color.textFaint} />
          </Pressable>
        ) : null}
      </View>
      {!resume ? (
        <View style={{ marginBottom: space.xl }}>
          <ResumeBox heading={t("resume.bannerTitle")} sub={t("resume.bannerBody")} />
        </View>
      ) : null}
      {state === "ready" && items.length ? (
        <T v="caption" style={{ marginBottom: space.sm }}>{t("jobs.count", { n: meta.total ?? items.length })}</T>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }} edges={["top"]}>
      <FlatList
        data={state === "ready" ? items : []}
        keyExtractor={(j) => String(j._id)}
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.x4 }}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <JobRow job={item} applied={appliedJobIds.has(String(item._id))} onPress={() => navigation.navigate("Job", { id: item._id, job: item })} />
        )}
        ItemSeparatorComponent={() => <Gap h={space.md} />}
        onEndReached={more}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[color.primary]} />}
        ListEmptyComponent={
          state === "loading" ? (
            <SkeletonRows />
          ) : state === "error" ? (
            <StateMessage icon="cloud-offline-outline" tone="danger" title={t("jobs.error")} body={t("common.offline")} action={t("jobs.retry")} onAction={refresh} />
          ) : (
            <StateMessage icon="search-outline" title={t("jobs.empty")} body={t("jobs.emptyBody")} action={q ? t("jobs.clear") : null} onAction={() => setQ("")} />
          )
        }
        ListFooterComponent={loadingMore ? <ActivityIndicator style={{ margin: space.lg }} color={color.primary} accessibilityLabel={t("jobs.loadMore")} /> : null}
      />
    </SafeAreaView>
  );
}

function JobRow({ job, applied, onPress }) {
  const { t } = useT();
  const j = jobView(job);
  const facts = [
    j.location && ["location-outline", j.location],
    j.type && ["briefcase-outline", j.type],
    j.salary && ["cash-outline", j.salary],
  ].filter(Boolean);
  return (
    <Card onPress={onPress} accessibilityLabel={[j.title, j.company, j.location].filter(Boolean).join(", ")}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ flex: 1, marginRight: space.sm }}>
          <T v="subheading" numberOfLines={2}>{j.title}</T>
          {j.company ? <T v="bodySmall" style={{ color: color.textMuted, marginTop: 2 }} numberOfLines={1}>{j.company}</T> : null}
        </View>
        {applied ? <Pill label={t("jobs.applied")} tone="success" /> : null}
      </View>
      {facts.length ? (
        <View style={styles.facts}>
          {facts.map(([icon, text]) => (
            <View key={icon} style={styles.fact}>
              <Ionicons name={icon} size={15} color={color.textMuted} />
              <T v="caption" style={{ marginLeft: 4 }} numberOfLines={1}>{text}</T>
            </View>
          ))}
        </View>
      ) : null}
      <T v="caption" style={{ marginTop: space.sm, color: color.textFaint }}>{timeAgo(j.createdAt, t)}</T>
    </Card>
  );
}

/* --------------------------------------------------------- job detail */

export function JobScreen({ route, navigation }) {
  const { t } = useT();
  const { appliedJobIds } = useSession();
  const { id } = route.params;
  const [job, setJob] = useState(route.params.job || null);
  const [state, setState] = useState(route.params.job ? "ready" : "loading");
  const [applyOpen, setApplyOpen] = useState(false);

  useEffect(() => {
    jobsApi
      .get(id)
      .then((j) => {
        setJob(j);
        setState("ready");
      })
      .catch((e) => setState((s) => (s === "ready" ? s : e.status === 404 ? "missing" : "error")));
  }, [id]);

  if (state !== "ready") {
    return (
      <Screen>
        <TopBar title="" onBack={() => navigation.goBack()} />
        {state === "loading" ? (
          <SkeletonRows count={2} />
        ) : (
          <StateMessage icon="alert-circle-outline" title={state === "missing" ? t("job.notFound") : t("jobs.error")} action={t("common.retry")} onAction={() => navigation.goBack()} />
        )}
      </Screen>
    );
  }

  const j = jobView(job);
  const applied = appliedJobIds.has(String(j.id));
  const facts = [
    ["business-outline", t("job.company"), j.company],
    ["location-outline", t("job.location"), j.location],
    ["briefcase-outline", t("job.type"), j.type],
    ["cash-outline", t("job.salary"), j.salary],
    ["time-outline", t("job.experience"), j.experience],
    ["school-outline", t("job.qualification"), j.qualification],
    ["calendar-outline", t("job.deadline"), j.deadline],
  ].filter((f) => f[2]);
  const hasDetails = j.description || j.requirements.length || j.responsibilities.length || j.skills.length;

  const ask = () => navigation.navigate("Tabs", { screen: "Messages", params: { draft: t("job.askDraft", { title: j.title }) } });

  return (
    <Screen
      footer={
        <View style={{ flexDirection: "row" }}>
          <Button title={t("job.ask")} kind="secondary" icon="chatbubble-ellipses-outline" onPress={ask} style={{ flex: 1, marginRight: space.sm }} />
          <Button
            title={applied ? t("job.applied") : j.canApply ? t("job.apply") : t("job.closed")}
            icon={applied ? "checkmark-circle" : undefined}
            disabled={applied || !j.canApply}
            onPress={() => setApplyOpen(true)}
            style={{ flex: 1 }}
          />
        </View>
      }
    >
      <TopBar title="" onBack={() => navigation.goBack()} />
      <T v="title">{j.title}</T>
      <T v="caption" style={{ marginTop: space.xs }}>{t("job.posted")} {timeAgo(j.createdAt, t)}</T>
      {facts.length ? (
        <Card style={{ marginTop: space.lg, paddingVertical: space.xs }}>
          {facts.map(([icon, label, value], i) => (
            <View key={label}>
              {i ? <Divider inset={34} /> : null}
              <View style={styles.factRow}>
                <Ionicons name={icon} size={20} color={color.primary} style={{ width: 34 }} />
                <View style={{ flex: 1 }}>
                  <T v="caption">{label}</T>
                  <T v="body">{value}</T>
                </View>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {j.description ? <Section title={t("job.about")}><T v="body">{j.description}</T></Section> : null}
      {j.responsibilities.length ? <Section title={t("job.responsibilities")}><Bullets items={j.responsibilities} /></Section> : null}
      {j.requirements.length ? <Section title={t("job.requirements")}><Bullets items={j.requirements} /></Section> : null}
      {j.skills.length ? (
        <Section title={t("job.skills")}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {j.skills.map((s) => (
              <View key={s} style={styles.skill}><T v="bodySmall">{s}</T></View>
            ))}
          </View>
        </Section>
      ) : null}
      {!hasDetails ? (
        <Card style={{ marginTop: space.xxl, backgroundColor: color.primarySoft, borderColor: color.primarySoft }}>
          <T v="bodySmall" style={{ color: color.primary }}>{t("job.noDetails")}</T>
        </Card>
      ) : null}

      <ApplySheet visible={applyOpen} job={j} onClose={() => setApplyOpen(false)} navigation={navigation} />
    </Screen>
  );
}

function Section({ title, children }) {
  return (
    <View style={{ marginTop: space.xxl }}>
      <T v="heading" style={{ marginBottom: space.sm }}>{title}</T>
      {children}
    </View>
  );
}

function Bullets({ items }) {
  return items.map((it, i) => (
    <View key={i} style={{ flexDirection: "row", marginBottom: space.xs }}>
      <T v="body" style={{ width: 18, color: color.textMuted }}>{"•"}</T>
      <T v="body" style={{ flex: 1 }}>{it}</T>
    </View>
  ));
}

/* --------------------------------------------------------------- apply */

/**
 * One sheet, three possible steps, decided by what the candidate is missing:
 *   no resume  -> upload it right here, then continue
 *   incomplete -> list exactly what's missing, link to edit
 *   ready      -> show what will be shared, optional note, send
 * "Applied" is only shown after the server confirms.
 */
function ApplySheet({ visible, job, onClose, navigation }) {
  const { t } = useT();
  const toast = useToast();
  const { profile, resume, refreshApplications, refreshProfile } = useSession();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(null);
  const keyRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setError("");
      setMissing(null);
      keyRef.current = `${job.id}-${Date.now()}`;
    }
  }, [visible, job.id]);

  async function send() {
    setBusy(true);
    setError("");
    try {
      await jobsApi.apply(job.id, note.trim(), keyRef.current);
      await refreshApplications().catch(() => {});
      onClose();
      setNote("");
      toast(t("apply.sent"));
    } catch (e) {
      if (e.code === "ALREADY_APPLIED") {
        await refreshApplications().catch(() => {});
        onClose();
      } else if (e.code === "RESUME_REQUIRED") {
        await refreshProfile();
      } else if (e.code === "PROFILE_INCOMPLETE") {
        setMissing(e.data?.missingRequired || []);
      } else {
        setError(e.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const goEdit = () => {
    onClose();
    navigation.navigate("EditProfile");
  };

  let body;
  if (!resume) {
    body = (
      <>
        <T v="body" style={{ color: color.textMuted, marginBottom: space.lg }}>{t("apply.needResumeBody")}</T>
        <ResumeBox />
        <Gap h={space.lg} />
      </>
    );
  } else if (missing) {
    body = (
      <>
        <T v="body" style={{ marginBottom: space.md }}>{t("apply.incompleteBody")}</T>
        {missing.map((m) => (
          <View key={m.key} style={styles.missingRow}>
            <Ionicons name="ellipse-outline" size={16} color={color.pending} />
            <T v="body" style={{ marginLeft: space.sm }}>{m.label}</T>
          </View>
        ))}
        <Gap h={space.lg} />
        <Button title={t("apply.completeProfile")} onPress={goEdit} />
        <Gap h={space.lg} />
      </>
    );
  } else {
    const rows = [
      [t("apply.name"), profile?.fullName],
      [t("apply.phone"), profile?.phone],
      [t("apply.email"), profile?.email],
      [t("apply.resume"), resume.fileName || "Resume.pdf"],
    ];
    body = (
      <>
        <T v="bodySmall" style={{ color: color.textMuted, marginBottom: space.sm }}>{t("apply.shared")}</T>
        <Card style={{ paddingVertical: space.sm }}>
          {rows.map(([k, v], i) => (
            <View key={k} style={[styles.shareRow, i && styles.shareRowBorder]}>
              <T v="caption" style={{ width: 72 }}>{k}</T>
              <T v="bodySmall" style={{ flex: 1, color: v ? color.text : color.danger }} numberOfLines={1}>
                {v || t("profile.notSet")}
              </T>
            </View>
          ))}
        </Card>
        {!profile?.phone ? (
          <Button title={t("apply.missingPhone")} kind="quiet" small onPress={goEdit} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} />
        ) : null}
        <Gap h={space.lg} />
        <Field label={t("apply.note")} value={note} onChangeText={setNote} placeholder={t("apply.notePlaceholder")} maxLength={300} multiline />
        <T v="caption" style={{ marginBottom: space.lg }}>{t("apply.consent")}</T>
        {error ? <T v="bodySmall" style={{ color: color.danger, marginBottom: space.md }}>{error}</T> : null}
        <Button title={t("apply.send")} onPress={send} loading={busy} />
        <Gap h={space.lg} />
      </>
    );
  }

  const title = !resume ? t("apply.needResume") : missing ? t("apply.incomplete") : t("apply.title", { title: job.title });
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {body}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: "row", alignItems: "center", marginBottom: space.lg, marginTop: space.sm },
  search: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: color.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.borderStrong,
    paddingLeft: space.md,
    marginBottom: space.lg,
  },
  searchInput: { flex: 1, minHeight: 48, paddingHorizontal: space.sm, ...type.body, lineHeight: undefined },
  clearBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  facts: { flexDirection: "row", flexWrap: "wrap", marginTop: space.sm },
  fact: { flexDirection: "row", alignItems: "center", marginRight: space.lg, marginTop: 2, maxWidth: "100%" },
  factRow: { flexDirection: "row", alignItems: "center", paddingVertical: space.md },
  skill: {
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: color.surfaceAlt,
    marginRight: space.sm,
    marginBottom: space.sm,
  },
  missingRow: { flexDirection: "row", alignItems: "center", paddingVertical: space.xs },
  shareRow: { flexDirection: "row", alignItems: "center", paddingVertical: space.sm },
  shareRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.border },
});
