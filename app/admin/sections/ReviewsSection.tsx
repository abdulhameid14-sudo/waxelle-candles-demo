"use client";

import { useEffect, useState } from "react";
import { ApiClientError, adminModerateReview, adminReviews, type AdminReview } from "../../lib/api";
import { CoverImage } from "../../storefront/CoverImage";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, font } from "../theme";

export function ReviewsSection() {
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [moderatedCount, setModeratedCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminReviews({ status: "pending", per_page: 50 })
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

  async function moderate(review: AdminReview, decision: "approve" | "reject") {
    setBusyId(review.id);
    setActionError(null);
    try {
      await adminModerateReview(review.id, decision);
      setReviews((prev) => prev?.filter((r) => r.id !== review.id) ?? prev);
      setModeratedCount((n) => n + 1);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Couldn't moderate this review.");
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <ErrorNote message={error} />;

  if (!reviews) {
    return <SkeletonBlock style={{ height: 300, maxWidth: 900 }} />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 900 }}>
      {actionError && <ErrorNote message={actionError} />}
      {reviews.map((r) => (
        <div key={r.id} className="wx-card-row" style={{ display: "flex", gap: 20, background: "#fff", border: `1px solid ${colors.border}`, padding: "22px 24px", opacity: busyId === r.id ? 0.6 : 1 }}>
          <div style={{ position: "relative", width: 76, height: 76, background: colors.borderLight, overflow: "hidden", flexShrink: 0 }}>
            <CoverImage src={r.product.image} alt={r.product.name} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 14 }}>{r.authorName}</span>
              <span style={{ color: colors.goldText, fontSize: 12, letterSpacing: ".2em" }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
              <span style={{ fontSize: 11, color: colors.textMuted2, letterSpacing: ".08em" }}>{r.product.name}</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: colors.textDark }}>{r.body}</p>
          </div>
          <div className="wx-card-row-actions" style={{ display: "flex", flexDirection: "column", gap: 8, alignSelf: "center" }}>
            <button
              onClick={() => moderate(r, "approve")}
              disabled={busyId === r.id}
              style={{
                padding: "13px 20px",
                border: "none",
                background: colors.green,
                color: "#fff",
                fontFamily: font,
                fontSize: 11,
                letterSpacing: ".16em",
                textTransform: "uppercase",
                cursor: busyId === r.id ? "default" : "pointer",
              }}
            >
              Approve
            </button>
            <button
              onClick={() => moderate(r, "reject")}
              disabled={busyId === r.id}
              style={{
                padding: "13px 20px",
                border: "1px solid #D8D0C1",
                background: "transparent",
                color: colors.red,
                fontFamily: font,
                fontSize: 11,
                letterSpacing: ".16em",
                textTransform: "uppercase",
                cursor: busyId === r.id ? "default" : "pointer",
              }}
            >
              Reject
            </button>
          </div>
        </div>
      ))}
      {reviews.length === 0 && (
        <div style={{ fontSize: 13, color: colors.textMuted2, padding: "6px 4px" }}>
          {moderatedCount > 0 ? "All caught up — nothing left in the queue." : "Nothing pending moderation."}
        </div>
      )}
      {reviews.length > 0 && (
        <div style={{ fontSize: 13, color: colors.textMuted2, padding: "6px 4px" }}>
          {reviews.length} in queue{moderatedCount > 0 ? ` · ${moderatedCount} moderated this session` : ""}
        </div>
      )}
    </div>
  );
}
