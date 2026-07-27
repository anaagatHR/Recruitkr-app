import React, { useRef, useEffect, useMemo } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { radius, spacing } from "../theme/colors";
import { useTheme } from "../context/ThemeContext";
import { isWeb, cssLoop } from "../utils/webAnim";

// CSS shimmer for web (runs off the JS thread, like JobCardSkeleton).
const WEB_SHIMMER = cssLoop(
  { "0%": { opacity: 0.4 }, "50%": { opacity: 0.8 }, "100%": { opacity: 0.4 } },
  1.4
);

// Shimmering placeholder for a company row, shown while the list loads.
export default function CompanyCardSkeleton() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isWeb) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const opacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.8] });
  const pulse = isWeb ? WEB_SHIMMER : { opacity };

  return (
    <View style={styles.card}>
      <Animated.View style={[styles.logo, pulse]} />
      <View style={{ flex: 1, gap: 8 }}>
        <Animated.View style={[styles.bar, { width: "55%", height: 14 }, pulse]} />
        <Animated.View style={[styles.bar, { width: "80%", height: 11 }, pulse]} />
      </View>
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    card: {
      flexDirection: "row", alignItems: "center", gap: spacing.md,
      backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg,
      marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border,
    },
    logo: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.border },
    bar: { backgroundColor: colors.border, borderRadius: 6 },
  });
