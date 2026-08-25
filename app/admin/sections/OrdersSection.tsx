"use client";

import { useEffect, useState } from "react";
import {
  ApiClientError,
  adminOrderPackingSlipUrl,
  adminOrderStatus,
  adminOrders,
  formatEgp,
  uploadUrl,
  type OrderRecord,
} from "../../lib/api";
import { CoverImage } from "../../storefront/CoverImage";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, font, inputStyle, statusPill, tabStyle } from "../theme";
import type { OrderStatus } from "../types";

const STATUS_TABS: ("All" | OrderStatus)[] = ["All", "pending", "packed", "shipped", "delivered", "cancelled", "refunded"];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "packed",
  packed: "shipped",
  shipped: "delivered",
  delivered: "refunded",
};

const CANCELLABLE_FROM: OrderStatus[] = ["pending", "packed"];

interface OrdersSectionProps {
  tab: "All" | OrderStatus;
  onTabChange: (tab: "All" | OrderStatus) => void;
  sel: number;
  onSelect: (index: number) => void;
}

export function OrdersSection({ tab, onTabChange, sel, onSelect }: OrdersSectionProps) {
  const [orders, setOrders] = useState<OrderRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setOrders(null);
    adminOrders({ status: tab === "All" ? undefined : tab, q: debouncedQ || undefined, per_page: 100 })
      .then((res) => {
        if (cancelled) return;
        setOrders(res.data);
        onSelect(0);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load orders.");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, debouncedQ]);

  async function advance(order: OrderRecord, status: OrderStatus) {
    setBusy(true);
    setActionError(null);
    try {
      const updated = await adminOrderStatus(order.id, status);
      setOrders((prev) => prev?.map((o) => (o.id === updated.id ? updated : o)) ?? prev);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Couldn't update this order.");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorNote message={error} />;

  if (!orders) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <SkeletonBlock style={{ height: 260 }} />
        <SkeletonBlock style={{ height: 340, maxWidth: 520 }} />
      </div>
    );
  }

  const detail: OrderRecord | undefined = orders[sel] ?? orders[0];
  const nextStatus = detail ? NEXT_STATUS[detail.status as OrderStatus] : undefined;
  const canCancel = detail ? CANCELLABLE_FROM.includes(detail.status as OrderStatus) : false;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ background: "#fff", border: `1px solid ${colors.border}` }}>
        <div style={{ display: "flex", gap: 8, padding: "16px 26px", borderBottom: `1px solid ${colors.borderLight}`, flexWrap: "wrap", alignItems: "center" }}>
          {STATUS_TABS.map((t) => (
            <button key={t} onClick={() => onTabChange(t)} style={tabStyle(t === tab)}>
              {t === "All" ? "All" : t}
            </button>
          ))}
          <input
            type="search"
            placeholder="Search order # or customer…"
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
                gridTemplateColumns: "130px 2.2fr 1fr 140px 160px",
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
              <span>Order</span>
              <span>Customer</span>
              <span>City</span>
              <span>Total</span>
              <span>Status</span>
            </div>
            {orders.length === 0 && <div style={{ padding: "26px", fontSize: 13, color: colors.textMuted2 }}>No orders in this status.</div>}
            {orders.map((o, index) => (
              <div
                key={o.id}
                role="button"
                tabIndex={0}
                aria-pressed={index === sel}
                onClick={() => onSelect(index)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(index);
                  }
                }}
                style={{
                  display: "grid",
                  gridTemplateColumns: "130px 2.2fr 1fr 140px 160px",
                  columnGap: 28,
                  alignItems: "center",
                  padding: "16px 26px",
                  borderBottom: `1px solid ${colors.borderLight}`,
                  fontSize: 14,
                  cursor: "pointer",
                  minHeight: 44,
                  background: index === sel ? "#F4EFE4" : "transparent",
                }}
              >
                <span style={{ color: colors.textBody }}>{o.orderNumber}</span>
                <span>{o.customerName}</span>
                <span style={{ fontSize: 13, color: colors.textBody }}>{o.city}</span>
                <span>{formatEgp(o.total)}</span>
                <span>
                  <span style={statusPill[o.status]}>{o.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {detail && (
        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: 26, maxWidth: 520 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <div style={{ fontFamily: font, fontSize: 24 }}>{detail.orderNumber}</div>
            <span style={statusPill[detail.status]}>{detail.status}</span>
          </div>
          <div style={{ fontSize: 13, color: colors.textMuted2, marginTop: 6 }}>
            {new Date(detail.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} &middot; {detail.city}
          </div>

          <div
            style={{
              marginTop: 22,
              paddingTop: 20,
              borderTop: `1px solid ${colors.borderLight}`,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            {detail.lines.map((l) => (
              <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 13 }}>
                <div style={{ position: "relative", width: 46, height: 46, background: colors.borderLight, overflow: "hidden", flexShrink: 0 }}>
                  <CoverImage src={l.imageKey ? uploadUrl(l.imageKey) : null} alt={l.name} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <span style={{ fontSize: 14 }}>{l.name}</span>
                  <span style={{ fontSize: 11, color: colors.textMuted2 }}>Qty {l.qty}</span>
                </div>
                <span style={{ marginLeft: "auto", fontSize: 13 }}>{formatEgp(l.unitPrice * l.qty)}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: `1px solid ${colors.borderLight}`,
              display: "flex",
              flexDirection: "column",
              gap: 9,
              fontSize: 13,
              color: colors.textBody,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal</span>
              <span>{formatEgp(detail.subtotal)}</span>
            </div>
            {detail.discountTotal > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Discount{detail.discountCode ? ` (${detail.discountCode})` : ""}</span>
                <span>−{formatEgp(detail.discountTotal)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Shipping</span>
              <span>{detail.shippingTotal === 0 ? "Free" : formatEgp(detail.shippingTotal)}</span>
            </div>
            {detail.codFee > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>COD fee</span>
                <span>{formatEgp(detail.codFee)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", color: colors.ink, fontSize: 16, marginTop: 6 }}>
              <span>Total</span>
              <span>{formatEgp(detail.total)}</span>
            </div>
          </div>

          {actionError && (
            <div style={{ marginTop: 16 }}>
              <ErrorNote message={actionError} />
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 24 }}>
            {nextStatus && (
              <button
                onClick={() => advance(detail, nextStatus)}
                disabled={busy}
                style={{
                  padding: 14,
                  border: "none",
                  background: colors.ink,
                  color: "#EFE3C8",
                  fontFamily: font,
                  fontSize: 11,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  cursor: busy ? "default" : "pointer",
                  opacity: busy ? 0.6 : 1,
                }}
              >
                Mark as {nextStatus}
              </button>
            )}
            <a
              href={adminOrderPackingSlipUrl(detail.id)}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "block",
                textAlign: "center",
                padding: 14,
                border: `1px solid ${colors.borderInput}`,
                background: "transparent",
                color: colors.textBody,
                fontFamily: font,
                fontSize: 11,
                letterSpacing: ".2em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Print packing slip
            </a>
            {canCancel && (
              <button
                onClick={() => advance(detail, "cancelled")}
                disabled={busy}
                style={{
                  padding: 14,
                  border: `1px solid ${colors.red}`,
                  background: "transparent",
                  color: colors.red,
                  fontFamily: font,
                  fontSize: 11,
                  letterSpacing: ".2em",
                  textTransform: "uppercase",
                  cursor: busy ? "default" : "pointer",
                  opacity: busy ? 0.6 : 1,
                }}
              >
                Cancel order
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
