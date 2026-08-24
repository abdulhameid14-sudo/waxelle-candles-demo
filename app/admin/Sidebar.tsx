import Link from "next/link";
import { NAV } from "./data";
import { colors, font } from "./theme";
import type { AdminPage } from "./types";

interface SidebarProps {
  page: AdminPage;
  onNavigate: (page: AdminPage) => void;
  open: boolean;
}

export function Sidebar({ page, onNavigate, open }: SidebarProps) {
  return (
    <aside
      className={`wx-admin-sidebar${open ? " wx-open" : ""}`}
      style={{
        background: colors.ink,
        color: "rgba(251,248,242,.72)",
        padding: "26px 0",
        display: "flex",
        flexDirection: "column",
        gap: 30,
      }}
    >
      <div style={{ padding: "0 24px 22px", borderBottom: "1px solid rgba(251,248,242,.1)" }}>
        <div style={{ fontFamily: font, fontSize: 26, color: "#FBF8F2", letterSpacing: ".06em" }}>Waxelle</div>
        <div style={{ fontSize: 9, letterSpacing: ".4em", color: colors.gold, marginTop: 4 }}>ADMIN</div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {NAV.map((n) => {
          const active = n === page;
          return (
            <button
              key={n}
              onClick={() => onNavigate(n)}
              style={{
                textAlign: "left",
                fontFamily: font,
                fontSize: 13,
                letterSpacing: ".1em",
                padding: "14px 24px",
                border: "none",
                borderLeft: `2px solid ${active ? colors.gold : "transparent"}`,
                background: active ? "rgba(217,192,138,.1)" : "transparent",
                color: active ? "#FBF8F2" : "rgba(251,248,242,.62)",
                cursor: "pointer",
                minHeight: 44,
              }}
            >
              {n}
            </button>
          );
        })}
      </nav>

      <div style={{ marginTop: "auto", padding: "0 24px" }}>
        <Link
          href="/"
          style={{
            display: "block",
            marginTop: 16,
            padding: "10px 0",
            fontSize: 11,
            letterSpacing: ".2em",
            textTransform: "uppercase",
            color: "rgba(251,248,242,.55)",
          }}
        >
          &#8592; View storefront
        </Link>
      </div>
    </aside>
  );
}
