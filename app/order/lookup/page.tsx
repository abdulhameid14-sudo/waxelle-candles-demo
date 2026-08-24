"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Footer } from "../../storefront/Footer";
import { fonts } from "../../storefront/fonts-wrapper";
import { Header } from "../../storefront/Header";
import { colors, inputStyle, sans, serif } from "../../storefront/theme";

export default function OrderLookupPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const normalized = orderNumber.trim().startsWith("#") ? orderNumber.trim() : `#${orderNumber.trim()}`;
    router.push(`/order/${encodeURIComponent(normalized)}?phone=${encodeURIComponent(phone.trim())}`);
  }

  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />
      <section className="wx-section" style={{ padding: "70px 56px 100px", maxWidth: 520, margin: "0 auto" }}>
        <h1 style={{ margin: "0 0 10px", fontFamily: serif, fontWeight: 300, fontSize: "clamp(28px, 5vw, 38px)" }}>Track an order</h1>
        <p style={{ margin: "0 0 30px", fontSize: 14, color: colors.textMuted, fontFamily: sans }}>
          Enter your order number and the phone number used at checkout.
        </p>
        <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <input required placeholder="Order number (e.g. WX-2841)" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} style={inputStyle} />
          <input required placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
          <button
            type="submit"
            style={{ padding: "15px 24px", border: "none", background: colors.ink, color: "#F6E7C6", fontFamily: sans, fontSize: 12, letterSpacing: ".2em", textTransform: "uppercase", cursor: "pointer" }}
          >
            Find order
          </button>
        </form>
      </section>
      <Footer />
    </div>
  );
}
