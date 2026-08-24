"use client";

import { useEffect, useState } from "react";
import { adminCustomerStats, adminCustomers, formatEgp, type AdminCustomer } from "../../lib/api";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, inputStyle, segmentPill, tabStyle } from "../theme";
import type { CustomerSegment } from "../types";

const SEGMENT_TABS: ("All" | CustomerSegment)[] = ["All", "vip", "repeat", "new", "wholesale"];

interface CustomersSectionProps {
  seg: "All" | CustomerSegment;
  onSegChange: (seg: "All" | CustomerSegment) => void;
}

export function CustomersSection({ seg, onSegChange }: CustomersSectionProps) {
  const [customers, setCustomers] = useState<AdminCustomer[] | null>(null);
  const [stats, setStats] = useState<{ totalCustomers: number; repeatRate: number; topSpenders: AdminCustomer[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setCustomers(null);
    Promise.all([adminCustomers({ segment: seg === "All" ? undefined : seg, q: debouncedQ || undefined, per_page: 100 }), adminCustomerStats()])
      .then(([list, s]) => {
        if (cancelled) return;
        setCustomers(list.data);
        setStats(s);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load customers.");
      });
    return () => {
      cancelled = true;
    };
  }, [seg, debouncedQ]);

  if (error) return <ErrorNote message={error} />;

  if (!customers || !stats) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <SkeletonBlock style={{ height: 300 }} />
        <SkeletonBlock style={{ height: 180 }} />
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ background: "#fff", border: `1px solid ${colors.border}` }}>
        <div style={{ display: "flex", gap: 8, padding: "16px 26px", borderBottom: `1px solid ${colors.borderLight}`, flexWrap: "wrap", alignItems: "center" }}>
          {SEGMENT_TABS.map((t) => (
            <button key={t} onClick={() => onSegChange(t)} style={tabStyle(t === seg)}>
              {t === "All" ? "All" : t}
            </button>
          ))}
          <input
            type="search"
            placeholder="Search name or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ ...inputStyle, marginLeft: "auto", maxWidth: 240, padding: "10px 14px", fontSize: 13 }}
          />
        </div>
        <div className="wx-table-scroll">
          <div className="wx-table-min">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "2.2fr 1fr 90px 150px 150px",
                columnGap: 28,
                padding: "13px 26px",
                background: colors.cream,
                fontSize: 11,
                letterSpacing: ".18em",
                textTransform: "uppercase",
                color: colors.textMuted2,
                borderBottom: `1px solid ${colors.borderLight}`,
              }}
            >
              <span>Customer</span>
              <span>City</span>
              <span>Orders</span>
              <span>Lifetime</span>
              <span>Segment</span>
            </div>
            {customers.length === 0 && <div style={{ padding: "26px", fontSize: 13, color: colors.textMuted2 }}>No customers in this segment.</div>}
            {customers.map((c) => (
              <div
                key={c.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "2.2fr 1fr 90px 150px 150px",
                  columnGap: 28,
                  alignItems: "center",
                  padding: "15px 26px",
                  borderBottom: `1px solid ${colors.borderLight}`,
                  fontSize: 14,
                }}
              >
                <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <span>{c.name}</span>
                  <span style={{ fontSize: 12, color: colors.textMuted2 }}>{c.email}</span>
                </span>
                <span style={{ fontSize: 13, color: colors.textBody }}>{c.city ?? "—"}</span>
                <span>{c.ordersCount}</span>
                <span>{formatEgp(c.lifetimeSpend)}</span>
                <span>
                  <span style={segmentPill[c.segment]}>{c.segment}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="wx-admin-two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, alignItems: "start" }}>
        <div style={{ background: colors.ink, color: colors.cream, padding: 26 }}>
          <div style={{ fontSize: 11, letterSpacing: ".2em", textTransform: "uppercase", color: colors.goldLight }}>
            Repeat rate
          </div>
          <div style={{ fontSize: 40, fontWeight: 700, marginTop: 10, lineHeight: 1 }}>{Math.round(stats.repeatRate * 100)}%</div>
          <div style={{ fontSize: 13, color: "rgba(251,248,242,.7)", marginTop: 8, lineHeight: 1.7 }}>
            Of {stats.totalCustomers.toLocaleString()} customers, {Math.round(stats.totalCustomers * stats.repeatRate).toLocaleString()} have ordered more than once.
          </div>
        </div>
        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 22 }}>Top spenders</div>
          {stats.topSpenders.length === 0 && <span style={{ fontSize: 13, color: colors.textMuted2 }}>No orders yet.</span>}
          {stats.topSpenders.map((c, i) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  background: colors.amberBg,
                  color: colors.amber,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 12,
                }}
              >
                {i + 1}
              </span>
              <span>{c.name}</span>
              <span style={{ marginLeft: "auto", color: colors.textBody }}>{formatEgp(c.lifetimeSpend)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
