import type { CSSProperties } from "react";

export const colors = {
  bg: "#FBF6EE",
  ink: "#2A2118",
  cream: "#FDF8F0",
  creamBg: "#F6EFE3",
  gold: "#B08D3F",
  goldLight: "#E4C88C",
  goldPale: "#F0D9A8",
  goldMuted: "#9A7F52",
  border: "rgba(176,141,63,.28)",
  borderLight: "rgba(176,141,63,.18)",
  borderInput: "rgba(176,141,63,.4)",
  placeholder: "#EDE3D3",
  textMuted: "#7A6647",
  textMuted2: "#8B7757",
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
    color: active ? colors.cream : colors.textBody,
    transition: "all .25s ease",
  };
}
