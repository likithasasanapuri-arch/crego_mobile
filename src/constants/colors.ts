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

// ---------------------------------------------------------------------------
// Dashboard-specific mapping.
// The dashboard components (ported from the web MUI version) reference a
// finer-grained set of keys — success/danger fills, border tones, a full
// gray ramp for card borders and muted text, etc. — than the base palette
// above provides. Everything that HAS an equivalent in `colors` is mapped
// straight through; everything marked "extension" below is NOT in your
// palette and is a Tailwind-style stand-in. Swap those for real brand
// values whenever you have them (most likely: a dedicated error/red and a
// full neutral/gray ramp).
// ---------------------------------------------------------------------------
export const COLORS = {
    // Brand
    primary: colors.primaryPurple,
    primaryDark: colors.primaryPurpleDark,
    indigo: colors.indigo,
    indigoDark: colors.indigoDark,
    blue: colors.blue,
    sky: colors.sky,
    teal: colors.teal,

    // Positive / receive semantics (checklist complete, receivables, accept button)
    green: colors.success,
    darkGreen: colors.primaryPurple, // primary CTA buttons (Collect/Give Cheque, View All FIRMS)
    darkerGreen: colors.primaryPurpleDark, // CTA hover/pressed state

    // Negative / payables semantics — extension, not in your palette yet
    red: "#EF4444", // Tailwind red-500 — swap for a brand error color if you add one
    redDark: "#DC2626",

    // Info / preview actions
    info: colors.blue,
    infoBorder: colors.sky,
    infoBg: "#EFF6FF", // extension — light blue tint, no equivalent in palette

    // Attention / notification banner + pending status
    orange: colors.warning,
    orangeDark: "#D97706", // extension — darker warning tone for hover states
    amber: colors.warning,

    // Neutral ramp — extension where the palette only has single tones
    slate50: colors.slateBg,
    slate100: colors.borderLight,
    slate200: colors.border,
    slate300: "#CBD5E1", // extension
    slate400: "#94A3B8", // extension
    slate500: colors.textMuted,
    slate700: colors.textBody,
    slate900: colors.textDark,

    // Status fills
    successBg: colors.successBgLight,
    successBorder: colors.successBg,
    warnBg: "#FFFBEB", // extension
    warnBorder: "#FDE68A", // extension
    dangerBg: "#FEF2F2", // extension
    dangerBorder: "#FEE2E2", // extension

    // Notification banner (reuses warning tones rather than a separate orange fill)
    bannerBg: "#FFFBEB",
    bannerBorder: "#FDE68A",
    bannerRowAlt: "#FFFDF5",

    // Chart series — use these instead of hardcoded hex in BarChart callers
    chartPurple: colors.chartPurple,
    chartPink: colors.chartPink,
    chartGreen: colors.chartGreen,

    white: colors.white,
    black: colors.black,
};

export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const RADIUS = { sm: 8, md: 12, lg: 16 };