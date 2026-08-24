"use client";

import { useEffect, useState } from "react";
import { adminDashboard, adminOrders, formatEgp, type AdminDashboard, type OrderRecord } from "../../lib/api";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, font, statusPill } from "../theme";
import type { AdminPage } from "../types";

export function DashboardSection({ onNavigate }: { onNavigate: (page: AdminPage) => void }) {
  const [dash, setDash] = useState<AdminDashboard | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    Promise.all([adminDashboard(), adminOrders({ per_page: 6 })])
      .then(([dashboard, orders]) => {
        if (cancelled) return;
        setDash(dashboard);
        setRecentOrders(orders.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load the dashboard.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNote message={error} />;

  if (!dash || !recentOrders) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div className="wx-grid-4-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 18 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} style={{ height: 108 }} />
          ))}
        </div>
        <SkeletonBlock style={{ height: 280 }} />
        <SkeletonBlock style={{ height: 300 }} />
      </div>
    );
  }

  const maxRevenue = Math.max(1, ...dash.salesSeries.map((w) => w.revenue));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      {dash.failedJobs.length > 0 && (
        <div style={{ background: colors.amberBg, color: colors.amber, border: `1px solid ${colors.amber}`, padding: "14px 20px", fontSize: 13 }}>
          {dash.failedJobs.length} background email job{dash.failedJobs.length === 1 ? "" : "s"} failed after retrying (most recent: {dash.failedJobs[0]!.name}) — check the mail configuration.
        </div>
      )}

      <div className="wx-grid-4-2-1" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 18 }}>
        <StatCard
          label="Revenue · 30d"
          value={(dash.revenue30d / 100).toLocaleString()}
          prefix="EGP"
          note={deltaNote(dash.revenueDeltaPct)}
          noteColor={deltaColor(dash.revenueDeltaPct)}
        />
        <StatCard label="Orders" value={dash.orderCount.toLocaleString()} note={`${dash.awaitingPackCount} awaiting pack`} noteColor={colors.textMuted2} />
        <StatCard label="New customers" value={dash.newCustomers.toLocaleString()} note="Last 30 days" noteColor={colors.textMuted2} />
        <StatCard label="Avg. order value" value={(dash.aov / 100).toLocaleString()} prefix="EGP" note="Last 30 days" noteColor={colors.textMuted2} />
      </div>

      <div className="wx-admin-two-col" style={{ display: "grid", gridTemplateColumns: "1.55fr 1fr", gap: 18 }}>
        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: "24px 26px" }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 20 }}>
            <div style={{ fontFamily: font, fontSize: 24 }}>Sales trend</div>
            <div style={{ fontSize: 11, letterSpacing: ".18em", textTransform: "uppercase", color: colors.textMuted2 }}>
              Last {dash.salesSeries.length} weeks
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 10,
              height: 210,
              marginTop: 26,
              paddingTop: 10,
              borderBottom: `1px solid ${colors.border}`,
            }}
          >
            {dash.salesSeries.map((w) => {
              const pct = Math.max(2, Math.round((w.revenue / maxRevenue) * 100));
              return (
                <div
                  key={w.weekStart}
                  title={`${w.weekStart} · ${formatEgp(w.revenue)}`}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    gap: 8,
                    height: "100%",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: `${pct}%`,
                      background: "linear-gradient(to top,#A98442,#DFC48A)",
                      opacity: 0.55 + pct / 250,
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 10,
              fontSize: 11,
              color: colors.textMuted2,
              letterSpacing: ".1em",
            }}
          >
            <span>{dash.salesSeries[0]?.weekStart}</span>
            <span>{dash.salesSeries[dash.salesSeries.length - 1]?.weekStart}</span>
          </div>
        </div>

        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: "24px 26px" }}>
          <div style={{ fontFamily: font, fontSize: 24 }}>Top sellers</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 22 }}>
            {dash.topSellers.length === 0 && (
              <span style={{ fontSize: 13, color: colors.textMuted2 }}>No sales in the last 30 days yet.</span>
            )}
            {dash.topSellers.map((t) => (
              <div key={t.productId} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                  <span style={{ fontSize: 14 }}>{t.name}</span>
                  <span style={{ fontSize: 11, color: colors.textMuted2, letterSpacing: ".06em" }}>{t.qty} sold</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ background: "#fff", border: `1px solid ${colors.border}` }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 26px",
            borderBottom: `1px solid ${colors.borderLight}`,
          }}
        >
          <div style={{ fontFamily: font, fontSize: 24 }}>Recent orders</div>
          <button
            onClick={() => onNavigate("Orders")}
            style={{
              border: `1px solid ${colors.borderInput}`,
              background: "transparent",
              padding: "9px 18px",
              fontFamily: font,
              fontSize: 11,
              letterSpacing: ".18em",
              textTransform: "uppercase",
              color: colors.textBody,
              cursor: "pointer",
            }}
          >
            View all
          </button>
        </div>
        <div className="wx-table-scroll">
          <div className="wx-table-min">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "130px 1.2fr 1.4fr 130px 150px 110px",
                padding: "13px 26px",
                background: colors.cream,
                fontSize: 11,
                letterSpacing: ".18em",
                textTransform: "uppercase",
                color: colors.textMuted2,
                borderBottom: `1px solid ${colors.borderLight}`,
              }}
            >
              <span>Order</span>
              <span>Customer</span>
              <span>Items</span>
              <span>Total</span>
              <span>Status</span>
              <span>Date</span>
            </div>
            {recentOrders.length === 0 && (
              <div style={{ padding: "26px", fontSize: 13, color: colors.textMuted2 }}>No orders yet.</div>
            )}
            {recentOrders.map((o) => (
              <div
                key={o.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "130px 1.2fr 1.4fr 130px 150px 110px",
                  alignItems: "center",
                  padding: "16px 26px",
                  borderBottom: `1px solid ${colors.borderLight}`,
                  fontSize: 14,
                }}
              >
                <span style={{ color: colors.textMuted2 }}>{o.orderNumber}</span>
                <span>{o.customerName}</span>
                <span style={{ color: colors.textBody, fontSize: 13 }}>{itemsSummary(o)}</span>
                <span>{formatEgp(o.total)}</span>
                <span>
                  <span style={statusPill[o.status]}>{o.status}</span>
                </span>
                <span style={{ color: colors.textMuted2, fontSize: 13 }}>
                  {new Date(o.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function itemsSummary(o: OrderRecord): string {
  const qty = o.lines.reduce((s, l) => s + l.qty, 0);
  return `${qty} piece${qty === 1 ? "" : "s"}`;
}

function deltaNote(pct: number | null): string {
  if (pct === null) return "No data for prior period";
  return `${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}% vs prior 30d`;
}

function deltaColor(pct: number | null): string {
  if (pct === null) return colors.textMuted2;
  return pct >= 0 ? colors.green : colors.amberText;
}

function StatCard({
  label,
  value,
  prefix,
  note,
  noteColor,
}: {
  label: string;
  value: string;
  prefix?: string;
  note: string;
  noteColor: string;
}) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: "22px 24px" }}>
      <div style={{ fontSize: 11, letterSpacing: ".2em", textTransform: "uppercase", color: colors.textMuted2 }}>
        {label}
      </div>
      <div style={{ fontFamily: font, fontSize: 38, marginTop: 10, lineHeight: 1, whiteSpace: "nowrap" }}>
        {prefix && <span style={{ fontSize: 20, color: colors.textMuted }}>{prefix} </span>}
        {value}
      </div>
      <div style={{ fontSize: 12, color: noteColor, marginTop: 6 }}>{note}</div>
    </div>
  );
}
