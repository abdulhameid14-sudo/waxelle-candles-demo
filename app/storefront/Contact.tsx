"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getPublicSettings, submitEnquiry } from "../lib/api";
import { CoverImage } from "./CoverImage";
import { colors, inputStyle, sans, serif } from "./theme";

// Studio address/contact email come from Admin Settings so an edit there
// actually shows up here — everything else on this card (Instagram handle,
// WhatsApp number, opening hours) has no corresponding settings field yet,
// so stays as-is rather than inventing new schema for this fix.
const FALLBACK_STUDIO_ADDRESS = "Sheikh Zayed, Giza — visits by appointment";

const IG_TILES = [
  { category: "coconut", alt: "Coconut shell candle" },
  { category: "galaxy", alt: "Milky Way jar" },
  { category: "bouquets", alt: "Candle bouquet" },
  { category: "novelty", alt: "Beach in a glass" },
];

export function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [occasion, setOccasion] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<{ contactEmail: string; studioAddress: string } | null>(null);

  useEffect(() => {
    getPublicSettings()
      .then(setSettings)
      .catch(() => {}); // keep the static fallback address below if this fails
  }, []);

  const occasionValue = () => {
    const key = occasion.trim().toLowerCase();
    if (key.includes("wedding")) return "wedding";
    if (key.includes("birthday")) return "birthday";
    if (key.includes("corporate")) return "corporate";
    return "other";
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    try {
      await submitEnquiry({ name, email, occasion: occasionValue(), message });
      setStatus("sent");
      setName("");
      setEmail("");
      setOccasion("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Couldn't send that — please try again.");
    }
  }

  return (
    <section id="contact" className="wx-section" style={{ padding: "88px 56px", background: colors.creamBg }}>
      <div className="wx-stack-tablet" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 70 }}>
        <div>
          <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
            Contact
          </span>
          <h2 style={{ margin: "14px 0 30px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(30px, 5vw, 48px)", lineHeight: 1.05 }}>
            Custom orders &amp; gifting
          </h2>
          {status === "sent" ? (
            <p style={{ fontSize: 15, color: colors.textBody, fontFamily: sans, maxWidth: 420, lineHeight: 1.8 }}>
              Thank you — we read every message ourselves and will reply within a day or two.
            </p>
          ) : (
            <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 520 }}>
              <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <input required placeholder="Name" style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} />
                <input required type="email" placeholder="Email" style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <input
                placeholder="Occasion (birthday, wedding, corporate…)"
                style={inputStyle}
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
              />
              <textarea
                required
                placeholder="Tell us what you have in mind"
                rows={5}
                style={{ ...inputStyle, resize: "vertical" }}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              {error && <span style={{ fontSize: 13, color: "#8C3B3B", fontFamily: sans }}>{error}</span>}
              <button
                type="submit"
                disabled={status === "sending"}
                style={{
                  alignSelf: "flex-start",
                  padding: "16px 40px",
                  border: "none",
                  background: colors.ink,
                  color: "#F6E7C6",
                  fontFamily: sans,
                  fontSize: 12,
                  letterSpacing: ".24em",
                  textTransform: "uppercase",
                  cursor: status === "sending" ? "default" : "pointer",
                  opacity: status === "sending" ? 0.6 : 1,
                }}
              >
                {status === "sending" ? "Sending…" : "Send enquiry"}
              </button>
            </form>
          )}
        </div>
        <div className="wx-contact-aside" style={{ display: "flex", flexDirection: "column", gap: 28, paddingLeft: 70, borderLeft: `1px solid ${colors.border}` }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: ".24em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
              Instagram
            </div>
            <div style={{ fontFamily: serif, fontSize: 28, marginTop: 6 }}>@waxelle_candles</div>
          </div>
          <div>
            <div style={{ fontSize: 11, letterSpacing: ".24em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
              WhatsApp
            </div>
            <div style={{ fontFamily: serif, fontSize: 28, marginTop: 6 }}>+20 100 000 0000</div>
          </div>
          <div>
            <div style={{ fontSize: 11, letterSpacing: ".24em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
              Studio
            </div>
            <div style={{ fontSize: 15, lineHeight: 1.8, color: colors.textBody, marginTop: 8, fontFamily: sans }}>
              {settings?.studioAddress ?? FALLBACK_STUDIO_ADDRESS}
              <br />
              Sat – Thu, 11:00 – 19:00
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, letterSpacing: ".24em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
              Email
            </div>
            <div style={{ fontFamily: serif, fontSize: 28, marginTop: 6 }}>{settings?.contactEmail ?? "hello@waxelle.com"}</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 6 }}>
            {IG_TILES.map((t) => (
              <div key={t.category} style={{ position: "relative", aspectRatio: "1/1", overflow: "hidden", background: colors.placeholder }}>
                <CoverImage src={null} alt={t.alt} category={t.category} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
