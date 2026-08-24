"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiClientError, adminCreateDiscount, adminDeleteDiscount, adminDiscounts, adminUpdateDiscount, formatEgp, type AdminDiscount } from "../../lib/api";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { codePill, colors, font, inputStyle } from "../theme";

const TYPE_LABELS: Record<AdminDiscount["type"], string> = {
  percent: "Percent off",
  fixed: "Fixed amount",
  free_shipping: "Free delivery",
  gift_with_order: "Gift with order",
};

const emptyForm = {
  code: "",
  type: "percent" as AdminDiscount["type"],
  value: "",
  startsAt: "",
  endsAt: "",
  minSpend: "",
  firstOrderOnly: false,
  usageLimit: "",
};

export function DiscountsSection() {
  const [discounts, setDiscounts] = useState<AdminDiscount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  function load() {
    setError(null);
    adminDiscounts({ per_page: 100 })
      .then((res) => setDiscounts(res.data))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Couldn't load discount codes."));
  }

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const needsValue = form.type === "percent" || form.type === "fixed";
      const rawValue = Number(form.value || 0);
      if (needsValue && (!form.value || Number.isNaN(rawValue) || rawValue <= 0)) {
        throw new Error(form.type === "percent" ? "Enter a percentage." : "Enter an amount in EGP.");
      }
      const value = form.type === "percent" ? Math.round(rawValue) : form.type === "fixed" ? Math.round(rawValue * 100) : 0;
      await adminCreateDiscount({
        code: form.code.trim(),
        type: form.type,
        value,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        minSpend: form.minSpend ? Math.round(Number(form.minSpend) * 100) : null,
        firstOrderOnly: form.firstOrderOnly,
        usageLimit: form.usageLimit ? Math.round(Number(form.usageLimit)) : null,
      });
      setForm(emptyForm);
      load();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : err instanceof Error ? err.message : "Couldn't create this code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleDisabled(d: AdminDiscount) {
    setRowBusyId(d.id);
    setRowError(null);
    try {
      await adminUpdateDiscount(d.id, { disabled: !d.disabled });
      load();
    } catch (err) {
      setRowError(err instanceof ApiClientError ? err.message : "Couldn't update this code.");
    } finally {
      setRowBusyId(null);
    }
  }

  async function remove(d: AdminDiscount) {
    if (!window.confirm(`Delete discount code ${d.code}? This can't be undone.`)) return;
    setRowBusyId(d.id);
    setRowError(null);
    try {
      await adminDeleteDiscount(d.id);
      load();
    } catch (err) {
      setRowError(err instanceof ApiClientError ? err.message : "Couldn't delete this code.");
    } finally {
      setRowBusyId(null);
    }
  }

  if (error) return <ErrorNote message={error} />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {rowError && <ErrorNote message={rowError} />}
      {!discounts && <SkeletonBlock style={{ height: 240 }} />}

      {discounts && (
        <div style={{ background: "#fff", border: `1px solid ${colors.border}` }}>
          <div className="wx-table-scroll">
            <div className="wx-table-min">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.1fr 1.8fr 90px 1.3fr 120px 190px",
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
                <span>Code</span>
                <span>Reward</span>
                <span>Used</span>
                <span>Window</span>
                <span>State</span>
                <span>Actions</span>
              </div>
              {discounts.length === 0 && <div style={{ padding: "26px", fontSize: 13, color: colors.textMuted2 }}>No discount codes yet.</div>}
              {discounts.map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.1fr 1.8fr 90px 1.3fr 120px 190px",
                    columnGap: 28,
                    alignItems: "center",
                    padding: "16px 26px",
                    borderBottom: `1px solid ${colors.borderLight}`,
                    fontSize: 14,
                    opacity: rowBusyId === d.id ? 0.6 : 1,
                  }}
                >
                  <span style={{ letterSpacing: ".1em" }}>{d.code}</span>
                  <span style={{ fontSize: 13, color: colors.textBody }}>{rewardLabel(d)}</span>
                  <span>{d.usedCount}{d.usageLimit ? `/${d.usageLimit}` : ""}</span>
                  <span style={{ fontSize: 13, color: colors.textMuted2 }}>{windowLabel(d)}</span>
                  <span>
                    <span style={codePill[d.state]}>{d.state}</span>
                  </span>
                  <span style={{ display: "flex", gap: 10 }}>
                    <button
                      onClick={() => toggleDisabled(d)}
                      disabled={rowBusyId === d.id}
                      style={{ background: "none", border: "none", padding: 0, fontSize: 12, color: colors.textBody, textDecoration: "underline", cursor: rowBusyId === d.id ? "default" : "pointer", fontFamily: font }}
                    >
                      {d.disabled ? "Enable" : "Disable"}
                    </button>
                    <button
                      onClick={() => remove(d)}
                      disabled={rowBusyId === d.id}
                      style={{ background: "none", border: "none", padding: 0, fontSize: 12, color: colors.red, textDecoration: "underline", cursor: rowBusyId === d.id ? "default" : "pointer", fontFamily: font }}
                    >
                      Delete
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="wx-discount-form"
        style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 16, maxWidth: 520 }}
      >
        <div style={{ fontSize: 24 }}>New code</div>
        <input
          placeholder="CODE"
          value={form.code}
          onChange={(e) => update("code", e.target.value.toUpperCase())}
          required
          style={{ ...inputStyle, letterSpacing: ".12em" }}
        />
        <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <select aria-label="Discount type" value={form.type} onChange={(e) => update("type", e.target.value as AdminDiscount["type"])} style={inputStyle}>
            {(Object.keys(TYPE_LABELS) as AdminDiscount["type"][]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <input
            placeholder={form.type === "percent" ? "Value (%)" : "Value (EGP)"}
            value={form.value}
            onChange={(e) => update("value", e.target.value)}
            disabled={form.type === "free_shipping" || form.type === "gift_with_order"}
            style={inputStyle}
          />
        </div>
        <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <input type="date" aria-label="Starts on" value={form.startsAt} onChange={(e) => update("startsAt", e.target.value)} style={inputStyle} />
          <input type="date" aria-label="Ends on" value={form.endsAt} onChange={(e) => update("endsAt", e.target.value)} style={inputStyle} />
        </div>
        <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <input placeholder="Minimum spend (EGP)" value={form.minSpend} onChange={(e) => update("minSpend", e.target.value)} style={inputStyle} />
          <input placeholder="Usage limit (optional)" value={form.usageLimit} onChange={(e) => update("usageLimit", e.target.value)} style={inputStyle} />
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: colors.textBody }}>
          <input type="checkbox" checked={form.firstOrderOnly} onChange={(e) => update("firstOrderOnly", e.target.checked)} />
          First order only
        </label>
        {formError && <ErrorNote message={formError} />}
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: 14,
            border: "none",
            background: colors.ink,
            color: "#EFE3C8",
            fontFamily: font,
            fontSize: 11,
            letterSpacing: ".2em",
            textTransform: "uppercase",
            cursor: submitting ? "default" : "pointer",
            opacity: submitting ? 0.6 : 1,
          }}
        >
          {submitting ? "Creating…" : "Create code"}
        </button>
      </form>
    </div>
  );
}

function rewardLabel(d: AdminDiscount): string {
  if (d.type === "percent") return `${d.value}% off`;
  if (d.type === "fixed") return `${formatEgp(d.value)} off`;
  if (d.type === "free_shipping") return "Free delivery";
  return "Gift with order";
}

function windowLabel(d: AdminDiscount): string {
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (d.startsAt && d.endsAt) return `${fmt(d.startsAt)} – ${fmt(d.endsAt)}`;
  if (d.startsAt) return `Starts ${fmt(d.startsAt)}`;
  if (d.endsAt) return `Until ${fmt(d.endsAt)}`;
  return "Always on";
}
