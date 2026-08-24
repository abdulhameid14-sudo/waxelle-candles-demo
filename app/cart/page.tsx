"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "../lib/cart";
import { CoverImage } from "../storefront/CoverImage";
import { Footer } from "../storefront/Footer";
import { fonts } from "../storefront/fonts-wrapper";
import { Header } from "../storefront/Header";
import { ErrorNote, SkeletonBlock } from "../storefront/Skeleton";
import { colors, inputStyle, sans, serif } from "../storefront/theme";

export default function CartPage() {
  const { lines, priced, loading, error, retry, removeLine, setQty, code, applyCode, removeCode } = useCart();
  const [codeInput, setCodeInput] = useState(code ?? "");

  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />

      <section className="wx-section" style={{ padding: "56px 56px 100px", maxWidth: 1100, margin: "0 auto" }}>
        <h1 style={{ margin: "0 0 8px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(32px, 6vw, 44px)" }}>Your cart</h1>
        <p style={{ margin: "0 0 40px", fontSize: 13, color: colors.textMuted, fontFamily: sans }}>
          <Link href="/#shop" style={{ display: "inline-block", padding: "12px 2px", margin: "-12px 0", color: colors.textMuted }}>
            ← Continue shopping
          </Link>
        </p>

        {lines.length === 0 && (
          <div style={{ padding: "60px 0", textAlign: "center", color: colors.textMuted, fontFamily: sans }}>
            <p style={{ fontSize: 16, marginBottom: 20 }}>Your cart is empty.</p>
            <Link
              href="/#shop"
              style={{ display: "inline-block", padding: "14px 32px", border: `1px solid ${colors.gold}`, color: colors.goldText, fontSize: 12, letterSpacing: ".2em", textTransform: "uppercase" }}
            >
              Shop candles
            </Link>
          </div>
        )}

        {lines.length > 0 && (
          <div className="wx-stack-tablet" style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 50, alignItems: "start" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {error && <ErrorNote message={error} onRetry={retry} />}
              {error && !priced && (
                <p style={{ padding: "16px 0", fontSize: 13, color: colors.textMuted, fontFamily: sans }}>
                  {lines.length} item{lines.length === 1 ? "" : "s"} still in your cart — they haven&apos;t been lost, we just couldn&apos;t reach the server to show details or a price.
                </p>
              )}
              {loading && !priced && <SkeletonBlock style={{ height: 300, marginTop: 12 }} />}
              {priced?.lines.map((line) => (
                <div
                  key={`${line.productId}::${line.variantId ?? ""}`}
                  className="wx-cart-line"
                  style={{ display: "grid", gridTemplateColumns: "90px 1fr auto", gap: 18, alignItems: "center", padding: "22px 0", borderBottom: `1px solid ${colors.borderLight}` }}
                >
                  <div className="wx-cart-line-img" style={{ position: "relative", width: 90, height: 90, background: colors.placeholder, overflow: "hidden" }}>
                    <CoverImage src={line.imageKey ? `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/uploads/${line.imageKey}` : null} alt={line.name} />
                  </div>
                  <div>
                    <div style={{ fontFamily: serif, fontSize: 20 }}>{line.name}</div>
                    <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 4, fontFamily: sans }}>EGP {(line.unitPrice / 100).toLocaleString()} each</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", border: `1px solid ${colors.borderInput}` }}>
                        <button className="wx-qty-btn" onClick={() => setQty(line.productId, line.qty - 1, line.variantId ?? undefined)} style={{ width: 32, height: 34, border: "none", background: "transparent", cursor: "pointer" }}>
                          −
                        </button>
                        <span style={{ width: 28, textAlign: "center", fontSize: 13, fontFamily: sans }}>{line.qty}</span>
                        <button
                          className="wx-qty-btn"
                          onClick={() => setQty(line.productId, line.qty + 1, line.variantId ?? undefined)}
                          disabled={line.qty >= line.stock}
                          style={{ width: 32, height: 34, border: "none", background: "transparent", cursor: line.qty >= line.stock ? "not-allowed" : "pointer" }}
                        >
                          +
                        </button>
                      </div>
                      <button
                        onClick={() => removeLine(line.productId, line.variantId ?? undefined)}
                        className="wx-tap-pad"
                        style={{ fontSize: 12, color: colors.textMuted, background: "none", border: "none", textDecoration: "underline", cursor: "pointer", fontFamily: sans }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div style={{ fontFamily: sans, fontSize: 15, color: colors.textBody, whiteSpace: "nowrap" }}>
                    EGP {(line.lineTotal / 100).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            <div className="wx-cart-summary" style={{ border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 16, position: "sticky", top: 100 }}>
              <div style={{ fontFamily: serif, fontSize: 22 }}>Order summary</div>

              <div style={{ display: "flex", gap: 8 }}>
                <input
                  placeholder="Discount code"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  style={{ ...inputStyle, flex: 1, padding: "11px 14px", fontSize: 13 }}
                />
                <button
                  onClick={() => applyCode(codeInput)}
                  style={{ padding: "0 16px", border: `1px solid ${colors.ink}`, background: "transparent", fontFamily: sans, fontSize: 12, cursor: "pointer" }}
                >
                  Apply
                </button>
              </div>
              {priced?.appliedDiscount && (
                <div style={{ fontSize: 12, color: colors.textMuted, fontFamily: sans, display: "flex", justifyContent: "space-between" }}>
                  <span>{priced.appliedDiscount.code} applied</span>
                  <button onClick={removeCode} style={{ background: "none", border: "none", textDecoration: "underline", cursor: "pointer", fontFamily: sans }}>
                    Remove
                  </button>
                </div>
              )}

              {priced && (
                <>
                  <SummaryRow label="Subtotal" value={priced.subtotalFormatted} />
                  {priced.discountTotal > 0 && <SummaryRow label="Discount" value={`−${priced.discountFormatted}`} />}
                  <SummaryRow label="Shipping" value={priced.shippingTotal === 0 ? "Free" : priced.shippingFormatted} />
                  {priced.freeShippingGapFormatted && (
                    <div style={{ fontSize: 12, color: colors.textMuted, fontFamily: sans }}>
                      {priced.freeShippingGapFormatted} away from free delivery
                    </div>
                  )}
                  <div style={{ borderTop: `1px solid ${colors.borderLight}`, paddingTop: 14 }}>
                    <SummaryRow label="Total" value={priced.totalFormatted} strong />
                  </div>
                </>
              )}

              <Link
                href="/checkout"
                style={{
                  textAlign: "center",
                  padding: "16px 24px",
                  border: "none",
                  background: colors.ink,
                  color: "#F6E7C6",
                  fontFamily: sans,
                  fontSize: 12,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                }}
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: strong ? 17 : 14, fontFamily: strong ? serif : sans, color: strong ? colors.ink : colors.textBody }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
