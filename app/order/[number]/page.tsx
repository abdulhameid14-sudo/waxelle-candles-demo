"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getOrder, type OrderRecord } from "../../lib/api";
import { Footer } from "../../storefront/Footer";
import { fonts } from "../../storefront/fonts-wrapper";
import { Header } from "../../storefront/Header";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, inputStyle, sans, serif } from "../../storefront/theme";

export default function OrderConfirmationPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = use(params);
  const searchParams = useSearchParams();
  const phoneFromUrl = searchParams.get("phone") ?? "";

  const [phone, setPhone] = useState(phoneFromUrl);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!phoneFromUrl) return;
    lookup(phoneFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneFromUrl]);

  function lookup(withPhone: string) {
    setLoading(true);
    setError(null);
    getOrder(decodeURIComponent(number), withPhone)
      .then(setOrder)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Couldn't find that order."))
      .finally(() => setLoading(false));
  }

  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />
      <section className="wx-section" style={{ padding: "70px 56px 100px", maxWidth: 700, margin: "0 auto" }}>
        {!order && (
          <>
            <h1 style={{ margin: "0 0 10px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(28px, 5vw, 38px)" }}>Find your order</h1>
            <p style={{ margin: "0 0 30px", fontSize: 14, color: colors.textMuted, fontFamily: sans }}>
              Order {decodeURIComponent(number)} — enter the phone number used at checkout.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookup(phone);
              }}
              style={{ display: "flex", gap: 10, flexWrap: "wrap" }}
            >
              <input required placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
              <button
                type="submit"
                disabled={loading}
                style={{ padding: "0 26px", border: "none", background: colors.ink, color: "#F6E7C6", fontFamily: sans, fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase", cursor: "pointer" }}
              >
                {loading ? "…" : "Find"}
              </button>
            </form>
            {error && (
              <div style={{ marginTop: 20 }}>
                <ErrorNote message={error} />
              </div>
            )}
            {loading && !error && <SkeletonBlock style={{ height: 200, marginTop: 24 }} />}
          </>
        )}

        {order && (
          <>
            <div style={{ fontSize: 11, letterSpacing: ".3em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>Order confirmed</div>
            <h1 style={{ margin: "14px 0 6px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(28px, 5.5vw, 40px)" }}>Thank you, {order.customerName.split(" ")[0]}.</h1>
            <p style={{ margin: "0 0 34px", fontSize: 14, color: colors.textBody, fontFamily: sans, lineHeight: 1.7 }}>
              Order <strong>{order.orderNumber}</strong> is confirmed.
              {order.estimatedShipDate && (
                <>
                  {" "}
                  Estimated ship date{" "}
                  {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).format(new Date(order.estimatedShipDate))}
                  {order.estimatedDeliveryWindow ? ` · arriving ${order.estimatedDeliveryWindow}` : ""}.
                </>
              )}
            </p>

            <div style={{ border: `1px solid ${colors.border}`, padding: 26 }}>
              {order.lines.map((l) => (
                <div key={l.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontFamily: sans, padding: "8px 0" }}>
                  <span>
                    {l.name} × {l.qty}
                  </span>
                  <span>EGP {((l.unitPrice * l.qty) / 100).toLocaleString()}</span>
                </div>
              ))}
              <div style={{ borderTop: `1px solid ${colors.borderLight}`, marginTop: 10, paddingTop: 14, display: "flex", justifyContent: "space-between", fontFamily: serif, fontSize: 18 }}>
                <span>Total</span>
                <span>EGP {(order.total / 100).toLocaleString()}</span>
              </div>
            </div>

            <div style={{ marginTop: 24, fontSize: 13, color: colors.textMuted, fontFamily: sans, lineHeight: 1.8 }}>
              Shipping to {order.addressLine}, {order.city}, {order.governorate}
              <br />
              Status: {order.status}
              {order.isGift && order.giftNote && (
                <>
                  <br />
                  Gift note: &ldquo;{order.giftNote}&rdquo;
                </>
              )}
            </div>

            <Link href="/#shop" style={{ display: "inline-block", padding: "12px 2px", margin: "22px 0 -12px", fontSize: 12, letterSpacing: ".2em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
              Continue shopping →
            </Link>
          </>
        )}
      </section>
      <Footer />
    </div>
  );
}
