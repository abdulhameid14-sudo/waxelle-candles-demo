"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCollections, type Collection } from "../lib/api";
import { colors, sans, serif } from "./theme";
import { CoverImage } from "./CoverImage";
import { ErrorNote, SkeletonBlock } from "./Skeleton";

// Alternating spans/heights reproduce the original seven-tile mosaic layout
// for however many collections the API returns.
const LAYOUT = [
  { span: 3, height: 430 },
  { span: 3, height: 430 },
  { span: 2, height: 300 },
  { span: 2, height: 300 },
  { span: 2, height: 300 },
  { span: 3, height: 300 },
  { span: 3, height: 300 },
];

export function Collections() {
  const [collections, setCollections] = useState<Collection[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCollections()
      .then((data) => {
        if (!cancelled) setCollections(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load collections.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="collections" className="wx-section" style={{ padding: "96px 56px 88px" }}>
      <div className="wx-collections-heading" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40, marginBottom: 44, flexWrap: "wrap" }}>
        <div>
          <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
            Collections
          </span>
          <h2 style={{ margin: "14px 0 0", fontFamily: serif, fontWeight: 300, fontSize: "clamp(32px, 5.5vw, 54px)", lineHeight: 1.05 }}>
            Seven ways to light a room
          </h2>
        </div>
        <p style={{ maxWidth: 330, fontSize: 14, lineHeight: 1.8, color: colors.textBody2, fontFamily: sans }}>
          Every piece is sculpted, poured and finished in the studio — from coconut shells to wax peonies wrapped in
          tulle.
        </p>
      </div>

      {error && <ErrorNote message={error} />}

      {!error && !collections && (
        <div className="wx-grid-collections" style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 18 }}>
          {LAYOUT.map((t, i) => (
            <SkeletonBlock key={i} style={{ gridColumn: `span ${t.span}`, height: t.height }} />
          ))}
        </div>
      )}

      {collections && (
        <div className="wx-grid-collections" style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 18 }}>
          {collections.map((c, i) => {
            const layout = LAYOUT[i % LAYOUT.length]!;
            return (
              <Link
                key={c.slug}
                href="/#shop"
                style={{
                  gridColumn: `span ${layout.span}`,
                  position: "relative",
                  height: layout.height,
                  overflow: "hidden",
                  background: colors.placeholder,
                  display: "block",
                }}
              >
                <CoverImage src={c.heroImage} alt={c.title} />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(to top, rgba(28,21,14,.6), rgba(28,21,14,0) 58%)",
                  }}
                />
                <div style={{ position: "absolute", left: layout.span === 3 ? 28 : 22, bottom: layout.span === 3 ? 26 : 20, color: colors.cream }}>
                  <div style={{ fontFamily: serif, fontSize: layout.span === 3 ? 34 : 27 }}>{c.title}</div>
                  {c.subtitle && (
                    <div style={{ fontSize: 11, letterSpacing: ".26em", textTransform: "uppercase", color: colors.goldLight, marginTop: 6, fontFamily: sans }}>
                      {c.subtitle}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
