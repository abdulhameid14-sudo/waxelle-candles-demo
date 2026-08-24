"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { subscribeNewsletter } from "../lib/api";
import { colors, inputStyle, sans, serif } from "./theme";

const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Shop",
    links: [
      { label: "All candles", href: "/#shop" },
      { label: "Collections", href: "/#collections" },
      { label: "Gift boxes", href: "/#shop" },
      { label: "Bouquets", href: "/#shop" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Our story", href: "/#about" },
      { label: "Instagram", href: "/#reels" },
      { label: "Reviews", href: "/#reviews" },
      { label: "Studio visits", href: "/#contact" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "Scent quiz", href: "/quiz" },
      { label: "Track an order", href: "/order/lookup" },
      { label: "Shipping & returns", href: "/#contact" },
      { label: "Candle care", href: "/#contact" },
    ],
  },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await subscribeNewsletter(email);
      setStatus("sent");
      setEmail("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <footer className="wx-section" style={{ background: colors.ink, color: "rgba(253,248,240,.78)", padding: "70px 56px 34px" }}>
      <div
        className="wx-footer-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr 1fr 1fr",
          gap: 50,
          paddingBottom: 48,
          borderBottom: "1px solid rgba(253,248,240,.14)",
        }}
      >
        <div>
          <div style={{ fontFamily: serif, fontSize: 30, color: colors.cream, letterSpacing: ".06em" }}>Waxelle</div>
          {/* Footer sits on the dark `ink` background — colors.gold (5.06:1) already
              passes there; goldText is tuned for the light bg/creamBg/cream trio and
              would actually fail here (darker text on a dark background). */}
          <div style={{ fontSize: 9, letterSpacing: ".42em", color: colors.gold, marginTop: 5, fontFamily: sans }}>BY MAHY</div>
          <p style={{ margin: "22px 0 18px", fontSize: 14, lineHeight: 1.8, maxWidth: 320, fontFamily: sans }}>
            Get 10% off your first order — plus first look at seasonal pours.
          </p>
          {status === "sent" ? (
            <p style={{ fontSize: 13, color: colors.goldLight, fontFamily: sans }}>You&rsquo;re on the list.</p>
          ) : (
            <form onSubmit={onSubmit} style={{ display: "flex", maxWidth: 340 }}>
              <input
                required
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ ...inputStyle, flex: 1, padding: "14px 16px", fontSize: 13, border: "1px solid rgba(253,248,240,.24)", color: colors.cream }}
              />
              <button
                type="submit"
                disabled={status === "sending"}
                style={{
                  padding: "14px 22px",
                  border: `1px solid ${colors.gold}`,
                  background: colors.gold,
                  color: colors.ink,
                  fontFamily: sans,
                  fontSize: 11,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  cursor: status === "sending" ? "default" : "pointer",
                }}
              >
                {status === "sending" ? "…" : "Join"}
              </button>
            </form>
          )}
        </div>

        {COLUMNS.map((col) => (
          <div key={col.heading} style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14, fontFamily: sans }}>
            {/* Same dark-bg exception as "BY MAHY" above — colors.gold already passes here. */}
            <span style={{ fontSize: 11, letterSpacing: ".24em", textTransform: "uppercase", color: colors.gold, marginBottom: 6 }}>
              {col.heading}
            </span>
            {col.links.map((l) => (
              <Link key={l.label} href={l.href} className="wx-tap-pad" style={{ color: "rgba(253,248,240,.78)" }}>
                {l.label}
              </Link>
            ))}
            {col.heading === "Company" && (
              <Link href="/admin" className="wx-tap-pad" style={{ color: "rgba(253,248,240,.78)" }}>
                Admin
              </Link>
            )}
          </div>
        ))}
      </div>
      <div
        className="wx-footer-bottom"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 30,
          paddingTop: 24,
          fontSize: 12,
          color: "rgba(253,248,240,.5)",
          letterSpacing: ".06em",
          fontFamily: sans,
          flexWrap: "wrap",
        }}
      >
        <span>© 2026 Waxelle by Mahy. Hand-poured in Egypt.</span>
        <span style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <span>Visa</span>
          <span>Mastercard</span>
          <span>Instapay</span>
          <span>Cash on delivery</span>
        </span>
      </div>
    </footer>
  );
}
