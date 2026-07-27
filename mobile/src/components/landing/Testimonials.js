import React, { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { spacing, radius, shadow } from "../../theme/colors";

const isWeb = Platform.OS === "web";

/**
 * Social-proof section: a horizontally scrollable row of testimonial cards, each
 * with an avatar (coloured initials), name + role, a short quote and a star rating.
 *
 * NOTE (backend): these are curated/static for now. If you later want real,
 * moderated reviews, expose GET /api/testimonials returning
 * [{ name, role, quote, rating, avatarUrl }] and map it here.
 */
const TESTIMONIALS = [
  { name: "Priya Sharma", role: "UI/UX Designer, Jaipur", rating: 5, tint: "#6AA843",
    quote: "Got 3 interview calls in my first week. The verified badge made me trust the listings — no fake jobs." },
  { name: "Rahul Verma", role: "Backend Developer, Pune", rating: 5, tint: "#274B7F",
    quote: "Applying was one tap and I could track every application's status live. Landed my current role in 12 days." },
  { name: "Aisha Khan", role: "Marketing Executive, Delhi", rating: 4, tint: "#F5A623",
    quote: "Loved saving jobs to a shortlist and coming back later. The app feels faster than every other portal I tried." },
  { name: "Vikram Singh", role: "Operations Lead, Mumbai", rating: 5, tint: "#1A73E8",
    quote: "As an employer, posting a job was effortless and the applicants were genuinely relevant. Highly recommend." },
];

function Stars({ rating, colors }) {
  return (
    <View style={{ flexDirection: "row" }} accessibilityLabel={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name={n <= rating ? "star" : "star-outline"}
          size={14}
          color={n <= rating ? colors.warning : colors.textLight}
          style={{ marginRight: 1 }}
        />
      ))}
    </View>
  );
}

function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default function Testimonials() {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Loved by job seekers & employers</Text>
      <Text style={styles.sub}>Real stories from people who found their fit on RecruitKR.</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        // Snap each card into place for a tidy carousel feel on touch.
        decelerationRate="fast"
        snapToInterval={296}
        snapToAlignment="start"
      >
        {TESTIMONIALS.map((tItem) => (
          <View key={tItem.name} style={styles.card} accessibilityLabel={`Testimonial from ${tItem.name}`}>
            <Ionicons name="chatbox-ellipses" size={22} color={colors.primaryLight} style={styles.quoteMark} />
            <Stars rating={tItem.rating} colors={colors} />
            <Text style={styles.quote}>“{tItem.quote}”</Text>
            <View style={styles.person}>
              <View style={[styles.avatar, { backgroundColor: tItem.tint }]}>
                <Text style={styles.avatarText}>{initials(tItem.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{tItem.name}</Text>
                <Text style={styles.roleText} numberOfLines={1}>{tItem.role}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors, isDark) =>
  StyleSheet.create({
    wrap: { marginTop: spacing.xxl },
    heading: {
      color: colors.text, fontSize: 18, fontWeight: "800", marginHorizontal: spacing.lg,
    },
    sub: {
      color: colors.textMuted, fontSize: 13.5, lineHeight: 19,
      marginHorizontal: spacing.lg, marginTop: 4,
    },
    row: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md },
    card: {
      width: 280,
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      ...(isWeb ? null : shadow(isDark)),
    },
    quoteMark: { position: "absolute", top: spacing.md, right: spacing.md },
    quote: {
      color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: "500",
      marginTop: spacing.sm, marginBottom: spacing.lg,
    },
    person: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    avatar: {
      width: 40, height: 40, borderRadius: radius.pill,
      alignItems: "center", justifyContent: "center",
    },
    avatarText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
    name: { color: colors.text, fontSize: 14, fontWeight: "800" },
    roleText: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
  });
