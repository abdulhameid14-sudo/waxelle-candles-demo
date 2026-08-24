"use client";

import { useEffect, useState } from "react";
import { getReviews, type PublicReview } from "../lib/api";
import { CoverImage } from "./CoverImage";
import { Counter } from "./Counter";
import { ErrorNote, SkeletonBlock } from "./Skeleton";
import { colors, sans, serif } from "./theme";

const STARS = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export function Reviews() {
  const [reviews, setReviews] = useState<PublicReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getReviews()
      .then((res) => {
        if (!cancelled) setReviews(res.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load reviews.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const shown = reviews && reviews.length > 0 ? [0, 1, 2].map((i) => reviews[(rev + i) % reviews.length]) : [];
  const average = reviews && reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;

  return (
    <section id="reviews" className="wx-section" style={{ padding: "88px 56px", background: colors.ink, color: colors.cream }}>
      <div className="wx-stack-tablet" style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 70, alignItems: "start" }}>
        <div>
          <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldLight, fontFamily: sans }}>
            Reviews
          </span>
          <h2 style={{ margin: "14px 0 0", fontFamily: serif, fontWeight: 300, fontSize: "clamp(30px, 5vw, 50px)", lineHeight: 1.05 }}>
            Loved in living rooms across Cairo
          </h2>
          <div style={{ display: "flex", gap: 30, marginTop: 30 }}>
            <div style={{ padding: "22px 26px", border: "1px solid rgba(228,200,140,.35)" }}>
              <div style={{ fontFamily: serif, fontSize: 44, lineHeight: 1 }}>
                {average !== null ? average.toFixed(1) : "—"}
                <span style={{ fontSize: 22, color: colors.goldLight }}>★</span>
              </div>
              <div style={{ fontSize: 11, letterSpacing: ".18em", textTransform: "uppercase", color: "rgba(253,248,240,.6)", marginTop: 8, fontFamily: sans }}>
                Average rating
              </div>
            </div>
            {reviews && reviews.length > 0 && (
              <div style={{ padding: "22px 26px", border: "1px solid rgba(228,200,140,.35)" }}>
                <div style={{ fontFamily: serif, fontSize: 44, lineHeight: 1 }}>
                  <Counter value={reviews.length} />+
                </div>
                <div style={{ fontSize: 11, letterSpacing: ".18em", textTransform: "uppercase", color: "rgba(253,248,240,.6)", marginTop: 8, fontFamily: sans }}>
                  Reviews
                </div>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 28 }}>
            <button
              onClick={() => setRev((r) => (reviews && reviews.length > 0 ? (r + reviews.length - 1) % reviews.length : 0))}
              aria-label="Previous review"
              style={{ width: 44, height: 44, border: "1px solid rgba(253,248,240,.3)", background: "transparent", color: colors.cream, cursor: "pointer", fontSize: 15 }}
            >
              ←
            </button>
            <button
              onClick={() => setRev((r) => (reviews && reviews.length > 0 ? (r + 1) % reviews.length : 0))}
              aria-label="Next review"
              style={{ width: 44, height: 44, border: "1px solid rgba(253,248,240,.3)", background: "transparent", color: colors.cream, cursor: "pointer", fontSize: 15 }}
            >
              →
            </button>
          </div>
        </div>

        {error && <ErrorNote message={error} />}

        {!error && !reviews && (
          <div className="wx-grid-3-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 22 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonBlock key={i} style={{ height: 220 }} />
            ))}
          </div>
        )}

        {reviews && reviews.length === 0 && !error && (
          <div style={{ fontSize: 14, color: "rgba(253,248,240,.6)", fontFamily: sans }}>No reviews yet — be the first to write one.</div>
        )}

        {shown.length > 0 && (
          <div className="wx-grid-3-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 22 }}>
            {shown.map((r, i) => (
              <div
                key={r.id + i}
                style={{ display: "flex", flexDirection: "column", gap: 16, padding: 26, background: "rgba(253,248,240,.05)", border: "1px solid rgba(228,200,140,.18)" }}
              >
                <div style={{ color: colors.goldLight, fontSize: 13, letterSpacing: ".28em" }}>{STARS(r.rating)}</div>
                <p style={{ margin: 0, fontFamily: serif, fontSize: 22, lineHeight: 1.5, color: colors.cream }}>{r.body}</p>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: "auto" }}>
                  <CoverImage src={null} alt="" variant="avatar" />
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 13, fontFamily: sans }}>{r.authorName}</span>
                    {r.verifiedPurchase && (
                      // Reflects a matching order on file for the submitted email — review
                      // submission has no auth, so this isn't identity-verified. See
                      // server/src/modules/reviews/service.ts for the full rationale.
                      <span style={{ fontSize: 11, color: "rgba(253,248,240,.55)", letterSpacing: ".08em", fontFamily: sans }}>Purchase on file</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
