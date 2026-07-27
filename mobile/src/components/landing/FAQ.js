import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, Animated, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { spacing, radius, shadow } from "../../theme/colors";
import { tap } from "../../utils/haptics";

const isWeb = Platform.OS === "web";

const FAQS = [
  {
    q: "Is RecruitKR free to use?",
    a: "Yes — creating an account, searching, and applying to jobs is completely free for candidates. You only ever share your profile with employers you choose to apply to.",
  },
  {
    q: "How are jobs verified?",
    a: "Every employer completes a company profile before posting. Listings from approved employers carry a green ✓ Verified badge, so you can trust that the role and the company are genuine.",
  },
  {
    q: "How do I apply for a job?",
    a: "Open any job and tap Easy Apply. Your saved profile and resume are attached in one step — no long forms. You can then track each application's status right inside the app.",
  },
  {
    q: "Can employers post jobs for free?",
    a: "Employers can post their first roles for free and start receiving relevant applicants immediately. Paid plans add featured placement and advanced candidate filtering.",
  },
];

/**
 * One expandable FAQ row. Height is measured once (hidden) so the open/close can
 * animate smoothly from 0 → content height, matching the Footer accordion.
 */
function FaqItem({ q, a, expanded, onToggle }) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  const reduced = useReducedMotion();
  // Init to the current expanded state so the first render already matches.
  const anim = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const [h, setH] = useState(0);

  // Drive the animation from `expanded` (not from the press handler) so that when
  // opening one row closes another in this single-open accordion, the row being
  // closed animates too — even though its own header was never tapped.
  useEffect(() => {
    const to = expanded ? 1 : 0;
    if (reduced) { anim.setValue(to); return; }
    Animated.timing(anim, {
      toValue: to,
      duration: 240,
      // height/opacity are layout props → cannot use the native driver.
      useNativeDriver: false,
    }).start();
  }, [expanded, anim, reduced]);

  const toggle = useCallback(() => {
    tap();
    onToggle();
  }, [onToggle]);

  return (
    <View style={styles.item}>
      <Pressable
        onPress={toggle}
        style={styles.head}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${q}, ${expanded ? "collapse" : "expand"} answer`}
      >
        <Text style={styles.q}>{q}</Text>
        <Animated.View
          style={{
            transform: [{ rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }],
          }}
        >
          <Ionicons name="chevron-down" size={18} color={colors.primary} />
        </Animated.View>
      </Pressable>

      {/* Hidden measuring copy: lays out the answer once to learn its height. */}
      {h === 0 && (
        <View
          style={styles.measure}
          pointerEvents="none"
          onLayout={(e) => setH(e.nativeEvent.layout.height)}
        >
          <Text style={styles.a}>{a}</Text>
        </View>
      )}

      <Animated.View
        style={{
          overflow: "hidden",
          opacity: anim,
          height: h ? anim.interpolate({ inputRange: [0, 1], outputRange: [0, h] }) : 0,
        }}
      >
        <Text style={styles.a}>{a}</Text>
      </Animated.View>
    </View>
  );
}

export default function FAQ() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);
  // Single-open accordion; null = all collapsed.
  const [open, setOpen] = useState(0);

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Frequently asked questions</Text>
      <View style={styles.card}>
        {FAQS.map((f, i) => (
          <FaqItem
            key={f.q}
            q={f.q}
            a={f.a}
            expanded={open === i}
            onToggle={() => setOpen((cur) => (cur === i ? null : i))}
          />
        ))}
      </View>
    </View>
  );
}

const makeStyles = (colors, isDark) =>
  StyleSheet.create({
    wrap: { marginTop: spacing.xxl, marginHorizontal: spacing.lg },
    heading: { color: colors.text, fontSize: 18, fontWeight: "800", marginBottom: spacing.md },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.lg,
      ...(isWeb ? null : shadow(isDark)),
    },
    item: { borderBottomWidth: 1, borderBottomColor: colors.border },
    head: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      paddingVertical: spacing.lg,
    },
    q: { flex: 1, color: colors.text, fontSize: 15, fontWeight: "700" },
    a: { color: colors.textMuted, fontSize: 14, lineHeight: 20, paddingBottom: spacing.lg },
    // Off-screen measuring copy — never visible, never blocks touches.
    measure: { position: "absolute", left: 0, right: 0, opacity: 0, zIndex: -1 },
  });
