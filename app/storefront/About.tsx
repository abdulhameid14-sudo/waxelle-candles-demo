import { uploadUrl } from "../lib/api";
import { CoverImage } from "./CoverImage";
import { Counter } from "./Counter";
import { colors, sans, serif } from "./theme";

const STATS = [
  { value: 2400, suffix: "+", label: "Candles poured" },
  { value: 12, suffix: "", label: "Per batch, max" },
  { value: 100, suffix: "%", label: "Made by hand" },
];

export function About() {
  return (
    <section id="about" className="wx-stack-tablet" style={{ display: "grid", gridTemplateColumns: "1.05fr 1fr", alignItems: "stretch" }}>
      <div className="wx-about-media" style={{ position: "relative", minHeight: 560, overflow: "hidden", background: colors.placeholder }}>
        <CoverImage src={uploadUrl("coconut-stand.jpg")} alt="Coconut candle in the studio" category="coconut" />
      </div>
      <div className="wx-section" style={{ padding: "88px 64px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
          About
        </span>
        <h2 style={{ margin: "14px 0 0", fontFamily: serif, fontWeight: 300, fontSize: "clamp(32px, 5vw, 52px)", lineHeight: 1.05 }}>Waxelle by Mahy</h2>
        <p style={{ margin: "24px 0 0", fontSize: 16, lineHeight: 1.85, color: colors.textBody, maxWidth: 520, fontFamily: sans }}>
          It started with one pot of wax on a kitchen stove and a coconut shell that felt too beautiful to throw
          away. Five years later the studio still works the same way: melt, scent, pour, wait, wrap. Nothing leaves
          the table until it would be good enough to give to someone I love.
        </p>
        <div
          className="wx-grid-3-2-1"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 24,
            marginTop: 44,
            paddingTop: 32,
            borderTop: `1px solid ${colors.border}`,
          }}
        >
          {STATS.map((s) => (
            <div key={s.label}>
              <div style={{ fontFamily: serif, fontSize: 34 }}>
                <Counter value={s.value} />
                {s.suffix}
              </div>
              <div style={{ fontSize: 11, letterSpacing: ".18em", textTransform: "uppercase", color: colors.textBody2, marginTop: 6, fontFamily: sans }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
        <p style={{ margin: "36px 0 0", fontFamily: serif, fontStyle: "italic", fontSize: 20, color: colors.textMuted }}>
          — Mahy, founder
        </p>
      </div>
    </section>
  );
}
