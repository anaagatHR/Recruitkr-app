import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { useToast } from "../state/toast";
import { pickPdf } from "../lib/pickFile";
import { Button, Card, ProgressBar, T } from "./kit";
import { color, radius, space } from "./theme";

/**
 * The resume, everywhere it appears: onboarding, profile, the apply sheet and
 * the jobs banner. Four states: none, uploading (with progress), on file, and
 * failed (with the reason and a retry). `onUploaded` lets a flow continue, e.g.
 * the apply sheet moves on to the confirmation step.
 */
export default function ResumeBox({ onUploaded, compact = false, heading, sub }) {
  const { resume, uploadResume } = useSession();
  const { t } = useT();
  const toast = useToast();
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");

  async function choose() {
    setError("");
    const picked = await pickPdf();
    if (!picked) return;
    if (picked.error) {
      setError(t(picked.error));
      return;
    }
    setProgress(0);
    try {
      await uploadResume(picked.file, setProgress);
      toast(t("resume.uploaded"));
      onUploaded?.();
    } catch (e) {
      setError(t("resume.failed", { reason: e.message }));
    } finally {
      setProgress(null);
    }
  }

  const uploading = progress !== null;

  if (resume && !uploading) {
    const name = resume.fileName || "Resume.pdf";
    return (
      <Card style={compact ? styles.compact : null}>
        <View style={styles.row}>
          <View style={[styles.fileIcon, { backgroundColor: color.actionSoft }]}>
            <Ionicons name="document-text-outline" size={22} color={color.action} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="label" numberOfLines={1}>{name}</T>
            <T v="caption">
              {t("resume.onFile")}
            </T>
          </View>
        </View>
        <View style={[styles.row, { marginTop: space.md }]}>
          <Button
            title={t("resume.view")}
            kind="secondary"
            small
            icon="open-outline"
            onPress={() => Linking.openURL(resume.resumeUrl)}
            style={{ flex: 1, marginRight: space.sm }}
          />
          <Button title={t("resume.replace")} kind="secondary" small icon="swap-horizontal" onPress={choose} style={{ flex: 1 }} />
        </View>
        {error ? <T v="caption" style={styles.error}>{error}</T> : null}
      </Card>
    );
  }

  return (
    <Card style={[styles.empty, compact && styles.compact]}>
      <View style={styles.row}>
        <View style={styles.fileIcon}>
          <Ionicons name="cloud-upload-outline" size={22} color={color.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <T v={heading ? "subheading" : "label"}>
            {uploading ? t("resume.uploading", { pct: Math.round(progress * 100) }) : heading || t("resume.none")}
          </T>
          <T v="caption">{sub || t("resume.rules")}</T>
        </View>
      </View>
      {uploading ? (
        <View style={{ marginTop: space.md }}>
          <ProgressBar value={progress} />
        </View>
      ) : (
        <Button title={t("resume.choose")} icon="document-outline" onPress={choose} style={{ marginTop: space.md }} />
      )}
      {error ? <T v="caption" style={styles.error}>{error}</T> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: color.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: space.md,
  },
  empty: { borderStyle: "dashed", borderWidth: 1, borderColor: color.borderStrong },
  compact: { padding: space.md },
  error: { color: color.danger, marginTop: space.sm },
});
