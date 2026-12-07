/**
 * Design tokens. Every colour, size and radius in the app comes from here.
 *
 * Brand: navy #264A7F carries trust and structure, green marks the one main
 * action and success, amber marks "waiting". The brand green (#69A44F) and amber
 * (#E59F56) are too light for text on white, so the readable shades below are
 * used for text and buttons, and the bright ones only for small marks.
 */
export const color = {
  bg: "#F6F7F5",
  surface: "#FFFFFF",
  surfaceAlt: "#EEF1F5",
  border: "#DDE3EB",
  borderStrong: "#C5CEDA",

  text: "#1C2A3D",
  textMuted: "#5A6573",
  textFaint: "#8A94A1",
  onPrimary: "#FFFFFF",

  primary: "#264A7F",
  primaryPressed: "#1D3A64",
  primarySoft: "#E9EEF6",

  action: "#3F6B2E",
  actionPressed: "#33571F",
  actionSoft: "#EEF4EA",
  brandGreen: "#69A44F",

  pending: "#8A5A1F",
  pendingSoft: "#FBF1E6",

  danger: "#B3261E",
  dangerSoft: "#FBECEB",

  overlay: "rgba(20, 30, 45, 0.45)",
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40 };

export const radius = { sm: 8, md: 10, lg: 14, pill: 999 };

// Sizes follow the system font scale; allowFontScaling stays on everywhere.
export const type = {
  title: { fontSize: 24, lineHeight: 32, fontWeight: "700", color: color.text, letterSpacing: -0.2 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: color.text },
  subheading: { fontSize: 16, lineHeight: 22, fontWeight: "600", color: color.text },
  body: { fontSize: 16, lineHeight: 24, color: color.text },
  bodySmall: { fontSize: 14, lineHeight: 20, color: color.text },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "600", color: color.text },
  caption: { fontSize: 13, lineHeight: 18, color: color.textMuted },
};

export const hit = 48; // minimum touch target (dp)
