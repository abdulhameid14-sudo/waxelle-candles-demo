"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { checkout, priceCart, ApiClientError, type PricedCart } from "../lib/api";
import { useCart } from "../lib/cart";
import { Footer } from "../storefront/Footer";
import { fonts } from "../storefront/fonts-wrapper";
import { Header } from "../storefront/Header";
import { ErrorNote } from "../storefront/Skeleton";
import { colors, inputStyle, sans, serif } from "../storefront/theme";

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, priced, code, clear } = useCart();
  const [form, setForm] = useState({ name: "", email: "", phone: "", addressLine: "", city: "", governorate: "" });
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "card" | "instapay">("cod");
  const [isGift, setIsGift] = useState(false);
  const [giftNote, setGiftNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutPriced, setCheckoutPriced] = useState<PricedCart | null>(null);

  // Re-price whenever the payment method changes, so the summary reflects
  // the COD handling fee before the order is actually placed.
  useEffect(() => {
    if (lines.length === 0) return;
    let cancelled = false;
    priceCart({ lines, code: code ?? undefined, paymentMethod })
      .then((result) => {
        if (!cancelled) setCheckoutPriced(result);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [lines, code, paymentMethod]);

  const summary = checkoutPriced ?? priced;

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey =
        window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const order = await checkout(
        {
          lines,
          code: code ?? undefined,
          customer: form,
          paymentMethod,
          isGift,
          giftNote: isGift ? giftNote : undefined,
        },
        idempotencyKey,
      );
      clear();
      router.push(`/order/${encodeURIComponent(order.orderNumber)}?phone=${encodeURIComponent(order.customerPhone)}`);
    } catch (err) {
      if (err instanceof ApiClientError) setError(err.message);
      else setError("Something went wrong placing your order — please try again.");
      setSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
        <Header />
        <div className="wx-section" style={{ padding: "80px 56px", textAlign: "center", fontFamily: sans, color: colors.textMuted }}>
          <h1 style={{ margin: "0 0 12px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(28px, 5vw, 36px)", color: colors.ink }}>Checkout</h1>
          <p style={{ fontSize: 16, marginBottom: 20 }}>Your cart is empty.</p>
          <Link
            href="/#shop"
            style={{ display: "inline-block", padding: "14px 32px", border: `1px solid ${colors.gold}`, color: colors.goldText, fontSize: 12, letterSpacing: ".2em", textTransform: "uppercase" }}
          >
            Shop candles
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />
      <section className="wx-section" style={{ padding: "56px 56px 100px", maxWidth: 1100, margin: "0 auto" }}>
        <h1 style={{ margin: "0 0 40px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(32px, 6vw, 44px)" }}>Checkout</h1>

        <div className="wx-stack-tablet" style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 50, alignItems: "start" }}>
          <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontFamily: serif, fontSize: 20 }}>Delivery details</div>
            <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <input required placeholder="Full name" value={form.name} onChange={(e) => update("name", e.target.value)} style={inputStyle} />
              <input required type="email" placeholder="Email" value={form.email} onChange={(e) => update("email", e.target.value)} style={inputStyle} />
            </div>
            <input required placeholder="Phone (e.g. +2010...)" value={form.phone} onChange={(e) => update("phone", e.target.value)} style={inputStyle} />
            <input required placeholder="Address" value={form.addressLine} onChange={(e) => update("addressLine", e.target.value)} style={inputStyle} />
            <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <input required placeholder="City" value={form.city} onChange={(e) => update("city", e.target.value)} style={inputStyle} />
              <input required placeholder="Governorate" value={form.governorate} onChange={(e) => update("governorate", e.target.value)} style={inputStyle} />
            </div>

            <div style={{ fontFamily: serif, fontSize: 20, marginTop: 10 }}>Payment</div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {(["cod", "card", "instapay"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  aria-pressed={m === paymentMethod}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    padding: "13px 0",
                    border: `1px solid ${m === paymentMethod ? colors.gold : colors.borderInput}`,
                    background: m === paymentMethod ? colors.gold : "transparent",
                    // white-on-gold was ~3.1:1 (fails AA); ink-on-gold is 5.06:1.
                    color: m === paymentMethod ? colors.ink : colors.textBody,
                    fontFamily: sans,
                    fontSize: 12,
                    letterSpacing: ".12em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  {m === "cod" ? "Cash on delivery" : m === "card" ? "Card" : "Instapay"}
                </button>
              ))}
            </div>
            {paymentMethod === "card" && (
              <p style={{ fontSize: 12, color: colors.textMuted, fontFamily: sans, lineHeight: 1.6 }}>
                Card payment is a placeholder in this build — the order will be recorded as unpaid, same as the others.
              </p>
            )}

            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: colors.textBody, fontFamily: sans, marginTop: 8 }}>
              <input type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />
              This is a gift
            </label>
            {isGift && (
              <textarea
                placeholder="Gift note"
                rows={3}
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            )}

            {error && <ErrorNote message={error} />}

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 10,
                padding: "17px 24px",
                border: "none",
                background: colors.ink,
                color: "#F6E7C6",
                fontFamily: sans,
                fontSize: 12,
                letterSpacing: ".22em",
                textTransform: "uppercase",
                cursor: submitting ? "default" : "pointer",
                opacity: submitting ? 0.6 : 1,
              }}
            >
              {submitting ? "Placing order…" : "Place order"}
            </button>
          </form>

          <div style={{ border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontFamily: serif, fontSize: 22 }}>Order summary</div>
            {summary?.lines.map((l) => (
              <div key={`${l.productId}::${l.variantId ?? ""}`} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontFamily: sans, color: colors.textBody }}>
                <span>
                  {l.name} × {l.qty}
                </span>
                <span>EGP {(l.lineTotal / 100).toLocaleString()}</span>
              </div>
            ))}
            {summary && (
              <>
                <div style={{ borderTop: `1px solid ${colors.borderLight}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                  <Row label="Subtotal" value={summary.subtotalFormatted} />
                  {summary.discountTotal > 0 && <Row label="Discount" value={`−${summary.discountFormatted}`} />}
                  <Row label="Shipping" value={summary.shippingTotal === 0 ? "Free" : summary.shippingFormatted} />
                  {summary.codFee > 0 && <Row label="COD fee" value={`EGP ${(summary.codFee / 100).toLocaleString()}`} />}
                </div>
                <div style={{ borderTop: `1px solid ${colors.borderLight}`, paddingTop: 12 }}>
                  <Row label="Total" value={summary.totalFormatted} strong />
                </div>
              </>
            )}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: strong ? 17 : 13, fontFamily: strong ? serif : sans, color: strong ? colors.ink : colors.textBody }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
