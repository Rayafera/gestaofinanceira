"use client";
import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";

const T = {
  bg: "#07090f", surface: "#0d1117", card: "#111827",
  border: "#1e2d40", borderLight: "#243447",
  accent: "#3b82f6", green: "#10b981", red: "#ef4444",
  amber: "#f59e0b", purple: "#8b5cf6",
  text: "#f1f5f9", textSub: "#94a3b8", textMuted: "#475569",
  font: "'Inter','SF Pro Text','Segoe UI',system-ui,sans-serif",
};

interface User {
  id: string; username: string; name: string;
  role: "USER" | "ADMIN"; active: boolean; createdAt: string;
}

const inp: React.CSSProperties = {
  background: T.surface, border: `1px solid ${T.border}`, borderRadius: 9,
  padding: "10px 13px", fontSize: 13, color: T.text, outline: "none",
  fontFamily: T.font, width: "100%", boxSizing: "border-box",
};

export default function AdminPage() {
  const router = useRouter();
  const [users,      setUsers]      = useState<User[]>([]);
  const [me,         setMe]         = useState<{ name: string } | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [modal,      setModal]      = useState<"create" | "edit" | null>(null);
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [form,       setForm]       = useState({ username: "", name: "", password: "", role: "USER", active: "true" });
  const [formErr,    setFormErr]    = useState("");
  const [saving,     setSaving]     = useState(false);
  const [delId,      setDelId]      = useState<string | null>(null);

  const F = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => {
      if (!d.user || d.user.role !== "ADMIN") { router.replace("/login"); return; }
      setMe(d.user);
    });
    load();
  }, []);

  async function load() {
    setLoading(true);
    const r = await fetch("/api/admin/users");
    if (!r.ok) { router.replace("/login"); return; }
    const d = await r.json();
    setUsers(d.users ?? []);
    setLoading(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  function openCreate() {
    setEditTarget(null);
    setForm({ username: "", name: "", password: "", role: "USER", active: "true" });
    setFormErr("");
    setModal("create");
  }

  function openEdit(u: User) {
    setEditTarget(u);
    setForm({ username: u.username, name: u.name, password: "", role: u.role, active: String(u.active) });
    setFormErr("");
    setModal("edit");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setFormErr("");
    setSaving(true);
    try {
      let res: Response;
      if (modal === "create") {
        res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, active: form.active === "true" }),
        });
      } else {
        const body: Record<string, unknown> = { name: form.name, role: form.role, active: form.active === "true" };
        if (form.password.trim()) body.password = form.password;
        res = await fetch(`/api/admin/users/${editTarget!.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
      const d = await res.json();
      if (!res.ok) { setFormErr(d.error); return; }
      setModal(null);
      await load();
    } finally { setSaving(false); }
  }

  async function doDelete(id: string) {
    await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    setDelId(null);
    await load();
  }

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: T.font, color: T.text }}>
      {/* Topbar */}
      <div style={{
        height: 56, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 28px", background: T.surface, borderBottom: `1px solid ${T.border}`,
        position: "sticky", top: 0, zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>💰</div>
          <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: "-0.02em" }}>FinanceOS</span>
          <span style={{ background: T.purple + "22", color: T.purple, borderRadius: 6, padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>ADMIN</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 13, color: T.textSub }}>{me?.name}</span>
          <button onClick={logout} style={{ padding: "6px 14px", borderRadius: 8, background: T.red + "18", color: T.red, border: `1px solid ${T.red}30`, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>↩ Sair</button>
        </div>
      </div>

      <div style={{ padding: "32px 28px", maxWidth: 920, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.03em", margin: 0 }}>Gerenciar Usuários</h1>
            <p style={{ color: T.textMuted, fontSize: 13, marginTop: 5 }}>Crie e gerencie quem acessa o sistema</p>
          </div>
          <button onClick={openCreate} style={{ padding: "10px 20px", borderRadius: 10, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: T.font, boxShadow: "0 4px 14px rgba(59,130,246,0.35)" }}>
            + Novo Usuário
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 26 }}>
          {([["Total", users.length, T.accent], ["Ativos", users.filter(u => u.active).length, T.green], ["Inativos", users.filter(u => !u.active).length, T.red]] as const).map(([l, v, c]) => (
            <div key={l} style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 14, padding: "18px 20px" }}>
              <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 }}>{l}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: c, letterSpacing: "-0.03em" }}>{v}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 48, textAlign: "center", color: T.textMuted }}>Carregando…</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: T.surface, borderBottom: `1px solid ${T.border}` }}>
                  {["Usuário", "Nome", "Perfil", "Status", "Criado em", "Ações"].map(h => (
                    <th key={h} style={{ padding: "11px 16px", textAlign: "left", fontSize: 10, fontWeight: 700, color: T.textMuted, letterSpacing: 1, textTransform: "uppercase" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr key={u.id} style={{ borderBottom: i < users.length - 1 ? `1px solid ${T.border}` : "none" }}>
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <div style={{ width: 30, height: 30, borderRadius: 99, background: `linear-gradient(135deg,${T.accent},${T.purple})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                          {u.username[0].toUpperCase()}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600, fontFamily: "monospace" }}>{u.username}</span>
                      </div>
                    </td>
                    <td style={{ padding: "13px 16px", fontSize: 13, color: T.textSub }}>{u.name}</td>
                    <td style={{ padding: "13px 16px" }}>
                      <span style={{ background: u.role === "ADMIN" ? T.purple + "22" : T.accent + "22", color: u.role === "ADMIN" ? T.purple : T.accent, borderRadius: 5, padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>{u.role}</span>
                    </td>
                    <td style={{ padding: "13px 16px" }}>
                      <span style={{ background: u.active ? T.green + "22" : T.red + "22", color: u.active ? T.green : T.red, borderRadius: 5, padding: "2px 8px", fontSize: 10, fontWeight: 700 }}>{u.active ? "Ativo" : "Inativo"}</span>
                    </td>
                    <td style={{ padding: "13px 16px", fontSize: 12, color: T.textMuted }}>{new Date(u.createdAt).toLocaleDateString("pt-BR")}</td>
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => openEdit(u)} style={{ padding: "5px 11px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.accent + "18", color: T.accent, border: `1px solid ${T.accent}30`, fontFamily: T.font }}>✏️ Editar</button>
                        <button onClick={() => setDelId(u.id)} style={{ padding: "5px 11px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.red + "18", color: T.red, border: `1px solid ${T.red}30`, fontFamily: T.font }}>🗑 Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: 48, textAlign: "center", color: T.textMuted }}>Nenhum usuário cadastrado.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modal && (
        <div onClick={() => setModal(null)} style={{ position: "fixed", inset: 0, background: "rgba(7,9,15,0.85)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: T.card, border: `1px solid ${T.borderLight}`, borderRadius: 18, width: "100%", maxWidth: 460, boxShadow: "0 24px 64px rgba(0,0,0,0.7)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${T.border}` }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{modal === "create" ? "Novo Usuário" : "Editar Usuário"}</span>
              <button onClick={() => setModal(null)} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 7, width: 28, height: 28, cursor: "pointer", color: T.textMuted, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
            </div>
            <form onSubmit={save}>
              <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 13 }}>
                {modal === "create" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, color: T.textSub, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>Username *</label>
                    <input style={inp} value={form.username} onChange={e => F("username", e.target.value.toLowerCase())} placeholder="ex: joao.silva" required
                      onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={{ fontSize: 11, color: T.textSub, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>Nome *</label>
                  <input style={inp} value={form.name} onChange={e => F("name", e.target.value)} placeholder="Nome completo" required
                    onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={{ fontSize: 11, color: T.textSub, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {modal === "edit" ? "Nova Senha (deixe em branco para manter)" : "Senha *"}
                  </label>
                  <input style={inp} type="password" value={form.password} onChange={e => F("password", e.target.value)} placeholder="••••••••" required={modal === "create"}
                    onFocus={e => e.target.style.borderColor = T.accent} onBlur={e => e.target.style.borderColor = T.border} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, color: T.textSub, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>Perfil</label>
                    <select style={{ ...inp }} value={form.role} onChange={e => F("role", e.target.value)}>
                      <option value="USER">Usuário</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={{ fontSize: 11, color: T.textSub, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>Status</label>
                    <select style={{ ...inp }} value={form.active} onChange={e => F("active", e.target.value)}>
                      <option value="true">Ativo</option>
                      <option value="false">Inativo</option>
                    </select>
                  </div>
                </div>
                {formErr && <div style={{ background: T.red + "18", border: `1px solid ${T.red}30`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.red }}>⚠️ {formErr}</div>}
                <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                  <button type="button" onClick={() => setModal(null)} style={{ flex: 1, padding: "11px", borderRadius: 9, background: "transparent", color: T.textMuted, border: `1px solid ${T.border}`, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>Cancelar</button>
                  <button type="submit" disabled={saving} style={{ flex: 1, padding: "11px", borderRadius: 9, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, cursor: saving ? "wait" : "pointer", fontFamily: T.font, opacity: saving ? 0.7 : 1 }}>{saving ? "Salvando…" : "Salvar"}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {delId && (
        <div onClick={() => setDelId(null)} style={{ position: "fixed", inset: 0, background: "rgba(7,9,15,0.85)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: T.card, border: `1px solid ${T.borderLight}`, borderRadius: 16, width: "100%", maxWidth: 380, padding: 28, boxShadow: "0 24px 64px rgba(0,0,0,0.7)" }}>
            <div style={{ fontSize: 34, marginBottom: 14 }}>⚠️</div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>Excluir usuário?</h3>
            <p style={{ color: T.textSub, fontSize: 13, marginBottom: 22, lineHeight: 1.6 }}>Esta ação é permanente. Todos os dados financeiros do usuário serão removidos do banco.</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setDelId(null)} style={{ flex: 1, padding: "10px", borderRadius: 9, background: "transparent", color: T.textMuted, border: `1px solid ${T.border}`, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>Cancelar</button>
              <button onClick={() => doDelete(delId)} style={{ flex: 1, padding: "10px", borderRadius: 9, background: T.red, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: T.font }}>Excluir</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
