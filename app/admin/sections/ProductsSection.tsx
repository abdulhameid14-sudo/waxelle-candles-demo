"use client";

import { useEffect, useState } from "react";
import { ApiClientError, adminProducts, adminSetProductLive, adminSetProductStock, formatEgp, type AdminProduct } from "../../lib/api";
import { CoverImage } from "../../storefront/CoverImage";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, font } from "../theme";

export function ProductsSection() {
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminProducts({ per_page: 100 })
      .then((res) => {
        if (!cancelled) setProducts(res.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load products.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleLive(product: AdminProduct) {
    setBusyId(product.id);
    setActionError(null);
    try {
      const updated = await adminSetProductLive(product.id, !product.isLive);
      setProducts((prev) => prev?.map((p) => (p.id === updated.id ? updated : p)) ?? prev);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Couldn't update this product.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateStock(product: AdminProduct, stock: number) {
    if (Number.isNaN(stock) || stock < 0 || stock === product.stock) return;
    setBusyId(product.id);
    setActionError(null);
    try {
      const updated = await adminSetProductStock(product.id, stock);
      setProducts((prev) => prev?.map((p) => (p.id === updated.id ? updated : p)) ?? prev);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Couldn't update stock.");
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <ErrorNote message={error} />;

  if (!products) {
    return <SkeletonBlock style={{ height: 400 }} />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {actionError && <ErrorNote message={actionError} />}
      <div style={{ background: "#fff", border: `1px solid ${colors.border}` }}>
        <div className="wx-table-scroll">
          <div className="wx-table-min">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "2.4fr 1fr 130px 110px 110px",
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
              <span>Product</span>
              <span>Category</span>
              <span>Price</span>
              <span>Stock</span>
              <span>Live</span>
            </div>

            {products.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "2.4fr 1fr 130px 110px 110px",
                  columnGap: 28,
                  alignItems: "center",
                  padding: "14px 26px",
                  borderBottom: `1px solid ${colors.borderLight}`,
                  fontSize: 14,
                  opacity: busyId === p.id ? 0.6 : 1,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 13 }}>
                  <div style={{ position: "relative", width: 44, height: 44, background: colors.borderLight, overflow: "hidden", flexShrink: 0 }}>
                    <CoverImage src={p.image} alt={p.name} category={p.category} />
                  </div>
                  {p.name}
                </span>
                <span style={{ fontSize: 13, color: colors.textBody, textTransform: "capitalize" }}>{p.category}</span>
                <span>{formatEgp(p.price)}</span>
                <input
                  type="number"
                  min={0}
                  defaultValue={p.stock}
                  disabled={busyId === p.id}
                  onBlur={(e) => updateStock(p, Number(e.target.value))}
                  aria-label={`${p.name} stock`}
                  style={{
                    width: 64,
                    padding: "10px 8px",
                    fontFamily: font,
                    fontSize: 14,
                    border: `1px solid ${colors.borderInput}`,
                    background: colors.cream,
                    color: p.stock === 0 ? colors.red : p.stock < 5 ? colors.amberText : colors.ink,
                  }}
                />
                <span
                  role="switch"
                  aria-checked={p.isLive}
                  aria-label={`${p.name} live`}
                  tabIndex={0}
                  onClick={() => toggleLive(p)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleLive(p);
                    }
                  }}
                  style={{ display: "inline-flex", alignItems: "center", padding: 12, margin: -12, cursor: "pointer" }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      width: 38,
                      height: 20,
                      padding: 2,
                      borderRadius: 2,
                      background: p.isLive ? colors.green : "#DAD4C7",
                      justifyContent: p.isLive ? "flex-end" : "flex-start",
                    }}
                  >
                    <span style={{ display: "block", width: 16, height: 16, borderRadius: "50%", background: "#fff" }} />
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
