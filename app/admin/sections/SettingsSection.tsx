"use client";

import { useEffect, useState } from "react";
import { ApiClientError, adminSettings, adminUpdateSettings, type AdminSettings } from "../../lib/api";
import { ErrorNote, SkeletonBlock } from "../../storefront/Skeleton";
import { colors, inputStyle } from "../theme";

const TOGGLES: { key: keyof AdminSettings; label: string; note: string }[] = [
  { key: "acceptingOrders", label: "Accept new orders", note: "Turn off during a sold-out pour week." },
  { key: "giftNoteEnabled", label: "Handwritten note at checkout", note: "Free note field on every order." },
  { key: "codEnabled", label: "Cash on delivery", note: "Adds a handling fee to the total." },
  { key: "studioPickupEnabled", label: "Studio pickup", note: "Sheikh Zayed, by appointment only." },
  { key: "lowStockAlerts", label: "Low-stock alerts", note: "Email the studio when a piece drops below threshold." },
];

export function SettingsSection() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminSettings()
      .then((s) => {
        if (!cancelled) setSettings(s);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't load settings.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(patch: Partial<AdminSettings>, key: string) {
    if (!settings) return;
    setSavingKey(key);
    setSaveError(null);
    const previous = settings;
    setSettings({ ...settings, ...patch });
    try {
      const updated = await adminUpdateSettings(patch);
      setSettings(updated);
    } catch (err) {
      setSettings(previous);
      setSaveError(err instanceof ApiClientError ? err.message : "Couldn't save that change.");
    } finally {
      setSavingKey(null);
    }
  }

  if (error) return <ErrorNote message={error} />;

  if (!settings) {
    return (
      <div className="wx-admin-two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <SkeletonBlock style={{ height: 420 }} />
        <SkeletonBlock style={{ height: 420 }} />
      </div>
    );
  }

  return (
    <div className="wx-admin-two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {saveError && <ErrorNote message={saveError} />}
        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 24 }}>Store</div>
          <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input
              aria-label="Store name"
              defaultValue={settings.storeName}
              onBlur={(e) => e.target.value !== settings.storeName && save({ storeName: e.target.value }, "storeName")}
              style={inputStyle}
            />
            <input
              aria-label="Contact email"
              defaultValue={settings.contactEmail}
              onBlur={(e) => e.target.value !== settings.contactEmail && save({ contactEmail: e.target.value }, "contactEmail")}
              style={inputStyle}
            />
          </div>
          <input
            aria-label="Studio address"
            defaultValue={settings.studioAddress}
            onBlur={(e) => e.target.value !== settings.studioAddress && save({ studioAddress: e.target.value }, "studioAddress")}
            style={inputStyle}
          />
        </div>

        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 24 }}>Delivery</div>
          <div className="wx-form-row-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input
              type="number"
              aria-label="Flat shipping (EGP)"
              defaultValue={settings.flatShipping / 100}
              onBlur={(e) => {
                const egp = Number(e.target.value);
                if (!Number.isNaN(egp) && egp * 100 !== settings.flatShipping) save({ flatShipping: Math.round(egp * 100) }, "flatShipping");
              }}
              style={inputStyle}
            />
            <input
              type="number"
              aria-label="Free shipping threshold (EGP)"
              defaultValue={settings.freeShippingThreshold / 100}
              onBlur={(e) => {
                const egp = Number(e.target.value);
                if (!Number.isNaN(egp) && egp * 100 !== settings.freeShippingThreshold)
                  save({ freeShippingThreshold: Math.round(egp * 100) }, "freeShippingThreshold");
              }}
              style={inputStyle}
            />
          </div>
          <div style={{ fontSize: 12, color: colors.textMuted2, letterSpacing: ".06em" }}>
            Flat rate (EGP) &middot; free-delivery threshold (EGP)
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 9 }}>
            <span style={{ padding: "9px 16px", background: colors.amberBg, color: colors.amber, fontSize: 12 }}>Cairo &middot; {settings.deliveryCairoDays} days</span>
            <span style={{ padding: "9px 16px", background: colors.amberBg, color: colors.amber, fontSize: 12 }}>Delta &middot; {settings.deliveryDeltaDays} days</span>
            <span style={{ padding: "9px 16px", background: colors.amberBg, color: colors.amber, fontSize: 12 }}>Upper Egypt &middot; {settings.deliveryUpperEgyptDays} days</span>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ background: "#fff", border: `1px solid ${colors.border}`, padding: 26, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 24, marginBottom: 12 }}>Operations</div>
          {TOGGLES.map((t) => {
            const on = Boolean(settings[t.key]);
            const busy = savingKey === t.key;
            return (
              <div key={t.key} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 0", borderBottom: `1px solid ${colors.borderLight}`, opacity: busy ? 0.6 : 1 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1 }}>
                  <span style={{ fontSize: 14 }}>{t.label}</span>
                  <span style={{ fontSize: 12, color: colors.textMuted2, lineHeight: 1.6 }}>{t.note}</span>
                </div>
                <span
                  role="switch"
                  aria-checked={on}
                  aria-label={t.label}
                  tabIndex={0}
                  onClick={() => !busy && save({ [t.key]: !on } as Partial<AdminSettings>, t.key)}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !busy) {
                      e.preventDefault();
                      save({ [t.key]: !on } as Partial<AdminSettings>, t.key);
                    }
                  }}
                  style={{ display: "inline-flex", alignItems: "center", padding: 12, margin: -12, cursor: busy ? "default" : "pointer" }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      width: 40,
                      height: 22,
                      padding: 2,
                      background: on ? colors.green : "#DAD4C7",
                      justifyContent: on ? "flex-end" : "flex-start",
                    }}
                  >
                    <span style={{ display: "block", width: 18, height: 18, background: "#fff" }} />
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ background: colors.ink, color: colors.cream, padding: 26, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 22 }}>Pour schedule</div>
          <div style={{ fontSize: 13, color: "rgba(251,248,242,.7)", lineHeight: 1.7 }}>
            Orders placed after Wednesday 18:00 Cairo time ship the following week.
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {settings.pourDays.map((day) => (
              <span key={day} style={{ padding: "10px 18px", border: `1px solid ${colors.goldLight}`, color: colors.goldLight, fontSize: 12, letterSpacing: ".16em", textTransform: "uppercase" }}>
                {day}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
