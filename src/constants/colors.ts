// Centralized color palette for the Crego app.
// Import from here instead of hardcoding hex values in components,
// so brand colors stay consistent and are easy to update in one place.

export const colors = {
  // Brand / primary
  primaryPurple: "#6D28D9",
  primaryPurpleDark: "#7C3AED",
  indigo: "#6366F1",
  indigoDark: "#4F46E5",
  blue: "#2563EB",
  sky: "#0EA5E9",
  teal: "#14B8A6",

  // Section backgrounds
  mintGreen: "#9CDBB5", // JoinCregoWorld section background
  slateBg: "#F8FAFC",
  greyBg: "#F3F4F6",

  // Text
  textDark: "#0F172A",
  textHeading: "#1E1B4B",
  textBody: "#475569",
  textMuted: "#64748B",
  textLabel: "#374151",

  // Borders / dividers
  border: "#E5E7EB",
  borderLight: "#F1F5F9",

  // Status / semantic
  success: "#10B981",
  successBg: "#D1FAE5",
  successBgLight: "#ECFDF5",
  warning: "#F5B942",

  // Chart colors
  chartPurple: "#8B93F0",
  chartPink: "#F4A3B8",
  chartGreen: "#7CD97A",

  // Neutral
  white: "#FFFFFF",
  black: "#000000",
} as const;

export type ColorKey = keyof typeof colors;