import type { CSSProperties } from "react";
import { colors, sans } from "./theme";

export function SkeletonBlock({ style }: { style?: CSSProperties }) {
  return (
    <div
      style={{
        background: "linear-gradient(90deg, #EDE3D3 25%, #F3ECDF 37%, #EDE3D3 63%)",
        backgroundSize: "400% 100%",
        animation: "waxelle-shimmer 1.4s ease infinite",
        ...style,
      }}
    />
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      style={{
        padding: "16px 20px",
        border: "1px solid rgba(140,59,59,.35)",
        background: "rgba(140,59,59,.06)",
        color: "#8C3B3B",
        fontSize: 13,
        fontFamily: sans,
        lineHeight: 1.6,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        flexWrap: "wrap",
      }}
    >
      <span>{message}</span>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{ background: "none", border: "1px solid #8C3B3B", color: "#8C3B3B", padding: "6px 14px", fontSize: 12, cursor: "pointer", fontFamily: sans, flexShrink: 0 }}
        >
          Try again
        </button>
      )}
    </div>
  );
}

export const emptyNoteStyle: CSSProperties = {
  padding: "16px 20px",
  border: `1px solid ${colors.borderLight}`,
  color: colors.textMuted,
  fontSize: 13,
  fontFamily: sans,
};
