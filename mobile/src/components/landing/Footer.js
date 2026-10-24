import React, { useMemo, useState, useCallback, useRef, useEffect } from "react";
import {
  View, Text, StyleSheet, Image, TouchableOpacity, TextInput, Linking,
  Pressable, Animated, Easing, useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { radius, spacing } from "../../theme/colors";
import { tap } from "../../utils/haptics";
import { PRIVACY_POLICY_URL } from "../../constants/links";

/**
 * The footer is always dark, in both app themes — same idea as the resume
 * "paper" preview. So its palette is fixed here rather than read from the
 * theme, and every colour is picked to sit on FOOTER_BG.
 */
const FOOTER_BG = "#0D1117";
const ACCENT = "#7CBF52";              // logo green, brightened for a dark bg
const ACCENT_SOFT = "rgba(124,191,82,0.12)";
const TEXT = "#ECEFF3";                 // matches darkColors.text — one canonical off-white
const MUTED = "#8B949E";
const LINE = "rgba(255,255,255,0.08)";

// Below this width the link groups collapse into accordions.
const WIDE_BREAKPOINT = 768;

const LINK_GROUPS = {
  Company: ["Home", "About Us", "Goal", "Team", "Success Stories", "Blog"],
  Explore: ["Browse Jobs", "For Candidates", "For Employers", "Partners", "Internship", "FAQs"],
  Services: ["Assessment", "Training", "Contact", "Careers"],
};

/**
 * Links that leave the app entirely, opening in the browser instead of going
 * through `onLinkPress`. Admin/CRM is intentionally NOT here — it must not be
 * reachable from the public footer; access it from its own private URL.
 *
 * Linking.openURL handles both platforms on its own: react-native-web defaults
 * its target to "_blank" (so, a new tab), and native hands off to the device
 * browser. No Platform.OS branching needed — same call the socials above use.
 */
const EXTERNAL_LINKS = {};

const openExternal = (url) => Linking.openURL(url).catch(() => {});

const SOCIALS = [
  { icon: "logo-linkedin", label: "LinkedIn", url: "https://www.linkedin.com" },
  { icon: "logo-instagram", label: "Instagram", url: "https://www.instagram.com" },
  { icon: "logo-twitter", label: "X (Twitter)", url: "https://twitter.com" },
  { icon: "logo-facebook", label: "Facebook", url: "https://www.facebook.com" },
];

const CONTACTS = {
  emails: ["Careers@recruitkr.com", "Connect@recruitkr.com"],
  phones: [
    { label: "Recruiters / Employers", number: "+91 90019 65072" },
    { label: "Candidates / Job Seekers", number: "+91 96363 15150" },
  ],
};

/**
 * One link group. Narrow screens get a tap-to-toggle accordion; from
 * WIDE_BREAKPOINT up it renders as a plain always-open column.
 *
 * The animation uses Animated, not LayoutAnimation: react-native-web mocks
 * LayoutAnimation (configureNextLayoutAnimation fires its callback and does
 * nothing), so it would simply snap on web.
 */
function LinkSection({ title, links, onLinkPress, collapsible, expanded, onToggle, styles }) {
  const anim = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const [contentHeight, setContentHeight] = useState(0);

  useEffect(() => {
    if (!collapsible) return;
    Animated.timing(anim, {
      toValue: expanded ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      // height and opacity are layout props — the native driver cannot animate
      // them, and on web there is no native driver at all.
      useNativeDriver: false,
    }).start();
  }, [expanded, collapsible, anim]);

  const list = (
    <View
      // Measured at its natural height even while the wrapper clips it to 0.
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        setContentHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
      }}
    >
      {links.map((label) => {
        const externalUrl = EXTERNAL_LINKS[label];
        return (
          <Pressable
            key={label}
            onPress={() => {
              tap();
              if (externalUrl) openExternal(externalUrl);
              else onLinkPress?.();
            }}
            accessibilityRole="link"
            accessibilityHint={externalUrl ? "Opens in your browser" : undefined}
            style={styles.linkBtn}
          >
            {({ hovered, pressed }) => (
              <View style={styles.linkRow}>
                <Text style={[styles.link, (hovered || pressed) && styles.linkActive]}>{label}</Text>
                {externalUrl ? (
                  <Ionicons
                    name="open-outline"
                    size={12}
                    color={hovered || pressed ? ACCENT : MUTED}
                  />
                ) : null}
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );

  // Desktop / tablet: no toggle, nothing hidden.
  if (!collapsible) {
    return (
      <View style={styles.col}>
        <Text style={styles.colHeading}>{title}</Text>
        {list}
      </View>
    );
  }

  return (
    <View style={styles.accordion}>
      <Pressable
        onPress={() => { tap(); onToggle(); }}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${title}, ${expanded ? "collapse" : "expand"} section`}
        style={styles.accordionHead}
      >
        {({ hovered, pressed }) => (
          <>
            <Text style={[styles.colHeading, (hovered || pressed) && styles.colHeadingActive]}>
              {title}
            </Text>
            <Animated.View
              style={{
                transform: [{
                  rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }),
                }],
              }}
            >
              <Ionicons name="chevron-down" size={18} color={ACCENT} />
            </Animated.View>
          </>
        )}
      </Pressable>

      <Animated.View
        style={{
          overflow: "hidden",
          opacity: anim,
          height: anim.interpolate({ inputRange: [0, 1], outputRange: [0, contentHeight] }),
        }}
      >
        {list}
      </Animated.View>
    </View>
  );
}

// Premium multi-column footer: brand + socials, newsletter, link groups
// (accordion on mobile), clickable contacts, and a bottom legal bar.
export default function Footer({ onLinkPress }) {
  const { colors } = useTheme();
  const toast = useToast();
  const styles = useMemo(() => makeStyles(), []);
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const [email, setEmail] = useState("");
  // Which accordion is open. One at a time; null means all collapsed.
  const [openSection, setOpenSection] = useState(null);

  const openUrl = useCallback((u) => Linking.openURL(u).catch(() => {}), []);
  const openMail = useCallback((e) => Linking.openURL(`mailto:${e}`).catch(() => {}), []);
  const openTel = useCallback((p) => Linking.openURL(`tel:${p.replace(/\s/g, "")}`).catch(() => {}), []);

  const subscribe = useCallback(() => {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    tap();
    if (!ok) {
      toast.show("Enter a valid email", { type: "error" });
      return;
    }
    toast.show("Subscribed to job alerts ✓", { type: "success" });
    setEmail("");
  }, [email, toast]);

  return (
    <View style={styles.footer}>
      {/* Brand + socials */}
      <Image
        source={require("../../assets/logo.png")}
        style={styles.logo}
        tintColor="#FFFFFF"
        resizeMode="contain"
        accessibilityLabel="RecruitKR logo"
      />
      <Text style={styles.tagline}>Explore jobs with confidence.</Text>
      <Text style={styles.desc}>
        Connect directly with recruiters, track live updates, and apply for verified jobs across India.
      </Text>

      <View style={styles.socials}>
        {SOCIALS.map((s) => (
          <Pressable
            key={s.label}
            onPress={() => openUrl(s.url)}
            accessibilityRole="link"
            accessibilityLabel={s.label}
            style={({ hovered, pressed }) => [
              styles.socialBtn,
              (hovered || pressed) && styles.socialBtnActive,
            ]}
          >
            {({ hovered, pressed }) => (
              <Ionicons name={s.icon} size={18} color={hovered || pressed ? ACCENT : TEXT} />
            )}
          </Pressable>
        ))}
      </View>

      {/* Newsletter */}
      <View style={styles.newsletter}>
        <Text style={styles.newsHeading}>Subscribe to job alerts</Text>
        <View style={styles.newsRow}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Your email"
            placeholderTextColor={MUTED}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.newsInput}
            returnKeyType="send"
            onSubmitEditing={subscribe}
          />
          <TouchableOpacity onPress={subscribe} accessibilityRole="button" accessibilityLabel="Subscribe">
            <LinearGradient
              colors={[colors.primary, ACCENT]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.newsBtn}
            >
              <Ionicons name="paper-plane" size={18} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      {/* Link groups — accordions on mobile, columns on desktop */}
      <View style={[styles.groups, isWide && styles.groupsWide]}>
        {Object.entries(LINK_GROUPS).map(([title, links]) => (
          <LinkSection
            key={title}
            title={title}
            links={links}
            onLinkPress={onLinkPress}
            collapsible={!isWide}
            expanded={openSection === title}
            onToggle={() => setOpenSection((cur) => (cur === title ? null : title))}
            styles={styles}
          />
        ))}
      </View>

      {/* Contact — always visible, fenced off by its own divider */}
      <View style={styles.contactBlock}>
        <Text style={styles.colHeading}>Contact</Text>

        {CONTACTS.emails.map((mail) => (
          <Pressable
            key={mail}
            onPress={() => openMail(mail)}
            accessibilityRole="link"
            style={styles.contactRow}
          >
            {({ hovered, pressed }) => (
              <>
                <Ionicons name="mail" size={14} color={ACCENT} />
                <Text style={[styles.link, (hovered || pressed) && styles.linkActive]}>{mail}</Text>
              </>
            )}
          </Pressable>
        ))}

        {CONTACTS.phones.map(({ label, number }) => (
          <View key={number} style={styles.phoneGroup}>
            <Text style={styles.smallLabel}>{label}</Text>
            <Pressable
              onPress={() => openTel(number)}
              accessibilityRole="link"
              style={styles.contactRow}
            >
              {({ hovered, pressed }) => (
                <>
                  <Ionicons name="call" size={14} color={ACCENT} />
                  <Text style={[styles.link, (hovered || pressed) && styles.linkActive]}>{number}</Text>
                </>
              )}
            </Pressable>
          </View>
        ))}
      </View>

      {/* Bottom legal bar */}
      <View style={styles.divider} />
      <View style={[styles.bottomBar, !isWide && styles.bottomBarNarrow]}>
        <Text style={styles.copy}>© 2026 RecruitKR</Text>
        <View style={styles.legal}>
          <Pressable onPress={() => openUrl(PRIVACY_POLICY_URL)} accessibilityRole="link">
            {({ hovered, pressed }) => (
              <Text style={[styles.legalLink, (hovered || pressed) && styles.linkActive]}>
                Privacy Policy
              </Text>
            )}
          </Pressable>
          <Text style={styles.legalDot}>•</Text>
          <Pressable onPress={onLinkPress} accessibilityRole="link">
            {({ hovered, pressed }) => (
              <Text style={[styles.legalLink, (hovered || pressed) && styles.linkActive]}>Terms</Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    footer: {
      backgroundColor: FOOTER_BG,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xxl,
      paddingBottom: spacing.xl,
      marginTop: spacing.lg,
    },
    logo: { width: 160, height: 46, marginBottom: spacing.md },
    tagline: { color: TEXT, fontSize: 15, fontWeight: "700" },
    desc: { color: MUTED, fontSize: 13, lineHeight: 19, marginTop: 6 },

    socials: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
    socialBtn: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: "rgba(255,255,255,0.06)",
      borderWidth: 1,
      borderColor: LINE,
      alignItems: "center",
      justifyContent: "center",
    },
    socialBtnActive: { backgroundColor: ACCENT_SOFT, borderColor: ACCENT },

    newsletter: { marginTop: spacing.xl },
    newsHeading: { color: TEXT, fontSize: 15, fontWeight: "800", marginBottom: spacing.sm },
    newsRow: { flexDirection: "row", gap: spacing.sm },
    newsInput: {
      flex: 1,
      height: 46,
      backgroundColor: "rgba(255,255,255,0.06)",
      borderWidth: 1,
      borderColor: LINE,
      borderRadius: radius.pill,
      paddingHorizontal: spacing.lg,
      color: TEXT,
      fontSize: 14,
    },
    newsBtn: {
      width: 46,
      height: 46,
      borderRadius: radius.pill,
      alignItems: "center",
      justifyContent: "center",
    },

    // Mobile: stacked accordions. Desktop: side-by-side columns.
    groups: { marginTop: spacing.xxl },
    groupsWide: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      gap: spacing.xl,
    },
    col: { flexGrow: 1, flexBasis: 150, marginBottom: spacing.xl },

    accordion: { borderBottomWidth: 1, borderBottomColor: LINE },
    accordionHead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: spacing.md,
    },

    colHeading: {
      color: ACCENT,
      fontSize: 14,
      fontWeight: "800",
      letterSpacing: 0.3,
      marginBottom: spacing.sm,
    },
    colHeadingActive: { color: "#9BD474" },

    linkBtn: { paddingVertical: 6 },
    linkRow: { flexDirection: "row", alignItems: "center", gap: 5 },
    link: { color: MUTED, fontSize: 13.5 },
    linkActive: { color: ACCENT },

    // Contact — separated from the link groups by its own rule.
    contactBlock: {
      marginTop: spacing.xl,
      paddingTop: spacing.xl,
      borderTopWidth: 1,
      borderTopColor: LINE,
    },
    contactRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 5 },
    phoneGroup: { marginTop: spacing.md },
    smallLabel: {
      color: MUTED,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 0.6,
      marginBottom: 2,
    },

    divider: { height: 1, backgroundColor: LINE, marginTop: spacing.xl },
    bottomBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: spacing.lg,
    },
    bottomBarNarrow: { flexDirection: "column", alignItems: "flex-start", gap: spacing.sm },
    copy: { color: MUTED, fontSize: 12 },
    legal: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    legalLink: { color: MUTED, fontSize: 12, fontWeight: "600" },
    legalDot: { color: "#3D444D", fontSize: 12 },
  });
