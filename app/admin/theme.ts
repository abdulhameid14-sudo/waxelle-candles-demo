import type { CSSProperties } from "react";

// This is the ADMIN design system — a separate, intentionally
// different-looking one lives at app/storefront/theme.ts (cream/gold
// consumer site vs. this dark-purple admin dashboard). See the comment
// there for why these aren't consolidated: several key NAMES overlap
// (colors.ink, colors.gold, colors.border, ...) with deliberately
// different VALUES, and there's no real shared palette underneath —
// don't copy a component between app/admin/ and app/storefront/ without
// re-checking every color it references.
export const colors = {
  bg: "#F7F3EC",
  ink: "#1E1A2E",
  cream: "#FBF8F2",
  // `gold` is for backgrounds/borders only — it fails WCAG AA (~3.1-3.3:1)
  // as text on bg/cream. Use `goldText` for gold-toned text instead
  // (4.6:1+, verified via axe-core).
  gold: "#A98442",
  goldText: "#866834",
  goldLight: "#D9C08A",
  border: "#E7E1D6",
  borderLight: "#EDE7DC",
  borderInput: "#DED7C9",
  textMuted: "#6B6577",
  // Was #7A7488 at 4.06:1 (fails AA against bg).
  textMuted2: "#706B7D",
  textBody: "#4A4459",
  textDark: "#3A3548",
  green: "#2E6F62",
  greenBg: "#E4EDEA",
  amber: "#7A6534",
  amberBg: "#F1E9DC",
  amberText: "#8A6A33",
  purple: "#4A3F6B",
  purpleBg: "#EDEAF2",
  red: "#8C3B3B",
} as const;

export const font = "Arial, Helvetica, sans-serif";

export const inputStyle: CSSProperties = {
  fontFamily: font,
  fontSize: 14,
  padding: "13px 15px",
  border: `1px solid ${colors.borderInput}`,
  background: colors.cream,
  color: colors.ink,
};

export const labelButtonStyle: CSSProperties = {
  fontFamily: font,
  fontSize: 11,
  letterSpacing: ".2em",
  textTransform: "uppercase",
  cursor: "pointer",
};

export function tabStyle(active: boolean): CSSProperties {
  return {
    fontFamily: font,
    fontSize: 11,
    letterSpacing: ".16em",
    textTransform: "uppercase",
    padding: "13px 18px",
    cursor: "pointer",
    border: `1px solid ${active ? colors.ink : colors.borderInput}`,
    background: active ? colors.ink : "transparent",
    color: active ? "#EFE3C8" : colors.textBody,
  };
}

const pillBase: CSSProperties = {
  padding: "6px 14px",
  borderRadius: 2,
  fontSize: 11,
  letterSpacing: ".14em",
  textTransform: "uppercase",
};

export const statusPill: Record<string, CSSProperties> = {
  pending: { ...pillBase, background: colors.amberBg, color: colors.amber },
  packed: { ...pillBase, background: colors.purpleBg, color: colors.purple },
  shipped: { ...pillBase, background: colors.purpleBg, color: colors.purple },
  delivered: { ...pillBase, background: colors.greenBg, color: colors.green },
  // textMuted2 is tuned to pass AA against colors.bg (4.55:1) but fails
  // against this pill's lighter borderLight background (4.17:1) — use
  // textBody here instead, which clears borderLight comfortably (7.54:1).
  cancelled: { ...pillBase, background: colors.borderLight, color: colors.textBody },
  refunded: { ...pillBase, background: colors.borderLight, color: colors.red },
};

export const segmentPill: Record<string, CSSProperties> = {
  vip: { ...pillBase, background: colors.amberBg, color: colors.amber },
  repeat: { ...pillBase, background: colors.greenBg, color: colors.green },
  new: { ...pillBase, background: colors.purpleBg, color: colors.purple },
  wholesale: { ...pillBase, background: colors.ink, color: colors.goldLight },
};

export const codePill: Record<string, CSSProperties> = {
  active: { ...pillBase, background: colors.greenBg, color: colors.green },
  expired: { ...pillBase, background: colors.borderLight, color: colors.textBody },
  disabled: { ...pillBase, background: colors.borderLight, color: colors.textBody },
  scheduled: { ...pillBase, background: colors.amberBg, color: colors.amber },
};
