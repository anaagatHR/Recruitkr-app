import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, Linking, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { spacing, radius } from "../theme/colors";
import { PRIVACY_POLICY_URL } from "../constants/links";

/**
 * "Privacy Policy" + "Delete account" rows, shared by the candidate and
 * employer profile screens. Google Play requires both to be reachable in-app.
 */
export default function AccountActions() {
  const { user, deleteAccount } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [deleting, setDeleting] = useState(false);

  const isEmployer = user?.role === "employer";

  function openPrivacy() {
    Linking.openURL(PRIVACY_POLICY_URL).catch(() => {});
  }

  async function doDelete() {
    setDeleting(true);
    try {
      await deleteAccount();
    } catch (e) {
      setDeleting(false);
      Alert.alert("Could not delete account", e.message || "Please try again.");
    }
  }

  function confirmDelete() {
    const what = isEmployer
      ? "your profile, your job posts, the applications received on them and your chats"
      : "your profile, resume details, job applications and chats";
    Alert.alert(
      "Delete account?",
      `This permanently deletes ${what}. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: doDelete },
      ]
    );
  }

  return (
    <View style={styles.wrap}>
      <TouchableOpacity style={styles.row} onPress={openPrivacy} accessibilityRole="link">
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
        <Text style={styles.rowText}>Privacy Policy</Text>
        <Ionicons name="open-outline" size={16} color={colors.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.row}
        onPress={confirmDelete}
        disabled={deleting}
        accessibilityRole="button"
      >
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={[styles.rowText, { color: colors.danger }]}>Delete account</Text>
        {deleting ? <ActivityIndicator size="small" color={colors.danger} /> : null}
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  wrap: {
    marginTop: spacing.lg, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden",
  },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  rowText: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.text },
});
