"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "../lib/cart";
import { colors, sans, serif } from "./theme";

const NAV_LINKS = [
  { href: "/#top", label: "Home" },
  { href: "/#shop", label: "Shop" },
  { href: "/#collections", label: "Collections" },
  { href: "/#reels", label: "Reels" },
  { href: "/#about", label: "About" },
  { href: "/#reviews", label: "Reviews" },
  { href: "/#contact", label: "Contact" },
];

export function Header() {
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 90);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className="wx-header"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 40,
        padding: scrolled ? "13px 56px" : "20px 56px",
        background: scrolled ? "rgba(251,246,238,0.9)" : "rgba(251,246,238,0)",
        backdropFilter: scrolled ? "blur(14px)" : "blur(0px)",
        borderBottom: `1px solid ${scrolled ? colors.border : "rgba(176,141,63,0)"}`,
        transition: "background .45s ease, padding .45s ease, border-color .45s ease, backdrop-filter .45s ease",
      }}
    >
      <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12 }} onClick={() => setMenuOpen(false)}>
        <span
          style={{
            display: "grid",
            placeItems: "center",
            width: 34,
            height: 34,
            border: "1px solid rgba(176,141,63,.55)",
            borderRadius: "50%",
            fontFamily: serif,
            fontSize: 19,
            color: colors.gold,
          }}
        >
          ✧
        </span>
        <span style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
          <span style={{ fontFamily: serif, fontSize: 27, letterSpacing: ".06em" }}>Waxelle</span>
          <span style={{ fontSize: 9, letterSpacing: ".42em", color: colors.goldMuted, marginTop: 4 }}>BY MAHY</span>
        </span>
      </Link>

      <nav className="wx-nav-links" style={{ display: "flex", gap: 28, fontSize: 12.5, letterSpacing: ".16em", textTransform: "uppercase", fontFamily: sans }}>
        {NAV_LINKS.map((link) => (
          <Link key={link.label} href={link.href} style={{ paddingBottom: 4, borderBottom: "1px solid transparent" }}>
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="wx-header-icons" style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 15, color: colors.textBody }}>
        <Link
          href="/#shop"
          className="wx-header-cta"
          tabIndex={scrolled ? undefined : -1}
          aria-hidden={!scrolled}
          style={{
            padding: "11px 22px",
            background: colors.ink,
            color: colors.cream,
            fontSize: 11,
            letterSpacing: ".2em",
            textTransform: "uppercase",
            fontFamily: sans,
            opacity: scrolled ? 1 : 0,
            transform: scrolled ? "translateY(0)" : "translateY(-6px)",
            pointerEvents: scrolled ? "auto" : "none",
            transition: "opacity .45s ease, transform .45s ease",
          }}
        >
          Shop
        </Link>
        <Link href="/quiz" className="wx-icon-tap wx-icon-desktop-only" style={{ cursor: "pointer", color: colors.textBody }} title="Scent quiz">
          ♡
        </Link>
        <Link href="/cart" className="wx-icon-tap" style={{ position: "relative", cursor: "pointer", color: colors.textBody }} title="Cart">
          □
          <span
            style={{
              position: "absolute",
              top: -8,
              right: -11,
              minWidth: 17,
              height: 17,
              display: "grid",
              placeItems: "center",
              borderRadius: "50%",
              background: colors.gold,
              // white-on-gold was ~3.1:1 (fails AA); ink-on-gold is 5.06:1.
              color: colors.ink,
              fontSize: 10,
              padding: "0 3px",
              fontFamily: sans,
            }}
          >
            {count}
          </span>
        </Link>
        <button
          ref={menuToggleRef}
          className="wx-nav-toggle wx-icon-tap"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          style={{
            border: "none",
            background: "transparent",
            color: colors.ink,
            fontSize: 20,
            cursor: "pointer",
            lineHeight: 1,
          }}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      <nav
        className={`wx-nav-mobile${menuOpen ? " wx-open" : ""}`}
        style={{
          position: "absolute",
          top: "100%",
          left: 0,
          right: 0,
          flexDirection: "column",
          background: colors.cream,
          borderBottom: `1px solid ${colors.border}`,
          padding: "8px 20px 18px",
          fontFamily: sans,
        }}
      >
        {[...NAV_LINKS, { href: "/quiz", label: "Scent quiz" }].map((link) => (
          <Link
            key={link.label}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            style={{
              padding: "14px 4px",
              fontSize: 14,
              letterSpacing: ".1em",
              textTransform: "uppercase",
              borderBottom: `1px solid ${colors.borderLight}`,
              color: colors.textBody,
            }}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
