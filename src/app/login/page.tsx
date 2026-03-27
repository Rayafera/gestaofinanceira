"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res  = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Erro ao fazer login."); return; }
      router.replace(data.redirect);
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  const inputBase: React.CSSProperties = {
    background: "#0d1117",
    border: "1px solid #1e2d40",
    borderRadius: 10,
    padding: "12px 14px",
    fontSize: 14,
    color: "#f1f5f9",
    outline: "none",
    fontFamily: "inherit",
    transition: "border-color 0.15s",
    width: "100%",
    boxSizing: "border-box",
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#07090f",
      fontFamily: "'Inter','SF Pro Text','Segoe UI',system-ui,sans-serif",
      padding: 20,
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Ambient glow */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none",
        background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(59,130,246,0.12) 0%, transparent 70%)",
      }} />
      {/* Grid */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none",
        backgroundImage: "linear-gradient(rgba(30,45,64,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(30,45,64,0.25) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
      }} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 400 }}>
        {/* Brand */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 58, height: 58, margin: "0 auto 16px",
            background: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
            borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 26, boxShadow: "0 0 0 1px rgba(255,255,255,0.06), 0 8px 32px rgba(59,130,246,0.4)",
          }}>💰</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#f1f5f9", margin: 0, letterSpacing: "-0.04em" }}>
            FinanceOS
          </h1>
          <p style={{ color: "#334155", fontSize: 13, marginTop: 6 }}>
            Acesso restrito · Usuários autorizados
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "#111827",
          border: "1px solid #1e2d40",
          borderRadius: 20,
          padding: "32px 28px",
          boxShadow: "0 0 0 1px rgba(255,255,255,0.02) inset, 0 32px 64px rgba(0,0,0,0.5)",
        }}>
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* Username */}
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              <label style={{
                fontSize: 11, fontWeight: 700, color: "#64748b",
                letterSpacing: "0.07em", textTransform: "uppercase",
              }}>Usuário</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="seu.usuario"
                autoComplete="username"
                autoFocus
                required
                style={inputBase}
                onFocus={e  => (e.target.style.borderColor = "#3b82f6")}
                onBlur={e   => (e.target.style.borderColor = "#1e2d40")}
              />
            </div>

            {/* Password */}
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              <label style={{
                fontSize: 11, fontWeight: 700, color: "#64748b",
                letterSpacing: "0.07em", textTransform: "uppercase",
              }}>Senha</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                style={inputBase}
                onFocus={e  => (e.target.style.borderColor = "#3b82f6")}
                onBlur={e   => (e.target.style.borderColor = "#1e2d40")}
              />
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.25)",
                borderRadius: 9, padding: "10px 13px",
                fontSize: 13, color: "#ef4444",
                display: "flex", alignItems: "center", gap: 8,
              }}>
                <span style={{ flexShrink: 0 }}>⚠️</span>{error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: 2,
                padding: "13px",
                background: loading
                  ? "#1e2d40"
                  : "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                color: "#fff",
                border: "1px solid rgba(59,130,246,0.3)",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 700,
                cursor: loading ? "wait" : "pointer",
                fontFamily: "inherit",
                letterSpacing: "-0.01em",
                boxShadow: loading ? "none" : "0 4px 20px rgba(59,130,246,0.35)",
                transition: "all 0.15s",
              }}
            >
              {loading ? "Entrando…" : "Entrar →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
