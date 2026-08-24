"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "../lib/cart";
import { getProducts, type ProductSummary } from "../lib/api";
import { CoverImage } from "./CoverImage";
import { ErrorNote, SkeletonBlock } from "./Skeleton";
import { chipStyle, colors, sans, serif } from "./theme";

const CATEGORIES = [
  { label: "All", value: undefined },
  { label: "Coconut", value: "coconut" },
  { label: "Bouquets", value: "bouquets" },
  { label: "Galaxy", value: "galaxy" },
  { label: "Lotion", value: "lotion" },
  { label: "Novelty", value: "novelty" },
  { label: "Gifts", value: "gifts" },
] as const;

type SortValue = "featured" | "price_asc" | "price_desc";

export function Shop() {
  const [cat, setCat] = useState<string>("All");
  const [sort, setSort] = useState<SortValue>("featured");
  const [products, setProducts] = useState<ProductSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { addLine } = useCart();

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const category = CATEGORIES.find((c) => c.label === cat)?.value;
    getProducts({ category, sort, per_page: 50 })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data);
        setTotal(res.meta.total);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load the shop.");
      });
    return () => {
      cancelled = true;
    };
  }, [cat, sort]);

  return (
    <section id="shop" className="wx-section" style={{ padding: "20px 56px 96px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 30,
          paddingBottom: 22,
          borderBottom: `1px solid ${colors.border}`,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
            The Shop
          </span>
          <h2 style={{ margin: "14px 0 0", fontFamily: serif, fontWeight: 300, fontSize: "clamp(32px, 5.5vw, 54px)", lineHeight: 1 }}>All candles</h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: colors.textMuted, fontFamily: sans }}>
          <span>{products ? `${total} piece${total === 1 ? "" : "s"}` : " "}</span>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortValue)}
            style={{ fontFamily: sans, fontSize: 12, padding: "9px 12px", border: `1px solid ${colors.borderInput}`, background: "transparent", color: colors.ink }}
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "26px 0 34px" }}>
        {CATEGORIES.map((c) => (
          <button key={c.label} onClick={() => setCat(c.label)} aria-pressed={c.label === cat} style={chipStyle(c.label === cat)}>
            {c.label}
          </button>
        ))}
      </div>

      {error && <ErrorNote message={error} />}

      {!error && !products && (
        <div className="wx-grid-shop" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "26px 22px" }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <SkeletonBlock style={{ aspectRatio: "1/1" }} />
              <SkeletonBlock style={{ height: 20, width: "70%" }} />
              <SkeletonBlock style={{ height: 14, width: "40%" }} />
            </div>
          ))}
        </div>
      )}

      {products && products.length === 0 && !error && (
        <div style={{ padding: "40px 0", color: colors.textMuted, fontFamily: sans, fontSize: 14 }}>No candles in this category yet.</div>
      )}

      {products && products.length > 0 && (
        <div className="wx-grid-shop" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "26px 22px" }}>
          {products.map((p) => (
            <div key={p.id} style={{ display: "flex", flexDirection: "column" }}>
              <Link href={`/product/${p.slug}`} style={{ position: "relative", aspectRatio: "1/1", overflow: "hidden", background: colors.placeholder, display: "block" }}>
                <CoverImage src={p.image} alt={p.name} category={p.category} />
                {p.badge && (
                  <span
                    style={{
                      position: "absolute",
                      top: 14,
                      left: 14,
                      padding: "6px 12px",
                      background: "rgba(251,246,238,.92)",
                      fontSize: 9,
                      letterSpacing: ".22em",
                      textTransform: "uppercase",
                      color: colors.goldText,
                      fontFamily: sans,
                    }}
                  >
                    {p.badge.replace(/_/g, " ")}
                  </span>
                )}
                <button
                  className="wx-qty-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    addLine(p.id, 1);
                  }}
                  aria-label={`Add ${p.name} to cart`}
                  disabled={!p.inStock}
                  style={{
                    position: "absolute",
                    right: 14,
                    bottom: 14,
                    width: 38,
                    height: 38,
                    border: "none",
                    borderRadius: "50%",
                    background: p.inStock ? "rgba(251,246,238,.94)" : "rgba(251,246,238,.5)",
                    color: colors.ink,
                    fontSize: 17,
                    cursor: p.inStock ? "pointer" : "not-allowed",
                  }}
                >
                  +
                </button>
              </Link>
              <Link href={`/product/${p.slug}`} style={{ display: "flex", justifyContent: "space-between", gap: 14, marginTop: 16 }}>
                <span style={{ fontFamily: serif, fontSize: 23, lineHeight: 1.2 }}>{p.name}</span>
                <span style={{ fontSize: 14, color: colors.textBody, whiteSpace: "nowrap", fontFamily: sans }}>
                  EGP {(p.price / 100).toLocaleString()}
                </span>
              </Link>
              {!p.inStock && <span style={{ fontSize: 12, color: "#8C3B3B", marginTop: 6, fontFamily: sans }}>Out of stock</span>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
