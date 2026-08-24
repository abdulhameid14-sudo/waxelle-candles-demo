import { CoverImage } from "./CoverImage";
import { colors, sans, serif } from "./theme";

const REELS = [
  { title: "Coconut candle", views: "2.4M", category: "coconut" },
  { title: "Galaxy pour", views: "13.3K", category: "galaxy" },
  { title: "Bride bouquet", views: "11K", category: "bouquets" },
  { title: "Packing orders", views: "10.8K", category: "gifts" },
  { title: "Beach in a jar", views: "7.8K", category: "novelty" },
];

export function Reels() {
  return (
    <section id="reels" className="wx-section" style={{ padding: "96px 56px 88px", background: colors.creamBg }}>
      <div className="wx-collections-heading" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40, marginBottom: 40, flexWrap: "wrap" }}>
        <div>
          <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
            @waxelle_candles
          </span>
          <h2 style={{ margin: "14px 0 0", fontFamily: serif, fontWeight: 300, fontSize: "clamp(30px, 4.6vw, 50px)", lineHeight: 1.05 }}>
            Watched 3 million times
          </h2>
        </div>
        <a
          href="https://instagram.com/waxelle_candles"
          target="_blank"
          rel="noreferrer"
          style={{ fontSize: 12, letterSpacing: ".22em", textTransform: "uppercase", color: colors.textBody, fontFamily: sans, borderBottom: `1px solid ${colors.gold}`, paddingBottom: 4 }}
        >
          Follow on Instagram
        </a>
      </div>

      <div className="wx-grid-reels" style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 18 }}>
        {REELS.map((r) => (
          <div key={r.title} style={{ position: "relative", aspectRatio: "9/16", overflow: "hidden", background: colors.placeholder }}>
            <CoverImage src={null} alt={r.title} category={r.category} />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(to top, rgba(43,33,25,.7) 0%, rgba(43,33,25,0) 52%)",
              }}
            />
            <div style={{ position: "absolute", left: 16, right: 16, bottom: 16 }}>
              <div style={{ fontSize: 12.5, color: colors.cream, fontFamily: sans }}>{r.title}</div>
              <div style={{ fontSize: 11, letterSpacing: ".14em", color: "rgba(253,248,240,.75)", marginTop: 6, fontFamily: sans }}>
                {r.views} views
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
