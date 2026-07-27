import React, { useMemo, useCallback } from "react";
import { Modal, View, Text, StyleSheet, TouchableOpacity, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { radius, spacing } from "../../theme/colors";

// Same contact details the footer shows. Kept here so "Talk to us" opens a
// focused sheet without pulling the user into the footer.
const EMAILS = ["Careers@recruitkr.com", "Connect@recruitkr.com"];
const PHONES = [
  { label: "Recruiters / Employers", number: "+91 90019 65072" },
  { label: "Candidates / Job Seekers", number: "+91 96363 15150" },
];

/**
 * Bottom-sheet with tappable contact rows.
 *   email row  -> opens the mail app (mailto:)
 *   phone row  -> opens the dialer (tel:)
 * Linking handles both web and native; failures are swallowed so a device with
 * no mail/phone app doesn't crash the sheet.
 */
export default function ContactSheet({ visible, onClose }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const openMail = useCallback((e) => Linking.openURL(`mailto:${e}`).catch(() => {}), []);
  const openTel = useCallback(
    (p) => Linking.openURL(`tel:${p.replace(/\s/g, "")}`).catch(() => {}),
    []
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        {/* Tap outside the sheet to dismiss */}
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <Text style={styles.title}>Contact</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <Text style={styles.sub}>We'd love to hear from you.</Text>

          {/* Emails */}
          {EMAILS.map((mail) => (
            <TouchableOpacity
              key={mail}
              style={styles.row}
              onPress={() => openMail(mail)}
              accessibilityRole="link"
              accessibilityLabel={`Email ${mail}`}
            >
              <View style={styles.iconWrap}>
                <Ionicons name="mail" size={18} color={colors.primary} />
              </View>
              <Text style={styles.rowValue}>{mail}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ))}

          {/* Phones */}
          {PHONES.map(({ label, number }) => (
            <TouchableOpacity
              key={number}
              style={styles.row}
              onPress={() => openTel(number)}
              accessibilityRole="link"
              accessibilityLabel={`Call ${label}, ${number}`}
            >
              <View style={styles.iconWrap}>
                <Ionicons name="call" size={18} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={styles.rowValue}>{number}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ))}

          <View style={{ height: spacing.sm }} />
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    overlay: { flex: 1, justifyContent: "flex-end" },
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      padding: spacing.lg,
      paddingBottom: spacing.xl,
    },
    handle: {
      width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border,
      alignSelf: "center", marginBottom: spacing.md,
    },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    title: { fontSize: 22, fontWeight: "800", color: colors.text },
    sub: { fontSize: 14, color: colors.textMuted, marginTop: 2, marginBottom: spacing.md },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
      marginTop: spacing.sm,
    },
    iconWrap: {
      width: 38, height: 38, borderRadius: radius.sm,
      backgroundColor: colors.primaryLight,
      alignItems: "center", justifyContent: "center",
    },
    rowLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 1 },
    rowValue: { fontSize: 15, color: colors.text, fontWeight: "600", flexShrink: 1 },
  });
