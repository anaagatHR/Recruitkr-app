import React, { useMemo, useState, useRef, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, Animated, Easing } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { radius, spacing } from "../../theme/colors";

// Horizontal journey stepper with a connecting line. `active` = the resting
// step index (0-based); the line fills up to it by default. Hovering (web) or
// touching (mobile) a step temporarily fills the line up to THAT step, then it
// eases back to `active` when the pointer leaves.
const STEPS = [
  { icon: "search", label: "Search" },
  { icon: "send", label: "Apply" },
  { icon: "chatbubbles", label: "Chat" },
  { icon: "calendar", label: "Track" },
  { icon: "trophy", label: "Hired" },
];

// The track (and therefore the fill) spans between the first and last circle
// centres, i.e. 10%..90% of the width — 80% wide.
const TRACK_SPAN = 80;
const LAST = STEPS.length - 1;

export default function StepTracker({ active = 0 }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  // Which step the pointer is on right now (null = none → fall back to `active`).
  const [hovered, setHovered] = useState(null);
  const target = hovered != null ? hovered : active;

  // 0..1 progress along the track, animated so the fill slides instead of jumping.
  const progress = useRef(new Animated.Value(active / LAST)).current;
  useEffect(() => {
    Animated.timing(progress, {
      toValue: target / LAST,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      // width is a layout prop — not native-driver-able, and there is no native
      // driver on web anyway.
      useNativeDriver: false,
    }).start();
  }, [target, progress]);

  const fillWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", `${TRACK_SPAN}%`],
  });

  return (
    <View style={styles.wrap}>
      {/* connecting line behind the circles */}
      <View style={styles.lineTrack} />
      <Animated.View style={[styles.lineFill, { width: fillWidth }]} />

      <View style={styles.row}>
        {STEPS.map((s, i) => {
          const filled = i <= target;         // this step is within the fill
          const isHovered = hovered === i;     // pointer is on this exact step
          return (
            <Pressable
              key={s.label}
              style={styles.step}
              // Web pointer:
              onHoverIn={() => setHovered(i)}
              onHoverOut={() => setHovered(null)}
              // Mobile touch:
              onPressIn={() => setHovered(i)}
              onPressOut={() => setHovered(null)}
              accessibilityRole="button"
              accessibilityLabel={`Step ${i + 1}: ${s.label}`}
            >
              <View
                style={[
                  styles.circle,
                  filled ? styles.circleActive : styles.circleIdle,
                  isHovered && styles.circleHovered,
                ]}
              >
                <Ionicons name={s.icon} size={16} color={filled ? colors.white : colors.textMuted} />
              </View>
              <Text
                style={[styles.label, filled && styles.labelActive, isHovered && styles.labelHovered]}
                numberOfLines={1}
              >
                {s.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    wrap: { marginTop: spacing.lg, justifyContent: "center" },
    lineTrack: {
      position: "absolute",
      top: 17,
      left: "10%",
      right: "10%",
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.border,
    },
    lineFill: {
      position: "absolute",
      top: 17,
      left: "10%",
      height: 3,
      borderRadius: 2,
      // The progress-fill colour — primary blue (#3d6bae in light theme).
      backgroundColor: colors.primary,
    },
    row: { flexDirection: "row", justifyContent: "space-between" },
    step: { alignItems: "center", flex: 1 },
    circle: {
      width: 36,
      height: 36,
      borderRadius: radius.pill,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
    },
    circleIdle: { backgroundColor: colors.surface, borderColor: colors.border },
    circleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    // Glow + emphasised ring on the step the pointer is over.
    circleHovered: {
      borderColor: colors.primary,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.55,
      shadowRadius: 8,
      elevation: 6,
      transform: [{ scale: 1.08 }],
    },
    label: { color: colors.textMuted, fontSize: 11, fontWeight: "600", marginTop: 5 },
    labelActive: { color: colors.text, fontWeight: "800" },
    labelHovered: { color: colors.primary },
  });
