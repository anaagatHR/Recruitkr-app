import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { radius } from "../theme/colors";
import { useTheme } from "../context/ThemeContext";

/**
 * Small green "✓ Verified" pill shown on trusted jobs and companies.
 *
 * props:
 *   size     "sm" (default, inside dense cards) | "md" (detail headers)
 *   label    override the text (defaults to "Verified"); pass "" for icon-only
 */
export default function VerifiedBadge({ size = "sm", label = "Verified", style }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark, size), [colors, isDark, size]);
  const iconSize = size === "md" ? 14 : 11;

  return (
    <View
      style={[styles.pill, style]}
      accessibilityRole="image"
      accessibilityLabel={label ? `${label} — checked by RecruitKR` : "Verified"}
    >
      <Ionicons name="checkmark-circle" size={iconSize} color={colors.success} />
      {label ? <Text style={styles.text} numberOfLines={1}>{label}</Text> : null}
    </View>
  );
}

const makeStyles = (colors, isDark, size) =>
  StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 3,
      // Soft green wash — translucent so it reads on light and dark surfaces.
      backgroundColor: colors.success + (isDark ? "26" : "1A"),
      borderWidth: 1,
      borderColor: colors.success + (isDark ? "4D" : "33"),
      borderRadius: radius.pill,
      paddingHorizontal: size === "md" ? 8 : 6,
      paddingVertical: size === "md" ? 3 : 2,
    },
    text: {
      color: colors.success,
      fontSize: size === "md" ? 12 : 10.5,
      fontWeight: "700",
    },
  });
