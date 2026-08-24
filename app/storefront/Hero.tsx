import { CandleScene } from "./CandleScene";
import { colors, sans, serif } from "./theme";

const FEATURES = [
  { title: "Natural soy & coco wax", note: "Clean burn, no paraffin" },
  { title: "Poured by hand", note: "Batches of twelve, never more" },
  { title: "Gift wrap included", note: "Kraft box, ribbon, handwritten note" },
  { title: "Delivery across Egypt", note: "2–4 days · free over EGP 1,500" },
];

export function Hero() {
  return (
    <>
      <section
        id="top"
        className="wx-hero"
        style={{
          position: "relative",
          overflow: "hidden",
          background: `radial-gradient(120% 90% at 78% 40%, ${colors.cream} 0%, ${colors.creamBg} 45%, ${colors.goldPale} 100%)`,
        }}
      >
        <div
          className="wx-hero-grid"
          style={{
            position: "relative",
            display: "grid",
            gridTemplateColumns: "minmax(360px,1fr) minmax(420px,1fr)",
            alignItems: "center",
            gap: 40,
            padding: "70px 56px 90px",
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <span style={{ fontSize: 11, letterSpacing: ".32em", textTransform: "uppercase", color: colors.goldMuted, fontFamily: sans }}>
              Hand-poured in Cairo &nbsp;&middot;&nbsp; Small batch
            </span>
            <h1
              style={{
                margin: "26px 0 0",
                fontFamily: serif,
                fontWeight: 300,
                fontSize: "clamp(44px, 6.4vw, 92px)",
                lineHeight: 0.98,
                color: colors.ink,
                letterSpacing: "-.01em",
              }}
            >
              Light. Warmth.
              <br />
              <em style={{ fontStyle: "italic", color: colors.goldText }}>Waxelle.</em>
            </h1>
            <p style={{ margin: "24px 0 0", maxWidth: 460, fontSize: 17, lineHeight: 1.75, fontWeight: 300, color: colors.textBody, fontFamily: sans }}>
              Hand-poured candles crafted to fill your space with warmth, calm, and unforgettable fragrance.
            </p>
            <div className="wx-hero-actions" style={{ display: "flex", gap: 16, marginTop: 36, flexWrap: "wrap" }}>
              <a
                href="#shop"
                style={{
                  padding: "16px 38px",
                  background: colors.ink,
                  color: colors.cream,
                  fontSize: 12,
                  letterSpacing: ".24em",
                  textTransform: "uppercase",
                  fontFamily: sans,
                }}
              >
                Shop Now
              </a>
              <a
                href="#collections"
                style={{
                  padding: "16px 32px",
                  border: `1px solid ${colors.borderInput}`,
                  color: colors.textBody,
                  fontSize: 12,
                  letterSpacing: ".24em",
                  textTransform: "uppercase",
                  fontFamily: sans,
                }}
              >
                Explore Collections
              </a>
            </div>
            <div
              className="wx-hero-scroll"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginTop: 60,
                color: colors.goldMuted,
                fontSize: 10,
                letterSpacing: ".3em",
                fontFamily: sans,
              }}
            >
              <span>SCROLL</span>
              <span style={{ fontSize: 14 }}>↓</span>
            </div>
          </div>

          <CandleScene />
        </div>
      </section>

      <div className="wx-grid-4-2-1 wx-feature-strip" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", borderBottom: `1px solid ${colors.border}`, background: colors.creamBg }}>
        {FEATURES.map((f, i) => (
          <div
            key={f.title}
            style={{
              padding: "26px 32px",
              borderRight: i < FEATURES.length - 1 ? `1px solid ${colors.borderLight}` : undefined,
            }}
          >
            <div style={{ fontFamily: serif, fontSize: 22 }}>{f.title}</div>
            <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6, letterSpacing: ".06em", fontFamily: sans }}>{f.note}</div>
          </div>
        ))}
      </div>
    </>
  );
}
