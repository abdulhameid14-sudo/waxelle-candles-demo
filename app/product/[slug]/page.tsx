"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { CoverImage } from "../../storefront/CoverImage";
import { Footer } from "../../storefront/Footer";
import { fonts } from "../../storefront/fonts-wrapper";
import { Header } from "../../storefront/Header";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { chipStyle, colors, sans, serif } from "../../storefront/theme";
import { useCart } from "../../lib/cart";
import { getProduct, getReviews, submitReview, type ProductDetail, type PublicReview } from "../../lib/api";

const STARS = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState<string | undefined>(undefined);
  const [added, setAdded] = useState(false);
  const { addLine } = useCart();

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setError(null);
    getProduct(slug)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setVariantId(p.variants[0]?.id);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load that candle.");
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />

      <div className="wx-section" style={{ padding: "40px 56px 0", fontSize: 12, color: colors.textMuted, fontFamily: sans }}>
        <Link href="/#shop" style={{ color: colors.textMuted }}>
          Shop
        </Link>{" "}
        / {product?.name ?? "…"}
      </div>

      {error && (
        <div className="wx-section" style={{ padding: "40px 56px" }}>
          <ErrorNote message={error} />
        </div>
      )}

      {!error && !product && (
        <div className="wx-section wx-stack-tablet" style={{ padding: "40px 56px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60 }}>
          <SkeletonBlock style={{ aspectRatio: "1/1" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SkeletonBlock style={{ height: 40, width: "70%" }} />
            <SkeletonBlock style={{ height: 20, width: "40%" }} />
            <SkeletonBlock style={{ height: 100 }} />
          </div>
        </div>
      )}

      {product && (
        <>
          <section className="wx-section wx-stack-tablet" style={{ padding: "24px 56px 80px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 60 }}>
            <div style={{ position: "relative", aspectRatio: "1/1", background: colors.placeholder, overflow: "hidden" }}>
              <CoverImage src={product.image} alt={product.name} category={product.category} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", paddingTop: 12 }}>
              {product.badge && (
                <span style={{ fontSize: 10, letterSpacing: ".22em", textTransform: "uppercase", color: colors.goldText, marginBottom: 10, fontFamily: sans }}>
                  {product.badge.replace(/_/g, " ")}
                </span>
              )}
              <h1 style={{ margin: 0, fontFamily: serif, fontWeight: 300, fontSize: "clamp(30px, 5.5vw, 44px)", lineHeight: 1.05 }}>{product.name}</h1>
              {product.ratingCount > 0 && (
                <div style={{ marginTop: 10, fontSize: 13, color: colors.textMuted, fontFamily: sans }}>
                  <span style={{ color: colors.goldText }}>{STARS(Math.round(product.ratingAverage))}</span> &middot; {product.ratingCount} review
                  {product.ratingCount === 1 ? "" : "s"}
                </div>
              )}
              <div style={{ marginTop: 18, fontSize: 26, fontFamily: sans, color: colors.textBody }}>
                EGP {(product.price / 100).toLocaleString()}
              </div>
              <p style={{ marginTop: 22, fontSize: 15, lineHeight: 1.8, color: colors.textBody, fontFamily: sans, maxWidth: 460 }}>
                {product.description}
              </p>
              <div style={{ marginTop: 14, fontSize: 13, color: colors.textBody2, fontFamily: sans }}>
                Scent notes: {product.scentNotes}
                {product.burnTimeHours ? ` · ~${product.burnTimeHours}h burn time` : ""}
              </div>

              {product.variants.length > 0 && (
                <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
                  {product.variants.map((v) => (
                    <button key={v.id} onClick={() => setVariantId(v.id)} style={chipStyle(v.id === variantId)}>
                      {v.name}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 28 }}>
                <div style={{ display: "flex", alignItems: "center", border: `1px solid ${colors.borderInput}` }}>
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    style={{ width: 40, height: 46, border: "none", background: "transparent", fontSize: 16, cursor: "pointer" }}
                  >
                    −
                  </button>
                  <span style={{ width: 36, textAlign: "center", fontFamily: sans, fontSize: 14 }}>{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                    style={{ width: 40, height: 46, border: "none", background: "transparent", fontSize: 16, cursor: "pointer" }}
                  >
                    +
                  </button>
                </div>
                <button
                  disabled={!product.inStock}
                  onClick={() => {
                    addLine(product.id, qty, variantId);
                    setAdded(true);
                    setTimeout(() => setAdded(false), 1800);
                  }}
                  style={{
                    flex: 1,
                    padding: "16px 24px",
                    border: "none",
                    background: product.inStock ? colors.ink : colors.borderInput,
                    color: "#F6E7C6",
                    fontFamily: sans,
                    fontSize: 12,
                    letterSpacing: ".2em",
                    textTransform: "uppercase",
                    cursor: product.inStock ? "pointer" : "not-allowed",
                  }}
                >
                  {product.inStock ? (added ? "Added ✓" : "Add to cart") : "Out of stock"}
                </button>
              </div>
            </div>
          </section>

          {product.related.length > 0 && (
            <section className="wx-section" style={{ padding: "0 56px 80px" }}>
              <h2 style={{ margin: "0 0 24px", fontFamily: serif, fontWeight: 300, fontSize: 30 }}>You might also like</h2>
              <div className="wx-grid-4-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 22 }}>
                {product.related.map((r) => (
                  <Link key={r.id} href={`/product/${r.slug}`} style={{ display: "flex", flexDirection: "column" }}>
                    <div style={{ position: "relative", aspectRatio: "1/1", background: colors.placeholder, overflow: "hidden" }}>
                      <CoverImage src={r.image} alt={r.name} category={r.category} />
                    </div>
                    <span style={{ fontFamily: serif, fontSize: 19, marginTop: 12 }}>{r.name}</span>
                    <span style={{ fontSize: 13, color: colors.textBody, fontFamily: sans }}>EGP {(r.price / 100).toLocaleString()}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <ProductReviews productId={product.id} />
        </>
      )}

      <Footer />
    </div>
  );
}

function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<PublicReview[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    getReviews(productId).then((res) => setReviews(res.data));
  }, [productId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await submitReview({ productId, authorName: name, email, rating, body });
      setStatus("sent");
      setName("");
      setEmail("");
      setBody("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="wx-section" style={{ padding: "0 56px 90px", maxWidth: 720 }}>
      <h2 style={{ margin: "0 0 20px", fontFamily: serif, fontWeight: 300, fontSize: 30 }}>Reviews</h2>
      {reviews === null && <SkeletonBlock style={{ height: 80 }} />}
      {reviews && reviews.length === 0 && <p style={{ color: colors.textMuted, fontFamily: sans, fontSize: 14 }}>No reviews yet for this candle.</p>}
      {reviews && reviews.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 28 }}>
          {reviews.map((r) => (
            <div key={r.id} style={{ borderBottom: `1px solid ${colors.borderLight}`, paddingBottom: 18 }}>
              <div style={{ color: colors.goldText, fontSize: 13 }}>{STARS(r.rating)}</div>
              <p style={{ margin: "8px 0", fontSize: 15, lineHeight: 1.7, fontFamily: sans, color: colors.textBody }}>{r.body}</p>
              <span style={{ fontSize: 12, color: colors.textBody2, fontFamily: sans }}>{r.authorName}</span>
            </div>
          ))}
        </div>
      )}

      {status === "sent" ? (
        <p style={{ fontSize: 14, color: colors.textBody, fontFamily: sans }}>Thank you — your review is in for a quick look before it goes live.</p>
      ) : showForm ? (
        <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 420 }}>
          <div style={{ display: "flex", gap: 10 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                style={{ fontSize: 20, minWidth: 44, minHeight: 44, color: n <= rating ? colors.goldText : colors.borderInput, background: "none", border: "none", cursor: "pointer" }}
              >
                ★
              </button>
            ))}
          </div>
          <input required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} style={{ fontFamily: sans, fontSize: 14, padding: "12px 14px", border: `1px solid ${colors.borderInput}` }} />
          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ fontFamily: sans, fontSize: 14, padding: "12px 14px", border: `1px solid ${colors.borderInput}` }} />
          <textarea required placeholder="Tell us what you thought" rows={4} value={body} onChange={(e) => setBody(e.target.value)} style={{ fontFamily: sans, fontSize: 14, padding: "12px 14px", border: `1px solid ${colors.borderInput}`, resize: "vertical" }} />
          <button
            type="submit"
            disabled={status === "sending"}
            style={{ alignSelf: "flex-start", padding: "12px 28px", border: "none", background: colors.ink, color: "#F6E7C6", fontFamily: sans, fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase", cursor: "pointer" }}
          >
            {status === "sending" ? "Sending…" : "Submit review"}
          </button>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          style={{ padding: "12px 28px", border: `1px solid ${colors.gold}`, background: "transparent", color: colors.goldText, fontFamily: sans, fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase", cursor: "pointer" }}
        >
          Write a review
        </button>
      )}
    </section>
  );
}
