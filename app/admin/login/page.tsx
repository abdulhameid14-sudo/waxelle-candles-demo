"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { adminLogin, ApiClientError } from "../../lib/api";
import { colors, inputStyle } from "../theme";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await adminLogin(email, password);
      router.push("/admin");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Couldn't sign in — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: colors.bg, fontFamily: "Arial, Helvetica, sans-serif", padding: 20 }}>
      <form onSubmit={onSubmit} style={{ width: "min(360px, 100%)", display: "flex", flexDirection: "column", gap: 16, padding: "clamp(24px, 6vw, 40px)", background: "#fff", border: `1px solid ${colors.border}` }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 400, color: colors.ink }}>Waxelle Admin</h1>
          <div style={{ fontSize: 12, color: colors.textMuted2, marginTop: 4 }}>Sign in to manage the studio.</div>
        </div>
        <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
        <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
        {error && <div style={{ fontSize: 13, color: colors.red }}>{error}</div>}
        <button
          type="submit"
          disabled={loading}
          style={{ padding: 13, border: "none", background: colors.ink, color: "#EFE3C8", fontSize: 13, letterSpacing: ".08em", cursor: loading ? "default" : "pointer" }}
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
