import { SUBS } from "./data";
import { colors, font } from "./theme";
import type { AdminPage } from "./types";

interface HeaderProps {
  page: AdminPage;
  adminName: string;
  onSignOut: () => void;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

export function Header({ page, adminName, onSignOut, onToggleSidebar, sidebarOpen }: HeaderProps) {
  return (
    <header
      className="wx-admin-header"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 30,
        padding: "20px 34px",
        background: "#fff",
        borderBottom: `1px solid ${colors.border}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <button
          className="wx-admin-sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle menu"
          aria-expanded={sidebarOpen}
          style={{
            border: `1px solid ${colors.borderInput}`,
            background: "transparent",
            color: colors.ink,
            width: 44,
            height: 44,
            fontSize: 18,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          ☰
        </button>
        <div>
          <h1 style={{ margin: 0, fontFamily: font, fontSize: 28, lineHeight: 1.1, fontWeight: 400 }}>{page}</h1>
          <div style={{ fontSize: 12, color: colors.textMuted, letterSpacing: ".06em", marginTop: 2 }}>{SUBS[page]}</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            paddingLeft: 14,
          }}
        >
          <span
            style={{
              display: "grid",
              placeItems: "center",
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: colors.ink,
              color: colors.goldLight,
              fontSize: 13,
            }}
          >
            {adminName.charAt(0).toUpperCase()}
          </span>
          <span style={{ fontSize: 13 }}>{adminName}</span>
        </div>
        <button
          onClick={onSignOut}
          style={{
            padding: "12px 22px",
            border: `1px solid ${colors.borderInput}`,
            background: "transparent",
            color: colors.textBody,
            fontFamily: font,
            fontSize: 11,
            letterSpacing: ".2em",
            textTransform: "uppercase",
            cursor: "pointer",
            minHeight: 44,
          }}
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
