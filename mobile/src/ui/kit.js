import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { color, hit, radius, space, type } from "./theme";

/* ------------------------------------------------------------------ text */

export function T({ v = "body", style, children, ...rest }) {
  return (
    <Text style={[type[v], style]} {...rest}>
      {children}
    </Text>
  );
}

/* ---------------------------------------------------------------- layout */

/** Page shell: safe area + optional scroll + standard page padding. */
export function Screen({ children, scroll = true, edges = ["top"], padded = true, footer, refreshControl }) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[padded && styles.page, { flexGrow: 1 }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, padded && styles.page]}>{children}</View>
  );
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {body}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Top bar for pushed screens: back arrow + title. */
export function TopBar({ title, onBack, right }) {
  return (
    <View style={styles.topBar}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}>
          <Ionicons name="arrow-back" size={24} color={color.text} />
        </Pressable>
      ) : (
        <View style={{ width: space.sm }} />
      )}
      <T v="heading" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </T>
      {right}
    </View>
  );
}

export function Gap({ h = space.lg }) {
  return <View style={{ height: h }} />;
}

export function Divider({ inset = 0 }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color.border, marginLeft: inset }} />;
}

/* --------------------------------------------------------------- buttons */

const BUTTON = {
  primary: { bg: color.action, pressed: color.actionPressed, fg: color.onPrimary, border: color.action },
  secondary: { bg: color.surface, pressed: color.surfaceAlt, fg: color.primary, border: color.borderStrong },
  quiet: { bg: "transparent", pressed: color.surfaceAlt, fg: color.primary, border: "transparent" },
  danger: { bg: color.surface, pressed: color.dangerSoft, fg: color.danger, border: color.borderStrong },
};

export function Button({ title, onPress, kind = "primary", icon, loading, disabled, style, small }) {
  const k = BUTTON[kind];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: pressed ? k.pressed : k.bg, borderColor: k.border },
        off && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={k.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={k.fg} style={{ marginRight: space.sm }} /> : null}
          <Text style={[type.label, { color: k.fg, fontSize: small ? 14 : 16 }]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/* ----------------------------------------------------------------- forms */

export function Field({ label, hint, error, secure, style, inputRef, ...input }) {
  const [hidden, setHidden] = useState(!!secure);
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ marginBottom: space.lg }, style]}>
      {label ? <T v="label" style={{ marginBottom: space.xs + 2 }}>{label}</T> : null}
      <View
        style={[
          styles.inputWrap,
          focused && { borderColor: color.primary },
          error && { borderColor: color.danger },
        ]}
      >
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholderTextColor={color.textFaint}
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          {...input}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={color.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <T v="caption" style={{ color: color.danger, marginTop: space.xs }}>{error}</T>
      ) : hint ? (
        <T v="caption" style={{ marginTop: space.xs }}>{hint}</T>
      ) : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, icon }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: color.primarySoft, borderColor: color.primary },
        pressed && { opacity: 0.8 },
      ]}
    >
      {selected ? <Ionicons name="checkmark" size={16} color={color.primary} style={{ marginRight: 4 }} /> : null}
      {!selected && icon ? <Ionicons name={icon} size={16} color={color.textMuted} style={{ marginRight: 4 }} /> : null}
      <Text style={[type.bodySmall, { color: selected ? color.primary : color.text, fontWeight: selected ? "600" : "400" }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/* ---------------------------------------------------------------- blocks */

export function Card({ children, style, onPress, accessibilityLabel }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: color.surfaceAlt }, style]}
    >
      {children}
    </Pressable>
  );
}

const PILL = {
  neutral: [color.surfaceAlt, color.textMuted],
  info: [color.primarySoft, color.primary],
  success: [color.actionSoft, color.action],
  pending: [color.pendingSoft, color.pending],
  danger: [color.dangerSoft, color.danger],
};

export function Pill({ label, tone = "neutral" }) {
  const [bg, fg] = PILL[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[type.caption, { color: fg, fontWeight: "600" }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, tone = color.action }) {
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <View style={[styles.bar, { width: `${pct * 100}%`, backgroundColor: tone }]} />
    </View>
  );
}

/** Empty / error states: say what happened and what to do next. */
export function StateMessage({ icon = "information-circle-outline", title, body, action, onAction, tone = "neutral" }) {
  return (
    <View style={styles.state}>
      <View style={[styles.stateIcon, tone === "danger" && { backgroundColor: color.dangerSoft }]}>
        <Ionicons name={icon} size={28} color={tone === "danger" ? color.danger : color.primary} />
      </View>
      <T v="subheading" style={{ textAlign: "center" }}>{title}</T>
      {body ? <T v="bodySmall" style={{ textAlign: "center", color: color.textMuted, marginTop: space.xs }}>{body}</T> : null}
      {action ? <Button title={action} kind="secondary" onPress={onAction} style={{ marginTop: space.lg, alignSelf: "center" }} small /> : null}
    </View>
  );
}

/** Grey placeholder rows shown while a list loads. */
export function SkeletonRows({ count = 4 }) {
  const pulse = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (Platform.OS === "web") return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View accessibilityLabel="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <Animated.View key={i} style={[styles.card, { opacity: pulse, marginBottom: space.md }]}>
          <View style={[styles.skel, { width: "60%", height: 16 }]} />
          <View style={[styles.skel, { width: "40%", marginTop: space.sm }]} />
          <View style={[styles.skel, { width: "30%", marginTop: space.sm }]} />
        </Animated.View>
      ))}
    </View>
  );
}

/* ----------------------------------------------------------------- sheet */

/** Bottom sheet for short focused tasks (apply, upload). */
export function Sheet({ visible, onClose, title, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          <View style={styles.sheetHead}>
            <T v="heading" style={{ flex: 1 }}>{title}</T>
            <Pressable onPress={onClose} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8}>
              <Ionicons name="close" size={24} color={color.textMuted} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.lg }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  page: { paddingHorizontal: space.lg, paddingBottom: space.x3 },
  footer: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: color.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border,
  },
  topBar: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingRight: space.sm, backgroundColor: color.bg },
  iconBtn: { width: hit, height: hit, alignItems: "center", justifyContent: "center" },
  button: {
    minHeight: hit,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonSmall: { minHeight: 40, paddingHorizontal: space.lg },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: color.borderStrong,
    borderRadius: radius.md,
    backgroundColor: color.surface,
  },
  input: { flex: 1, minHeight: hit, paddingHorizontal: space.md, fontSize: 16, color: color.text },
  eye: { width: hit, height: hit, alignItems: "center", justifyContent: "center" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: color.border,
    backgroundColor: color.surface,
    marginRight: space.sm,
    marginBottom: space.sm,
  },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.border,
    padding: space.lg,
  },
  pill: { alignSelf: "flex-start", paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill },
  track: { height: 8, borderRadius: 4, backgroundColor: color.surfaceAlt, overflow: "hidden" },
  bar: { height: 8, borderRadius: 4 },
  state: { alignItems: "center", paddingVertical: space.x4, paddingHorizontal: space.xxl },
  stateIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: color.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.md,
  },
  skel: { height: 12, borderRadius: 6, backgroundColor: color.surfaceAlt },
  scrim: { flex: 1, backgroundColor: color.overlay },
  sheet: {
    backgroundColor: color.surface,
    borderTopLeftRadius: radius.lg + 6,
    borderTopRightRadius: radius.lg + 6,
    maxHeight: "88%",
  },
  sheetHead: { flexDirection: "row", alignItems: "center", paddingLeft: space.lg, paddingRight: space.sm, paddingTop: space.sm },
});
