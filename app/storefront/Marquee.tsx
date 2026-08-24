import { colors } from "./theme";

const ITEMS = [
  "Coconut Shell Candles",
  "Wax Flower Bouquets",
  "Milky Way Jars",
  "Beach In A Glass",
  "Hand's Lotion Candles",
  "Custom Gifting",
];

function Track() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 44, paddingRight: 44, fontSize: 11, letterSpacing: ".34em", whiteSpace: "nowrap" }}>
      {ITEMS.map((item) => (
        <span key={item} style={{ display: "flex", alignItems: "center", gap: 44 }}>
          <span>{item.toUpperCase()}</span>
          <span style={{ color: colors.gold }}>✦</span>
        </span>
      ))}
    </div>
  );
}

export function Marquee() {
  return (
    <div
      className="wx-marquee"
      style={{
        background: colors.ink,
        color: colors.goldPale,
        overflow: "hidden",
        padding: "16px 0",
        borderTop: "1px solid rgba(201,163,86,.2)",
      }}
    >
      <div className="wx-marquee-track" style={{ display: "flex", width: "max-content" }}>
        <Track />
        <Track />
      </div>
    </div>
  );
}
