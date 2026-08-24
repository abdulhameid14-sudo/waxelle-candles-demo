"use client";

import Link from "next/link";
import { useState } from "react";
import { submitQuiz, type ProductSummary } from "../lib/api";
import { CoverImage } from "../storefront/CoverImage";
import { Footer } from "../storefront/Footer";
import { fonts } from "../storefront/fonts-wrapper";
import { Header } from "../storefront/Header";
import { ErrorNote, SkeletonBlock } from "../storefront/Skeleton";
import { chipStyle, colors, sans, serif } from "../storefront/theme";

const SCENT_OPTIONS = [
  { value: "warm", label: "Warm & cozy", note: "Coconut, spice, amber" },
  { value: "fresh", label: "Fresh & airy", note: "Florals, sea salt, cedar" },
  { value: "sweet", label: "Sweet & soft", note: "Lavender, musk, cream" },
  { value: "earthy", label: "Earthy & bold", note: "Smoke, wood, citrus peel" },
] as const;

const OCCASION_OPTIONS = [
  { value: "self", label: "Treating myself" },
  { value: "gift", label: "A gift for someone" },
  { value: "home", label: "Filling my home" },
] as const;

type Scent = (typeof SCENT_OPTIONS)[number]["value"];
type Occasion = (typeof OCCASION_OPTIONS)[number]["value"];

export default function QuizPage() {
  const [scent, setScent] = useState<Scent | null>(null);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [results, setResults] = useState<ProductSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reveal() {
    if (!scent || !occasion) return;
    setLoading(true);
    setError(null);
    try {
      const recommendations = await submitQuiz({ answers: { scent, occasion } });
      setResults(recommendations);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't run the quiz — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />
      <section className="wx-section" style={{ padding: "70px 56px 100px", maxWidth: 760, margin: "0 auto" }}>
        <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>Scent quiz</span>
        <h1 style={{ margin: "14px 0 40px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(32px, 6vw, 44px)" }}>Find your Waxelle</h1>

        {!results && (
          <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
            <div>
              <div style={{ fontFamily: serif, fontSize: 22, marginBottom: 16 }}>What kind of scent pulls you in?</div>
              <div className="wx-grid-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12 }}>
                {SCENT_OPTIONS.map((o) => (
                  <button key={o.value} onClick={() => setScent(o.value)} aria-pressed={scent === o.value} style={{ ...chipStyle(scent === o.value), textAlign: "left", padding: "16px 20px" }}>
                    <div>{o.label}</div>
                    {/* opacity:0.75 previously dimmed this below AA contrast against its
                        inherited color in both button states — drop the opacity instead
                        of picking a new color, so the visual delta stays minimal. */}
                    <div style={{ fontSize: 11, marginTop: 4, textTransform: "none", letterSpacing: 0 }}>{o.note}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontFamily: serif, fontSize: 22, marginBottom: 16 }}>Who is this for?</div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {OCCASION_OPTIONS.map((o) => (
                  <button key={o.value} onClick={() => setOccasion(o.value)} aria-pressed={occasion === o.value} style={chipStyle(occasion === o.value)}>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            {error && <ErrorNote message={error} />}

            <button
              onClick={reveal}
              disabled={!scent || !occasion || loading}
              style={{
                alignSelf: "flex-start",
                padding: "16px 40px",
                border: "none",
                background: scent && occasion ? colors.ink : colors.borderInput,
                color: "#F6E7C6",
                fontFamily: sans,
                fontSize: 12,
                letterSpacing: ".22em",
                textTransform: "uppercase",
                cursor: scent && occasion ? "pointer" : "not-allowed",
              }}
            >
              {loading ? "Finding your candles…" : "Reveal my candles"}
            </button>
          </div>
        )}

        {loading && (
          <div className="wx-grid-3-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, marginTop: 30 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonBlock key={i} style={{ height: 260 }} />
            ))}
          </div>
        )}

        {results && (
          <div>
            <p style={{ fontSize: 15, color: colors.textBody, fontFamily: sans, marginBottom: 26 }}>Here&rsquo;s what we&rsquo;d pour for you.</p>
            <div className="wx-grid-3-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 22 }}>
              {results.map((p) => (
                <Link key={p.id} href={`/product/${p.slug}`} style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ position: "relative", aspectRatio: "1/1", background: colors.placeholder, overflow: "hidden" }}>
                    <CoverImage src={p.image} alt={p.name} category={p.category} />
                  </div>
                  <span style={{ fontFamily: serif, fontSize: 20, marginTop: 12 }}>{p.name}</span>
                  <span style={{ fontSize: 13, color: colors.textBody, fontFamily: sans }}>EGP {(p.price / 100).toLocaleString()}</span>
                </Link>
              ))}
            </div>
            <button
              onClick={() => {
                setResults(null);
                setScent(null);
                setOccasion(null);
              }}
              style={{ marginTop: 30, background: "none", border: "none", textDecoration: "underline", color: colors.textMuted, fontFamily: sans, fontSize: 13, cursor: "pointer" }}
            >
              Retake the quiz
            </button>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
}
