import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Linking, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { clean, formatDate, normaliseStatus, STAGES, stageTone, titleCase } from "../lib/format";
import { Button, Card, Divider, Gap, Pill, Screen, SkeletonRows, StateMessage, T, TopBar } from "../ui/kit";
import { color, space } from "../ui/theme";

export function applicationView(a = {}) {
  const job = a.jobId && typeof a.jobId === "object" ? a.jobId : {};
  const snap = a.sourceJobSnapshot || {};
  return {
    id: a._id || a.id,
    title: titleCase(a.appliedFor || job.jobTitle || snap.jobTitle) || "Job application",
    company: clean(job.companyName || job.company || snap.companyName),
    status: normaliseStatus(a.status),
    statusNote: clean(a.statusNote),
    appliedAt: a.submittedAt || a.createdAt,
    timeline: Array.isArray(a.timeline) ? a.timeline : [],
    interview: a.interviewDetails || null,
  };
}

export function AppliedScreen({ navigation }) {
  const { t } = useT();
  const { applications, refreshApplications } = useSession();
  const [state, setState] = useState(applications.length ? "ready" : "loading");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => refreshApplications().then(() => setState("ready")).catch(() => setState("error")), [refreshApplications]);

  // Re-read whenever the tab is opened, so a status a recruiter just changed shows up.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const items = [...applications].sort((a, b) => new Date(b.submittedAt || b.createdAt) - new Date(a.submittedAt || a.createdAt));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }} edges={["top"]}>
      <FlatList
        data={state === "ready" ? items : []}
        keyExtractor={(a) => String(a._id)}
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.x4 }}
        ListHeaderComponent={<T v="title" style={{ marginTop: space.sm, marginBottom: space.lg }}>{t("applied.title")}</T>}
        ItemSeparatorComponent={() => <Gap h={space.md} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[color.primary]} />}
        renderItem={({ item }) => {
          const a = applicationView(item);
          return (
            <Card onPress={() => navigation.navigate("Application", { application: item })} accessibilityLabel={`${a.title}, ${t(`status.${a.status}`)}`}>
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                <View style={{ flex: 1, marginRight: space.sm }}>
                  <T v="subheading" numberOfLines={2}>{a.title}</T>
                  {a.company ? <T v="bodySmall" style={{ color: color.textMuted, marginTop: 2 }}>{a.company}</T> : null}
                </View>
                <Pill label={t(`status.${a.status}`)} tone={stageTone(a.status)} />
              </View>
              <T v="caption" style={{ marginTop: space.sm }}>{t("applied.on", { date: formatDate(a.appliedAt) })}</T>
            </Card>
          );
        }}
        ListEmptyComponent={
          state === "loading" ? (
            <SkeletonRows count={3} />
          ) : state === "error" ? (
            <StateMessage icon="cloud-offline-outline" tone="danger" title={t("applied.error")} body={t("common.offline")} action={t("common.retry")} onAction={refresh} />
          ) : (
            <StateMessage icon="document-text-outline" title={t("applied.empty")} body={t("applied.emptyBody")} action={t("applied.browse")} onAction={() => navigation.navigate("Jobs")} />
          )
        }
      />
    </SafeAreaView>
  );
}

export function ApplicationScreen({ route, navigation }) {
  const { t } = useT();
  const { applications } = useSession();
  // Prefer the freshest copy from the session (it updates live).
  const raw = applications.find((x) => String(x._id) === String(route.params.application._id)) || route.params.application;
  const a = applicationView(raw);
  const rejected = a.status === "rejected";
  const reached = STAGES.indexOf(a.status);
  const iv = a.interview || {};
  const ivRows = [
    [t("applied.when"), clean(iv.scheduledAt)],
    [t("applied.where"), clean(iv.locationText)],
    [t("applied.link"), clean(iv.meetingLink), iv.meetingLink],
    [t("applied.contact"), [clean(iv.contactPerson), clean(iv.contactPhone)].filter(Boolean).join(", "), iv.contactPhone ? `tel:${iv.contactPhone}` : null],
  ].filter((r) => r[1]);

  const ask = () => navigation.navigate("Tabs", { screen: "Messages", params: { draft: t("applied.askDraft", { title: a.title }) } });

  // Show the stages up to where the application is, plus the next one, so the
  // candidate sees progress without a wall of greyed-out future steps.
  const visible = rejected ? [] : STAGES.slice(0, Math.min(STAGES.length, reached + 2));

  return (
    <Screen footer={<Button title={t("applied.ask")} kind="secondary" icon="chatbubble-ellipses-outline" onPress={ask} />}>
      <TopBar title="" onBack={() => navigation.goBack()} />
      <T v="title">{a.title}</T>
      {a.company ? <T v="body" style={{ color: color.textMuted, marginTop: 2 }}>{a.company}</T> : null}
      <Gap h={space.md} />
      <Pill label={t(`status.${a.status}`)} tone={stageTone(a.status)} />

      <Card style={{ marginTop: space.xl, backgroundColor: color.primarySoft, borderColor: color.primarySoft }}>
        <T v="label" style={{ color: color.primary }}>{t("applied.next")}</T>
        <T v="body" style={{ marginTop: space.xs }}>{a.statusNote || t(`next.${a.status}`)}</T>
      </Card>

      {ivRows.length && (a.status === "interview" || a.status === "screening") ? (
        <>
          <T v="heading" style={{ marginTop: space.xxl, marginBottom: space.sm }}>{t("applied.interview")}</T>
          <Card style={{ paddingVertical: space.xs }}>
            {ivRows.map(([k, v, link], i) => (
              <View key={k}>
                {i ? <Divider /> : null}
                <View style={{ paddingVertical: space.md }}>
                  <T v="caption">{k}</T>
                  <T v="body" style={link ? { color: color.primary } : null} onPress={link ? () => Linking.openURL(link) : undefined}>
                    {v}
                  </T>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {!rejected ? (
        <>
          <T v="heading" style={{ marginTop: space.xxl, marginBottom: space.md }}>{t("applied.updates")}</T>
          {visible.map((stage, i) => {
            const done = i <= reached;
            const last = i === visible.length - 1;
            const entry = [...a.timeline].reverse().find((e) => normaliseStatus(e.status) === stage);
            return (
              <View key={stage} style={styles.step}>
                <View style={styles.rail}>
                  <View style={[styles.dot, done ? styles.dotDone : styles.dotTodo]}>
                    {done ? <Ionicons name="checkmark" size={12} color={color.onPrimary} /> : null}
                  </View>
                  {!last ? <View style={[styles.line, done && i < reached && { backgroundColor: color.action }]} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: space.lg, paddingLeft: space.sm }}>
                  <T v={done ? "label" : "bodySmall"} style={!done ? { color: color.textMuted } : null}>{t(`status.${stage}`)}</T>
                  {entry?.changedAt ? <T v="caption">{formatDate(entry.changedAt)}</T> : stage === "applied" ? <T v="caption">{formatDate(a.appliedAt)}</T> : null}
                </View>
              </View>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row" },
  rail: { width: 28, alignItems: "center" },
  dot: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 2 },
  dotDone: { backgroundColor: color.action },
  dotTodo: { borderWidth: 2, borderColor: color.borderStrong, backgroundColor: color.surface },
  line: { flex: 1, width: 2, backgroundColor: color.border, marginVertical: 2 },
});
