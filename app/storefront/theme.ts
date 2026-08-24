import type { CSSProperties } from "react";

// This is the STOREFRONT design system — a separate, intentionally
// different-looking one lives at app/admin/theme.ts (dark-purple admin
// dashboard vs. this cream/gold consumer site). They share several key
// NAMES (colors.ink, colors.gold, colors.border, ...) with deliberately
// different VALUES — do not copy a component between app/storefront/ and
// app/admin/ without re-checking every color it references resolves to
// what you actually want in the new location. There's no real shared
// palette to factor out here; the overlap is coincidental key naming
// between two genuinely distinct visual systems, not duplication.
export const colors = {
  bg: "#FBF6EE",
  ink: "#2A2118",
  cream: "#FDF8F0",
  creamBg: "#F6EFE3",
  // `gold` is for backgrounds/borders/icons only — it fails WCAG AA (~2.7-2.9:1)
  // as text on any of the cream backgrounds above. Use `goldText` for gold-toned
  // text instead (4.5:1+ against bg/creamBg/cream, verified via axe-core).
  gold: "#B08D3F",
  goldText: "#7B632C",
  goldLight: "#E4C88C",
  goldPale: "#F0D9A8",
  // Also text-only — same reasoning/fix as `gold` above (was #9A7F52 at 3.53:1).
  goldMuted: "#836C46",
  border: "rgba(176,141,63,.28)",
  borderLight: "rgba(176,141,63,.18)",
  borderInput: "rgba(176,141,63,.4)",
  placeholder: "#EDE3D3",
  textMuted: "#7A6647",
  textBody: "#5B4B36",
  textBody2: "#6E5B41",
} as const;

export const serif = "var(--font-cormorant), Georgia, serif";
export const sans = "var(--font-jost), system-ui, sans-serif";

export const inputStyle: CSSProperties = {
  fontFamily: sans,
  fontSize: 14,
  padding: "15px 16px",
  border: `1px solid ${colors.borderInput}`,
  background: "transparent",
  color: colors.ink,
};

export function chipStyle(active: boolean): CSSProperties {
  return {
    fontFamily: sans,
    fontSize: 12,
    letterSpacing: ".16em",
    textTransform: "uppercase",
    padding: "14px 22px",
    cursor: "pointer",
    border: `1px solid ${active ? colors.gold : "rgba(176,141,63,.35)"}`,
    background: active ? colors.gold : "transparent",
    // cream-on-gold was 2.95:1 (fails AA); ink-on-gold is 5.06:1.
    color: active ? colors.ink : colors.textBody,
    transition: "all .25s ease",
  };
}
