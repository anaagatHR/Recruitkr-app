import React, { useMemo, useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Animated,
  Easing,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Button from "../../components/Button";
import JobCard from "../../components/JobCard";
import JobCardSkeleton from "../../components/JobCardSkeleton";
import Testimonials from "../../components/landing/Testimonials";
import FAQ from "../../components/landing/FAQ";
import { isVerified } from "../../utils/verified";
import HeroBackground from "../../components/landing/HeroBackground";
import GradientButton from "../../components/landing/GradientButton";
import Badge from "../../components/landing/Badge";
import QuickFilters from "../../components/landing/QuickFilters";
import SearchCard from "../../components/landing/SearchCard";
import StepTracker from "../../components/landing/StepTracker";
import ContactSheet from "../../components/landing/ContactSheet";
import Footer from "../../components/landing/Footer";
import BackToTop from "../../components/landing/BackToTop";
import { useLang } from "../../i18n/LanguageContext";
import { useTheme } from "../../context/ThemeContext";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { cssLoop } from "../../utils/webAnim";
import { spacing, radius, shadow } from "../../theme/colors";
import { jobsApi, companiesApi } from "../../api";

// Defined locally (not imported) so the Marquee never depends on another
// module resolving — Platform.OS is always available from react-native.
const isWeb = Platform.OS === "web";

// Build marker — lets us confirm the browser is running the LATEST bundle
// vs a stale cached one.
console.log("[RecruitKR] welcome build = web-slide-v10 (CSS marquee on web)");

// Mirrors the recruitkr.com landing, mobile-first:
// hero → search → stats → categories (slider) → latest jobs (slider) →
// companies (auto-marquee) → footer. Job/company data is public (no auth);
// tapping anything that needs an account routes to Register.

const CATEGORIES = [
  { key: "corporate", label: "Corporate Jobs", count: "120+", icon: "business" },
  { key: "wfh", label: "Work From Home", count: "80+", icon: "home" },
  { key: "freelance", label: "Freelance", count: "60+", icon: "laptop" },
  { key: "internship", label: "Internship", count: "40+", icon: "school" },
  { key: "gig", label: "Gig / Part-time", count: "40+", icon: "time" },
  { key: "other", label: "Other", count: "40+", icon: "grid" },
];

const STATS = [
  { value: "500+", label: "Active jobs", icon: "briefcase" },
  { value: "200+", label: "Companies", icon: "business" },
  { value: "10K+", label: "Candidates", icon: "people" },
];

// Fixed brand gradient (blue → green) — reads the same in light and dark.
const CTA_GRADIENT = ["#3d6bae", "#7cbf52"];

// Fallback cards used ONLY in development (__DEV__) when the API returns nothing —
// e.g. the free server is cold. Lets the layout/filters be tested without a live
// backend. Production users never see these; they get the real "waking up" note.
const MOCK_JOBS = [
  { _id: "mock1", title: "Frontend Developer", company: "TechNova", location: "Jaipur", jobType: "full-time", category: "IT", salaryMin: 600000, salaryMax: 900000, skills: ["React", "JavaScript"], createdAt: new Date().toISOString() },
  { _id: "mock2", title: "Data Entry Executive", company: "InfoDesk", location: "Remote", jobType: "remote", category: "IT", salaryMin: 240000, salaryMax: 300000, skills: ["Excel", "Typing"], createdAt: new Date().toISOString() },
  { _id: "mock3", title: "Marketing Intern", company: "BrandLoop", location: "Delhi", jobType: "internship", category: "Marketing", salaryMin: 120000, salaryMax: 180000, skills: ["Social Media"], createdAt: new Date().toISOString() },
  { _id: "mock4", title: "UI/UX Designer", company: "PixelForge", location: "Bengaluru", jobType: "freelance", category: "Design", salaryMin: 500000, salaryMax: 800000, skills: ["Figma"], createdAt: new Date().toISOString() },
  { _id: "mock5", title: "Delivery Partner", company: "QuickShip", location: "Mumbai", jobType: "part-time", category: "Logistics", salaryMin: 180000, salaryMax: 240000, skills: ["Driving"], createdAt: new Date().toISOString() },
  { _id: "mock6", title: "Backend Engineer", company: "CloudCore", location: "Pune", jobType: "full-time", category: "IT", salaryMin: 900000, salaryMax: 1400000, skills: ["Node.js", "MongoDB"], createdAt: new Date().toISOString() },
];

/* Auto-sliding row.
   Web and native need DIFFERENT drivers, not one shared path. react-native-web
   ignores `useNativeDriver`, so an Animated.loop here runs on the main JS
   thread via requestAnimationFrame. Three of these marquees looping at once
   starves every touch handler in the app — and because a native-stack keeps
   pushed-under screens mounted, it kept starving the Login/Register screens
   layered on top of this one (button presses simply never ran).
   So: CSS keyframes on web (GPU-composited, off the JS thread), native driver
   on native. Same split HeroBackground and SearchCard already use. */
function Marquee({ children, speed = 40 }) {
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();

  useEffect(() => {
    if (isWeb || reduced || !w) return;
    x.setValue(0);
    const anim = Animated.loop(
      Animated.timing(x, {
        toValue: -w,
        duration: (w / speed) * 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [w, speed, x, reduced]);

  // The web equivalent: one CSS animation, no per-frame JS work.
  const webStyle =
    isWeb && w && !reduced
      ? cssLoop(
          {
            "0%": { transform: [{ translateX: 0 }] },
            "100%": { transform: [{ translateX: -w }] },
          },
          w / speed
        )
      : null;

  return (
    <View style={{ overflow: "hidden", width: "100%", maxWidth: "100%" }}>
      <Animated.View
        style={[
          { flexDirection: "row", alignSelf: "flex-start" },
          !isWeb && { transform: [{ translateX: x }] },
          webStyle,
        ]}
      >
        <View
          style={{ flexDirection: "row" }}
          // Ignore sub-pixel layout jitter: on web a fractional width can
          // otherwise ping-pong setW -> re-render -> onLayout forever.
          onLayout={(e) => {
            const next = e.nativeEvent.layout.width;
            setW((prev) => (Math.abs(prev - next) > 1 ? next : prev));
          }}
        >
          {children}
        </View>
        <View style={{ flexDirection: "row" }}>{children}</View>
      </Animated.View>
    </View>
  );
}

// White pill button for the gradient CTA — high contrast, with press-scale.
function CtaButton({ title, onPress, styles }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => { if (isWeb) return; Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start(); };
  return (
    <Animated.View style={{ transform: [{ scale }], marginTop: spacing.lg, alignSelf: "stretch" }}>
      <Pressable
        onPress={onPress}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        style={styles.ctaBtn}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        <Text style={styles.ctaBtnText}>{title}</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function WelcomeScreen({ navigation }) {
  const { t } = useLang();
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false); // fetch failed (usually cold start)

  // Hero controls: quick-filter chips + search box filter the Latest jobs list.
  const [quickFilter, setQuickFilter] = useState(null);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  // Hero entrance (fade + slide up), reduce-motion aware.
  const reduced = useReducedMotion();
  const heroIn = useRef(new Animated.Value(0)).current;

  // Back-to-top button visibility, driven by scroll offset.
  const scrollRef = useRef(null);
  const [showTop, setShowTop] = useState(false);
  const scrollToTop = useCallback(
    () => scrollRef.current?.scrollTo({ y: 0, animated: true }),
    []
  );

  // "Explore jobs" / "See all" scroll down to the Latest Jobs section instead of
  // bouncing to signup — there is no public job-list screen before login, and
  // the jobs are already shown right here. The section records its own Y offset.
  const latestJobsY = useRef(0);
  // Bottom CTA fades + scales up the first time it scrolls into view.
  const ctaY = useRef(0);
  const ctaShown = useRef(false);
  const ctaAnim = useRef(new Animated.Value(0)).current;
  const revealCta = useCallback(() => {
    if (ctaShown.current) return;
    ctaShown.current = true;
    if (isWeb || reduced) { ctaAnim.setValue(1); return; }
    Animated.spring(ctaAnim, { toValue: 1, useNativeDriver: true, friction: 7, tension: 60 }).start();
  }, [ctaAnim, reduced]);
  // Brief glow/scale pulse on the "Latest jobs" heading after we scroll to it.
  const headingPulse = useRef(new Animated.Value(0)).current;
  const scrollToLatestJobs = useCallback(() => {
    scrollRef.current?.scrollTo({ y: Math.max(0, latestJobsY.current - 12), animated: true });
    headingPulse.setValue(0);
    Animated.sequence([
      Animated.timing(headingPulse, { toValue: 1, duration: 300, useNativeDriver: false }),
      Animated.timing(headingPulse, { toValue: 0, duration: 700, useNativeDriver: false }),
    ]).start();
  }, [headingPulse]);

  // Companies don't depend on the filter — fetch them once.
  useEffect(() => {
    let alive = true;
    companiesApi
      .list()
      .then((cRes) => alive && setCompanies((cRes?.companies || []).slice(0, 12)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Jobs are re-fetched whenever the chip changes, so the filter runs against
  // the whole database rather than the 12 newest rows we happen to be holding.
  // Filtering client-side made rarer types (remote, freelance) look broken:
  // they exist, but none of them were recent enough to be in that slice.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const params = { sort: "newest", limit: 12 };
        if (quickFilter) params.jobType = quickFilter;
        const jRes = await jobsApi.list(params);
        if (alive) { setJobs((jRes?.jobs || []).slice(0, 12)); setError(false); }
      } catch {
        // Free server may be waking up — flag it so we can show a clear note (and
        // fall back to mock cards in dev). The landing still looks complete.
        if (alive) { setJobs([]); setError(true); }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [quickFilter]);

  useEffect(() => {
    if (reduced || isWeb) {
      heroIn.setValue(1); // no JS-driven entrance on web
      return;
    }
    Animated.timing(heroIn, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, [reduced, heroIn]);

  // Web / reduced-motion get no scroll-in animation — show the CTA up front so
  // it's never stuck invisible if the user doesn't scroll.
  useEffect(() => { if (isWeb || reduced) revealCta(); }, [revealCta]);

  // Real API jobs when we have them; in development fall back to mock cards
  // (filtered locally by the active chip) so the layout is testable offline.
  const baseJobs = useMemo(() => {
    if (jobs.length) return jobs;
    if (__DEV__) return quickFilter ? MOCK_JOBS.filter((j) => j.jobType === quickFilter) : MOCK_JOBS;
    return [];
  }, [jobs, quickFilter]);

  // The chip filter is applied server-side (see the fetch effect above), so all
  // that is left here is the free-text search over what came back.
  const filteredJobs = useMemo(() => {
    const q = submittedQuery.trim().toLowerCase();
    if (!q) return baseJobs;
    return baseJobs.filter(
      (j) =>
        (j.title || "").toLowerCase().includes(q) ||
        (j.company || "").toLowerCase().includes(q) ||
        (j.skills || []).join(" ").toLowerCase().includes(q)
    );
  }, [baseJobs, submittedQuery]);

  // The "Trusted by" carousel must never be empty — otherwise the whole section
  // vanishes when the companies API is cold. Prefer the real companies list;
  // fall back to the unique companies from the jobs we already have (real when
  // live, mock in dev); and as a last resort a small curated set of names.
  const displayCompanies = useMemo(() => {
    if (companies.length) return companies;
    const seen = new Set();
    const fromJobs = [];
    for (const j of baseJobs) {
      const nm = j.company;
      if (nm && !seen.has(nm)) { seen.add(nm); fromJobs.push({ name: nm }); }
    }
    if (fromJobs.length) return fromJobs;
    return ["TechNova", "InfoDesk", "BrandLoop", "PixelForge", "CloudCore", "QuickShip"].map((name) => ({ name }));
  }, [companies, baseJobs]);

  const goRegister = useCallback(() => navigation.navigate("Register"), [navigation]);
  const goLogin = useCallback(() => navigation.navigate("Login"), [navigation]);

  // "Talk to us" opens a contact sheet (tappable email/phone) rather than login.
  const [showContact, setShowContact] = useState(false);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement } = e.nativeEvent;
          setShowTop(contentOffset.y > 500);
          // Reveal the CTA once its top enters the lower part of the viewport.
          if (contentOffset.y + layoutMeasurement.height > ctaY.current + 60) revealCta();
        }}
      >
        {/* Top bar: logo + theme toggle + login */}
        <View style={styles.topBar}>
          <Image source={require("../../assets/logo.png")} style={styles.logo} resizeMode="contain" />
          <View style={styles.topRight}>
            <TouchableOpacity onPress={toggleTheme} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={isDark ? "Switch to light theme" : "Switch to dark theme"}>
              <Ionicons name={isDark ? "sunny" : "moon"} size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={goLogin} style={styles.loginLink} accessibilityRole="button" accessibilityLabel="Log in">
              <Text style={styles.loginLinkText}>Log in</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={goRegister} style={styles.signupLink} accessibilityRole="button" accessibilityLabel="Sign up">
              <Text style={styles.signupLinkText}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <HeroBackground />
          <Animated.View
            style={{
              zIndex: 1,
              opacity: heroIn,
              transform: [
                { translateY: heroIn.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
              ],
            }}
          >
            <Badge icon="sparkles" label="Explore jobs with confidence" />

            <Text style={styles.heroTitle}>
              Find your{"\n"}
              <Text style={styles.heroTitleAccent}>dream job</Text> today
            </Text>
            <Text style={styles.heroSub}>
              Connect directly with recruiters, track live updates, and apply for verified jobs — all in one place.
            </Text>

            <View style={styles.heroActions}>
              <GradientButton title="Explore jobs" onPress={scrollToLatestJobs} style={{ flex: 1 }} />
              <Button title="Talk to us" variant="outline" onPress={() => setShowContact(true)} style={styles.heroBtn} />
            </View>

            {/* Quick-filter chips (filter the Latest jobs list) */}
            <View style={{ marginTop: spacing.md }}>
              <QuickFilters value={quickFilter} onChange={setQuickFilter} />
            </View>

            {/* Floating search + stat counters */}
            <View style={{ marginTop: spacing.lg }}>
              <SearchCard
                query={query}
                onChangeText={setQuery}
                onSearch={() => setSubmittedQuery(query)}
                stats={[
                  { value: "500+", label: "Jobs" },
                  { value: `${companies.length || 200}+`, label: "Companies" },
                  { value: "24/7", label: "Support" },
                ]}
              />
            </View>

            {/* Journey step tracker */}
            <StepTracker active={0} />
          </Animated.View>
        </View>

        {/* Categories — auto sliding */}
        <Text style={styles.sectionTitle}>Browse by category</Text>
        <View style={{ marginTop: spacing.md }}>
          <Marquee speed={45}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity key={c.key} style={styles.catCard} activeOpacity={0.85} onPress={goRegister}>
                <View style={styles.catIcon}>
                  <Ionicons name={c.icon} size={22} color={colors.primary} />
                </View>
                <Text style={styles.catLabel}>{c.label}</Text>
                <Text style={styles.catCount}>{c.count} jobs</Text>
              </TouchableOpacity>
            ))}
          </Marquee>
        </View>

        {/* Latest jobs — auto sliding, newest first */}
        <View
          style={styles.rowHeader}
          onLayout={(e) => { latestJobsY.current = e.nativeEvent.layout.y; }}
        >
          <Animated.Text
            style={[
              styles.sectionTitle,
              {
                color: headingPulse.interpolate({ inputRange: [0, 1], outputRange: [colors.text, colors.primary] }),
                transform: [{ scale: headingPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
              },
            ]}
          >
            Latest jobs
          </Animated.Text>
          <TouchableOpacity onPress={goRegister}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        {loading ? (
          // Shimmering placeholders (not a bare spinner) so the row keeps its
          // shape while the newest jobs load. Horizontal, mirroring the marquee.
          <ScrollView
            horizontal
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: spacing.md }}
            accessibilityLabel="Loading jobs"
          >
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.jobSlide}>
                <JobCardSkeleton />
              </View>
            ))}
          </ScrollView>
        ) : filteredJobs.length > 0 ? (
          <View style={{ marginTop: spacing.md }}>
            <Marquee speed={55}>
              {filteredJobs.map((job, i) => (
                <View key={job._id} style={styles.jobSlide}>
                  <JobCard job={job} index={i} showSave={false} onPress={goRegister} flat={isWeb} />
                </View>
              ))}
            </Marquee>
          </View>
        ) : error ? (
          <Text style={styles.noJobs}>Server is waking up — jobs will load in a few seconds. Pull to refresh.</Text>
        ) : (
          <Text style={styles.noJobs}>No jobs match this filter — try another.</Text>
        )}

        {/* Stats (below latest jobs) */}
        <View style={styles.stats}>
          {STATS.map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Ionicons name={s.icon} size={20} color={colors.accent} />
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Trusted by — auto-scrolling logo carousel of hiring companies.
            Always rendered: displayCompanies falls back to job companies / a
            curated set, so the carousel never disappears on a cold API. */}
        <Text style={styles.sectionTitle}>Trusted by leading companies</Text>
        <Text style={styles.sectionSub}>Hundreds of verified employers are hiring on RecruitKR right now.</Text>
        <View style={{ marginTop: spacing.md }}>
          <Marquee speed={45}>
            {displayCompanies.map((c, i) => (
              <View key={`${c.name}-${i}`} style={styles.compChip}>
                <View style={styles.compLogo}>
                  <Text style={styles.compLogoText}>{(c.name || "?").charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.compName} numberOfLines={1}>
                  {c.name}
                </Text>
                {isVerified(c) ? (
                  <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                ) : null}
              </View>
            ))}
          </Marquee>
        </View>

        {/* Testimonials — social proof */}
        <Testimonials />

        {/* FAQ accordion */}
        <FAQ />

        {/* Bottom CTA — gradient card, fades + scales in on scroll */}
        <Animated.View
          onLayout={(e) => { ctaY.current = e.nativeEvent.layout.y; }}
          style={[
            styles.ctaWrap,
            { opacity: ctaAnim, transform: [{ scale: ctaAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] },
          ]}
        >
          <LinearGradient colors={CTA_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ctaCard}>
            {/* decorative blobs + floating icons */}
            <View style={[styles.ctaBlob, styles.ctaBlobA]} />
            <View style={[styles.ctaBlob, styles.ctaBlobB]} />
            <Ionicons name="briefcase" size={22} color="rgba(255,255,255,0.18)" style={styles.floatIcon1} />
            <Ionicons name="checkmark-circle" size={26} color="rgba(255,255,255,0.16)" style={styles.floatIcon2} />
            <Ionicons name="rocket" size={20} color="rgba(255,255,255,0.18)" style={styles.floatIcon3} />

            <Text style={styles.ctaTitle}>Ready to find your dream job? 🚀</Text>
            <Text style={styles.ctaSub}>Create a free account and start applying in minutes.</Text>

            <CtaButton title={t("getStarted")} onPress={goRegister} styles={styles} />

            <TouchableOpacity onPress={goLogin} style={{ marginTop: spacing.md }}>
              <Text style={styles.ctaLogin}>{t("haveAccount")}</Text>
            </TouchableOpacity>

            {/* trust / social proof */}
            <View style={styles.trustRow}>
              <View style={styles.trustItem}>
                <Ionicons name="star" size={14} color={colors.warning} />
                <Text style={styles.trustText}>4.8/5 rated</Text>
              </View>
              <View style={styles.trustDivider} />
              <View style={styles.trustItem}>
                <Ionicons name="people" size={14} color="#FFFFFF" />
                <Text style={styles.trustText}>10,000+ placements</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Footer */}
        <Footer onLinkPress={goRegister} />
      </ScrollView>

      {/* Floating back-to-top */}
      <BackToTop visible={showTop} onPress={scrollToTop} />

      {/* Contact sheet — opened by "Talk to us" */}
      <ContactSheet visible={showContact} onClose={() => setShowContact(false)} />
    </SafeAreaView>
  );
}

const makeStyles = (colors, isDark) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background, overflow: "hidden" },
    scroll: { paddingBottom: 0 },

    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md,
    },
    logo: { width: 138, height: 40, flexShrink: 1 },
    topRight: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
    iconBtn: {
      width: 38,
      height: 38,
      borderRadius: radius.pill,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    // Log in is a quiet ghost link; Sign up is the primary filled pill next to
    // it. Keeping Log in text-only saves the width the extra button needs so the
    // header still fits on narrow screens.
    loginLink: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 8,
    },
    loginLinkText: { color: colors.primary, fontWeight: "700", fontSize: 14 },
    signupLink: {
      paddingHorizontal: spacing.md,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    signupLinkText: { color: colors.white, fontWeight: "700", fontSize: 14 },

    hero: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
      overflow: "hidden",
    },
    heroTitle: {
      color: colors.text,
      fontSize: 38,
      fontWeight: "800",
      lineHeight: 44,
      letterSpacing: -0.5,
      marginTop: spacing.md,
    },
    heroTitleAccent: { color: colors.accent },
    heroSub: { color: colors.textMuted, fontSize: 15, lineHeight: 21, marginTop: spacing.sm },
    // flexWrap lets the two CTAs stack instead of clipping when the row is too
    // narrow to hold both button labels side by side.
    heroActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.lg },
    heroBtn: { flex: 1 },
    noJobs: {
      color: colors.textMuted,
      fontSize: 14,
      marginHorizontal: spacing.lg,
      marginTop: spacing.lg,
    },

    stats: {
      flexDirection: "row",
      gap: spacing.md,
      marginTop: spacing.xl,
      paddingHorizontal: spacing.lg,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: spacing.lg,
      alignItems: "center",
      gap: 4,
      ...shadow(isDark),
    },
    statValue: { color: colors.primary, fontSize: 20, fontWeight: "800" },
    statLabel: { color: colors.textMuted, fontSize: 11.5, textAlign: "center" },

    sectionTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "800",
      marginTop: spacing.xl,
      marginHorizontal: spacing.lg,
    },
    sectionSub: {
      color: colors.textMuted,
      fontSize: 13.5,
      lineHeight: 19,
      marginHorizontal: spacing.lg,
      marginTop: 4,
    },
    hList: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingTop: spacing.md },

    catCard: {
      width: 150,
      marginLeft: spacing.lg,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      // No shadow on web — this card lives in a moving marquee (see JobCard note).
      ...(isWeb ? null : shadow(isDark)),
    },
    catIcon: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: spacing.sm,
    },
    catLabel: { color: colors.text, fontSize: 15, fontWeight: "700" },
    catCount: { color: colors.accent, fontSize: 12, fontWeight: "700", marginTop: 2 },

    rowHeader: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      marginRight: spacing.lg,
    },
    seeAll: { color: colors.primary, fontWeight: "700", fontSize: 14, marginTop: spacing.xl },
    jobSlide: { width: 300, marginLeft: spacing.lg },

    loadingBox: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.sm },
    loadingText: { color: colors.textMuted, fontSize: 13 },

    compChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 10,
      paddingHorizontal: spacing.lg,
      marginRight: spacing.md,
    },
    compLogo: {
      width: 32,
      height: 32,
      borderRadius: radius.pill,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    compLogoText: { color: colors.primary, fontWeight: "800", fontSize: 15 },
    compName: { color: colors.text, fontWeight: "700", fontSize: 14, maxWidth: 160 },

    // Wrapper carries the drop shadow; the card clips its gradient + blobs.
    ctaWrap: {
      margin: spacing.lg, marginTop: spacing.xxl, borderRadius: 26,
      shadowColor: "#3d6bae", shadowOffset: { width: 0, height: 16 },
      shadowOpacity: 0.25, shadowRadius: 40, elevation: 10,
    },
    ctaCard: {
      borderRadius: 26, paddingVertical: 52, paddingHorizontal: spacing.xl,
      alignItems: "center", overflow: "hidden",
    },
    ctaBlob: { position: "absolute", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.12)" },
    ctaBlobA: { width: 180, height: 180, top: -70, right: -50 },
    ctaBlobB: { width: 120, height: 120, bottom: -50, left: -30 },
    floatIcon1: { position: "absolute", top: 22, left: 22 },
    floatIcon2: { position: "absolute", top: 38, right: 28 },
    floatIcon3: { position: "absolute", bottom: 26, right: 40 },
    ctaTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "800", textAlign: "center", letterSpacing: -0.4 },
    ctaSub: { color: "rgba(255,255,255,0.9)", fontSize: 14.5, textAlign: "center", marginTop: spacing.sm, lineHeight: 20 },
    ctaBtn: {
      backgroundColor: "#FFFFFF", height: 56, borderRadius: 30,
      alignItems: "center", justifyContent: "center", paddingHorizontal: 40,
    },
    ctaBtnText: { color: colors.primary, fontWeight: "800", fontSize: 16 },
    ctaLogin: { color: "#FFFFFF", fontWeight: "700", fontSize: 14, textDecorationLine: "underline" },
    trustRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: spacing.md, marginTop: spacing.xl },
    trustItem: { flexDirection: "row", alignItems: "center", gap: 5 },
    trustText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "700" },
    trustDivider: { width: 1, height: 16, backgroundColor: "rgba(255,255,255,0.4)" },

    footer: {
      backgroundColor: colors.primaryDark,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xxl,
      paddingBottom: spacing.xl,
      marginTop: spacing.lg,
    },
    footerLogo: { width: 160, height: 46, marginBottom: spacing.lg, tintColor: "#FFFFFF" },
    footerCol: { marginBottom: spacing.xl },
    footerHeading: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginBottom: spacing.md },
    footerLinks: { gap: spacing.sm },
    footerLinkBtn: { paddingVertical: 3 },
    footerLink: { color: "#C7D2E4", fontSize: 14 },
    footerContact: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 4 },
    footerSmall: { color: "#8FA1BE", fontSize: 12, fontWeight: "700", marginTop: spacing.md, marginBottom: 2 },
    footerCopy: {
      color: "#8FA1BE",
      fontSize: 12,
      textAlign: "center",
      marginTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: "rgba(255,255,255,0.12)",
      paddingTop: spacing.lg,
    },
  });
