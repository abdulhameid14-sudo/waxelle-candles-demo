import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "../../storefront/Footer";
import { fonts } from "../../storefront/fonts-wrapper";
import { Header } from "../../storefront/Header";
import { colors, sans, serif } from "../../storefront/theme";

export const metadata: Metadata = { title: "Candle not found" };

export default function ProductNotFound() {
  return (
    <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans }}>
      <Header />
      <div className="wx-section" style={{ padding: "110px 56px 130px", textAlign: "center" }}>
        <span style={{ fontSize: 11, letterSpacing: ".36em", textTransform: "uppercase", color: colors.goldText, fontFamily: sans }}>
          404
        </span>
        <h1 style={{ margin: "14px 0 0", fontFamily: serif, fontWeight: 300, fontSize: "clamp(30px, 5vw, 48px)" }}>
          We couldn&rsquo;t find that candle
        </h1>
        <p style={{ margin: "18px auto 0", maxWidth: 440, fontSize: 15, lineHeight: 1.8, color: colors.textBody }}>
          It may have sold out for good or the link might be off. Have a look at what&rsquo;s currently in the shop instead.
        </p>
        <Link
          href="/#shop"
          style={{
            display: "inline-block",
            marginTop: 32,
            padding: "16px 38px",
            background: colors.ink,
            color: colors.cream,
            fontSize: 12,
            letterSpacing: ".24em",
            textTransform: "uppercase",
            fontFamily: sans,
          }}
        >
          Shop candles
        </Link>
      </div>
      <Footer />
    </div>
  );
}
