import React, { useState, useEffect } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
// ─── ICON COMPONENTS (emoji-based, no external lib) ──────────────────────────
const mkIcon = (ch) => ({ size = 16, color, style = {} }) => (
  <span aria-hidden="true" style={{ fontSize: Math.max(10, size * 0.88), lineHeight: 1, display: "inline-block", color: color || "inherit", userSelect: "none", ...style }}>{ch}</span>
);
const LayoutDashboard = mkIcon("⊞");
const ArrowUpDown     = mkIcon("⇅");
const Building2       = mkIcon("🏦");
const CreditCard      = mkIcon("💳");
const Landmark        = mkIcon("🏛️");
const PiggyBank       = mkIcon("🐷");
const Target          = mkIcon("🎯");
const BarChart3       = mkIcon("📊");
const CalendarRange   = mkIcon("📅");
const Settings        = mkIcon("⚙️");
const Plus            = mkIcon("+");
const Search          = mkIcon("🔍");
const TrendingUp      = mkIcon("📈");
const TrendingDown    = mkIcon("📉");
const Wallet          = mkIcon("💰");
const X               = mkIcon("✕");
const Check           = mkIcon("✓");
const Trash2          = mkIcon("🗑");
const ChevronLeft     = mkIcon("‹");
const ChevronRight    = mkIcon("›");
const Bell            = mkIcon("🔔");
const User            = mkIcon("👤");
const Zap             = mkIcon("⚡");
const Star            = mkIcon("⭐");
const Shield          = mkIcon("🛡");
const LogOut          = mkIcon("↩");
const AlertTriangle   = mkIcon("⚠️");

// ─── THEME ───────────────────────────────────────────────────────────────────
const T = {
  bg: "#07090f", surface: "#0d1117", card: "#111827", cardHover: "#161f2e",
  border: "#1e2d40", borderLight: "#243447",
  accent: "#3b82f6", accentGlow: "rgba(59,130,246,0.15)",
  green: "#10b981", greenGlow: "rgba(16,185,129,0.12)",
  red: "#ef4444", redGlow: "rgba(239,68,68,0.12)",
  amber: "#f59e0b", purple: "#8b5cf6", cyan: "#06b6d4", orange: "#f97316",
  text: "#f1f5f9", textSub: "#94a3b8", textMuted: "#475569",
  font: "'Inter','SF Pro Text','Segoe UI',system-ui,-apple-system,sans-serif",
  fontDisplay: "'Inter','SF Pro Display','Segoe UI',system-ui,-apple-system,sans-serif",
  fontMono: "'SF Mono','Fira Code','Consolas',monospace",
};

// ─── CATEGORIES ──────────────────────────────────────────────────────────────
const INCOME_CATS = [
  { id: 101, name: "Salário",         icon: "💰", color: "#10b981" },
  { id: 102, name: "Renda Extra",     icon: "💵", color: "#06b6d4" },
  { id: 103, name: "Dinheiro Avulso", icon: "💸", color: "#f59e0b" },
  { id: 104, name: "Complementar",    icon: "📊", color: "#8b5cf6" },
  { id: 105, name: "Outros",          icon: "📦", color: "#64748b" },
];
const EXPENSE_CATS = [
  { id: 201, name: "Alimentação",  icon: "🍽️", color: "#f59e0b" },
  { id: 202, name: "Transporte",   icon: "🚗", color: "#3b82f6" },
  { id: 203, name: "Moradia",      icon: "🏠", color: "#10b981" },
  { id: 204, name: "Lazer",        icon: "🎮", color: "#8b5cf6" },
  { id: 205, name: "Saúde",        icon: "❤️", color: "#ef4444" },
  { id: 206, name: "Assinaturas",  icon: "📱", color: "#06b6d4" },
  { id: 207, name: "Educação",     icon: "📚", color: "#f97316" },
  { id: 208, name: "Outros",       icon: "📦", color: "#64748b" },
];
const ALL_CATS = [...INCOME_CATS, ...EXPENSE_CATS];
const getCat = (id) => ALL_CATS.find(c => c.id === id) || { name: "Outros", icon: "📦", color: "#64748b" };

// ─── MONTHS ──────────────────────────────────────────────────────────────────
const MONTH_NAMES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const MONTH_SHORT = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmtNum  = (v) => Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d) => { try { return new Date(d + "T00:00:00").toLocaleDateString("pt-BR"); } catch { return d; } };
const pct = (a, b) => b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0;
const monthPrefix = (y, m) => `${y}-${String(m).padStart(2, "0")}`;
const filterByMonth = (txs, fd) => txs.filter(t => t.date.startsWith(monthPrefix(fd.year, fd.month)));

const getMonthlyEvolution = (transactions, fd) =>
  Array.from({ length: 6 }, (_, i) => {
    const offset = 5 - i;
    let m = fd.month - offset, y = fd.year;
    while (m <= 0) { m += 12; y--; }
    const txs = transactions.filter(t => t.date.startsWith(monthPrefix(y, m)));
    return {
      month: MONTH_SHORT[m - 1],
      income:  txs.filter(t => t.value > 0).reduce((s, t) => s + t.value, 0),
      expense: txs.filter(t => t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0),
    };
  });

// ─── INITIAL DATA — starts clean (no mock data) ──────────────────────────────
const INIT = {
  accounts:     [],
  cards:        [],
  transactions: [],
  bills:        [], // { id, desc, value, catId, dueDate, recurrence, status, type:"payable"|"receivable", accId, cardId, note }
  loans: [],
  safes: [],
  goals: [],
  budget: [
    { catId: 201, limit: 800  },
    { catId: 202, limit: 400  },
    { catId: 205, limit: 300  },
    { catId: 204, limit: 250  },
    { catId: 203, limit: 1200 },
  ],
};

// ─── GLOBAL STYLES ────────────────────────────────────────────────────────────
const GlobalStyle = () => (
  <style>{`
    /* system-ui fonts — no external import needed */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; overflow: hidden; }
    body { background: ${T.bg}; color: ${T.text}; font-family: ${T.font}; font-size: 14px; -webkit-font-smoothing: antialiased; }
    #root { height: 100%; }
    h1,h2,h3,h4 { letter-spacing: -0.02em; }
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 4px; }
    input, textarea, select { background: transparent; color: ${T.text}; font-family: ${T.font}; }
    button { cursor: pointer; border: none; background: none; font-family: ${T.font}; color: ${T.text}; }
    .page-enter { animation: fadeSlide 0.25s ease forwards; }
    @keyframes fadeSlide { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; }
    .card-hover:hover { transform: translateY(-2px); box-shadow: 0 8px 32px rgba(0,0,0,0.4); }
    .nav-item { transition: all 0.15s ease; }
    .progress-bar { transition: width 0.8s cubic-bezier(0.4,0,0.2,1); }
    input[type=checkbox] { accent-color: ${T.accent}; cursor: pointer; width: 15px; height: 15px; }
    @keyframes pulse-dot { 0%,100%{opacity:1} 50%{opacity:0.3} }
    .pulse { animation: pulse-dot 2s infinite; }
    @keyframes modalIn { from { opacity:0; transform:scale(0.97) translateY(8px); } to { opacity:1; transform:scale(1) translateY(0); } }
    .modal-in { animation: modalIn 0.2s ease forwards; }
    @media print { .no-print { display: none !important; } }
  `}</style>
);

// ─── VALUE DISPLAY — Typography component for financial amounts ───────────────
const ValueDisplay = ({ value, size = "md", signed = false, color }) => {
  const isNegative = value < 0;
  // Auto-color: if color prop given, use it but flip to red for negative (unless explicitly overriding)
  // signed=false + no explicit color → white text (neutral display)
  // signed=true  + no explicit color → green positive / red negative
  // Rule: any negative value is always shown in red, no exceptions
  const resolvedColor = isNegative ? T.red : (color || (signed ? T.green : T.text));

  const num = fmtNum(value); // always absolute value as string
  // [prefixPx, numberPx] — balanced scale that doesn't overflow cards
  const sizes = { xs: [9,13], sm: [10,16], md: [10,20], lg: [11,24], xl: [12,30] };
  const [ps, ns] = sizes[size] || sizes.md;
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 2, lineHeight: 1, flexWrap: "nowrap" }}>
      {isNegative && (
        <span style={{ fontSize: ps + 1, fontWeight: 700, color: resolvedColor, lineHeight: 1, marginRight: 1 }}>−</span>
      )}
      {!isNegative && signed && (
        <span style={{ fontSize: ps + 1, fontWeight: 700, color: resolvedColor, lineHeight: 1, marginRight: 1 }}>+</span>
      )}
      <span style={{ fontSize: ps, fontWeight: 600, color: isNegative ? resolvedColor : T.textMuted, lineHeight: 1 }}>R$</span>
      <span style={{ fontSize: ns, fontWeight: 700, letterSpacing: "-0.03em", color: resolvedColor, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
        {num}
      </span>
    </span>
  );
};

// ─── UI PRIMITIVES ────────────────────────────────────────────────────────────
const Card = ({ children, style, onClick, className = "" }) => (
  <div className={`card-hover ${className}`} onClick={onClick}
    style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 16, padding: 20, cursor: onClick ? "pointer" : "default", ...style }}>
    {children}
  </div>
);

const Badge = ({ children, color = T.accent }) => (
  <span style={{ background: color + "22", color, borderRadius: 6, padding: "2px 9px", fontSize: 11, fontWeight: 600, letterSpacing: 0.1, whiteSpace: "nowrap" }}>
    {children}
  </span>
);

const Btn = ({ children, onClick, variant = "primary", size = "md", icon: Icon, style = {}, disabled = false }) => {
  const variants = {
    primary: { background: T.accent,          color: "#fff",     border: "none" },
    ghost:   { background: T.card,            color: T.textSub,  border: `1px solid ${T.border}` },
    danger:  { background: T.red + "22",      color: T.red,      border: `1px solid ${T.red}44` },
    success: { background: T.green + "22",    color: T.green,    border: `1px solid ${T.green}44` },
    amber:   { background: T.amber + "22",    color: T.amber,    border: `1px solid ${T.amber}44` },
  };
  const paddings = { sm: "5px 12px", md: "9px 18px", lg: "12px 24px" };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 10,
      fontWeight: 600, fontSize: size === "sm" ? 11 : 13, padding: paddings[size],
      transition: "all 0.15s", opacity: disabled ? 0.45 : 1,
      ...variants[variant], ...style,
    }}>
      {Icon && <Icon size={size === "sm" ? 12 : 14} />}{children}
    </button>
  );
};

// ─── CURRENCY INPUT ───────────────────────────────────────────────────────────
const CurrencyInput = ({ label, value, onChange, placeholder = "0,00", required }) => {
  const toDisplay = (n) => n > 0 ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
  const [display, setDisplay] = useState(toDisplay(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => { if (!focused) setDisplay(toDisplay(value)); }, [value]);

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (!digits) { setDisplay(""); onChange(0); return; }
    const num = parseInt(digits, 10) / 100;
    setDisplay(toDisplay(num));
    onChange(num);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {label && (
        <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>
          {label}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
        </label>
      )}
      <div style={{ display: "flex", alignItems: "center", background: T.surface, border: `1px solid ${focused ? T.accent : T.border}`, borderRadius: 10, overflow: "hidden", transition: "border-color 0.15s" }}>
        <span style={{ padding: "0 4px 0 14px", fontSize: 13, fontWeight: 700, color: focused ? T.accent : T.textMuted, transition: "color 0.15s", flexShrink: 0 }}>R$</span>
        <input
          value={display}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          inputMode="numeric"
          style={{ flex: 1, padding: "11px 14px 11px 4px", fontSize: 16, fontWeight: 700, fontFamily: T.fontDisplay, color: T.text, border: "none", outline: "none", background: "transparent", letterSpacing: "-0.3px" }}
        />
      </div>
    </div>
  );
};

// ─── DATE INPUT ───────────────────────────────────────────────────────────────
const DateInput = ({ label, value, onChange, required }) => {
  const toDisplay = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    if (!y || !m || !d) return "";
    return `${d}/${m}/${y}`;
  };
  const toISO = (masked) => {
    const p = masked.split("/");
    if (p.length === 3 && p[2].length === 4 && p[1].length === 2 && p[0].length === 2)
      return `${p[2]}-${p[1]}-${p[0]}`;
    return null;
  };
  const [display, setDisplay] = useState(toDisplay(value));
  const [focused, setFocused] = useState(false);

  const handleChange = (e) => {
    let digits = e.target.value.replace(/\D/g, "").slice(0, 8);
    let masked = digits;
    if (digits.length > 4) masked = `${digits.slice(0,2)}/${digits.slice(2,4)}/${digits.slice(4)}`;
    else if (digits.length > 2) masked = `${digits.slice(0,2)}/${digits.slice(2)}`;
    setDisplay(masked);
    const iso = toISO(masked);
    if (iso) onChange(iso);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {label && (
        <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>
          {label}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
        </label>
      )}
      <input
        value={display}
        onChange={handleChange}
        placeholder="DD/MM/AAAA"
        inputMode="numeric"
        maxLength={10}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ background: T.surface, border: `1px solid ${focused ? T.accent : T.border}`, borderRadius: 10, padding: "11px 14px", fontSize: 14, fontWeight: 500, color: T.text, outline: "none", transition: "border-color 0.15s", fontFamily: T.font, letterSpacing: 1 }}
      />
    </div>
  );
};

// ─── TEXT INPUT ───────────────────────────────────────────────────────────────
const TextInput = ({ label, value, onChange, placeholder, type = "text", required }) => {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {label && (
        <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>
          {label}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
        </label>
      )}
      <input value={value} onChange={onChange} placeholder={placeholder} type={type}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ background: T.surface, border: `1px solid ${focused ? T.accent : T.border}`, borderRadius: 10, padding: "11px 14px", fontSize: 14, fontWeight: 500, color: T.text, outline: "none", transition: "border-color 0.15s", fontFamily: T.font }}
      />
    </div>
  );
};

// ─── SELECT INPUT ─────────────────────────────────────────────────────────────
const SelectInput = ({ label, value, onChange, options, required }) => {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {label && (
        <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>
          {label}{required && <span style={{ color: T.red, marginLeft: 3 }}>*</span>}
        </label>
      )}
      <select value={value} onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ background: T.surface, border: `1px solid ${focused ? T.accent : T.border}`, borderRadius: 10, padding: "11px 14px", fontSize: 14, fontWeight: 500, color: T.text, outline: "none", appearance: "none", cursor: "pointer", transition: "border-color 0.15s" }}>
        {options.map(o => <option key={o.value} value={o.value} style={{ background: T.card }}>{o.label}</option>)}
      </select>
    </div>
  );
};

// ─── MODAL ────────────────────────────────────────────────────────────────────
// Modal: position:fixed 100vw/100vh. Closes ONLY on intentional overlay click.
// Uses mousedown tracking to prevent accidental close on text-select drag.
const Modal = ({ title, onClose, children, width = 480 }) => {
  const mouseDownOnOverlay = React.useRef(false);
  return (
    <div
      onMouseDown={e => { mouseDownOnOverlay.current = e.target === e.currentTarget; }}
      onMouseUp={e => { if (mouseDownOnOverlay.current && e.target === e.currentTarget) onClose(); mouseDownOnOverlay.current = false; }}
      style={{
        position: "fixed", top: 0, left: 0,
        width: "100vw", height: "100vh",
        zIndex: 9999,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(7,9,15,0.88)",
      }}>
      <div
        onMouseDown={e => e.stopPropagation()}
        onMouseUp={e => e.stopPropagation()}
        style={{
          background: T.card, border: `1px solid ${T.borderLight}`,
          borderRadius: 16,
          width: "90%", maxWidth: width,
          maxHeight: "90vh",
          display: "flex", flexDirection: "column",
          boxShadow: "0 24px 64px rgba(0,0,0,0.75)",
          overflow: "hidden",
        }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "13px 16px", borderBottom: `1px solid ${T.border}`,
          flexShrink: 0, background: T.card,
        }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: T.text, letterSpacing: "-0.01em" }}>{title}</span>
          <button onClick={onClose} style={{
            width: 26, height: 26, borderRadius: 7, cursor: "pointer",
            background: T.surface, border: `1px solid ${T.border}`,
            color: T.textMuted, fontSize: 13, display: "flex",
            alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>✕</button>
        </div>
        <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>{children}</div>
      </div>
    </div>
  );
};

// ─── CONFIRM MODAL ────────────────────────────────────────────────────────────
const ConfirmModal = ({ title, message, onConfirm, onClose }) => (
  <Modal title={title} onClose={onClose} width={400}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 24 }}>
      <div style={{ background: T.redGlow, borderRadius: 10, padding: 10, flexShrink: 0 }}>
        <AlertTriangle size={19} color={T.red} />
      </div>
      <p style={{ color: T.textSub, fontSize: 14, lineHeight: 1.65, paddingTop: 2 }}>{message}</p>
    </div>
    <div style={{ display: "flex", gap: 10 }}>
      <Btn onClick={onClose} variant="ghost" style={{ flex: 1, justifyContent: "center" }}>Cancelar</Btn>
      <Btn onClick={onConfirm} variant="danger" icon={Trash2} style={{ flex: 1, justifyContent: "center" }}>Excluir</Btn>
    </div>
  </Modal>
);

// ─── SECTION HEADER ───────────────────────────────────────────────────────────
const SectionHeader = ({ title, subtitle, action }) => (
  <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 24 }}>
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.2, color: T.text }}>{title}</h1>
      {subtitle && <p style={{ color: T.textMuted, fontSize: 13, marginTop: 5, fontWeight: 400, letterSpacing: 0 }}>{subtitle}</p>}
    </div>
    {action}
  </div>
);

// ─── PROGRESS BAR ─────────────────────────────────────────────────────────────
const ProgressBar = ({ value, color = T.accent, height = 6 }) => (
  <div style={{ background: T.border, borderRadius: 99, overflow: "hidden", height }}>
    <div className="progress-bar" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color, height: "100%", borderRadius: 99 }} />
  </div>
);

// ─── STAT CARD ────────────────────────────────────────────────────────────────
const StatCard = ({ label, rawValue, sub, icon: Icon, color = T.accent, trend, signed = false }) => (
  <Card style={{ padding: 22 }}>
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 18 }}>
      <div style={{ background: color + "22", borderRadius: 10, padding: 10, lineHeight: 0 }}>
        <Icon size={17} color={color} />
      </div>
      {trend !== undefined && (
        <Badge color={typeof trend === "number" ? (trend >= 0 ? T.green : T.red) : T.textMuted}>
          {typeof trend === "number" ? (trend >= 0 ? `+${trend}%` : `${trend}%`) : trend}
        </Badge>
      )}
    </div>
    <ValueDisplay value={rawValue} size="md" signed={signed} color={signed ? undefined : T.text} />
    <div style={{ fontSize: 12, color: T.textSub, marginTop: 8, fontWeight: 500, letterSpacing: 0.1 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color: T.textMuted, marginTop: 3 }}>{sub}</div>}
  </Card>
);

// ─── MONTH SELECTOR ───────────────────────────────────────────────────────────
const MonthSelector = ({ filterDate, setFilterDate }) => {
  const goBack = () => setFilterDate(d => {
    if (d.month === 1) return { month: 12, year: d.year - 1 };
    return { month: d.month - 1, year: d.year };
  });
  const goNext = () => setFilterDate(d => {
    if (d.month === 12) return { month: 1, year: d.year + 1 };
    return { month: d.month + 1, year: d.year };
  });
  const isNow = filterDate.month === 3 && filterDate.year === 2026;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden" }}>
      <button onClick={goBack} style={{ padding: "8px 10px", color: T.textMuted, lineHeight: 0, transition: "all 0.15s", borderRight: `1px solid ${T.border}` }}
        onMouseEnter={e => { e.currentTarget.style.background = T.surface; e.currentTarget.style.color = T.text; }}
        onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.textMuted; }}>
        <ChevronLeft size={14} />
      </button>
      <span style={{ fontSize: 12, fontWeight: 700, color: isNow ? T.accent : T.text, minWidth: 130, textAlign: "center", letterSpacing: 0.2, padding: "0 4px" }}>
        {MONTH_NAMES[filterDate.month - 1]} {filterDate.year}
      </span>
      <button onClick={goNext} style={{ padding: "8px 10px", color: T.textMuted, lineHeight: 0, transition: "all 0.15s", borderLeft: `1px solid ${T.border}` }}
        onMouseEnter={e => { e.currentTarget.style.background = T.surface; e.currentTarget.style.color = T.text; }}
        onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.textMuted; }}>
        <ChevronRight size={14} />
      </button>
    </div>
  );
};

// ─── NAV CONFIG ───────────────────────────────────────────────────────────────
const NAV = [
  { id: "dashboard",    label: "Dashboard",    icon: LayoutDashboard },
  { id: "transactions", label: "Transações",   icon: ArrowUpDown },
  { id: "accounts",     label: "Contas Bancárias",   icon: Building2 },
  { id: "cards",        label: "Cartões de crédito", icon: CreditCard },
  { id: "bills",        label: "Contas a pagar/rec.", icon: CalendarRange },
  { id: "loans",        label: "Empréstimos",  icon: Landmark },
  { id: "safes",        label: "Cofre",        icon: PiggyBank },
  { id: "goals",        label: "Metas",        icon: Target },
  { id: "reports",      label: "Relatórios",   icon: BarChart3 },
];

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const Sidebar = ({ active, setActive, currentUser }) => {
  const [expanded, setExpanded] = useState(false);
  const W_COL = 52;   // collapsed width
  const W_EXP = 200;  // expanded width
  const allItems = [...NAV, { id: "settings", label: "Configurações", icon: Settings }];
  return (
    <nav
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      style={{
        width: expanded ? W_EXP : W_COL,
        transition: "width 0.22s ease",
        background: T.surface,
        borderRight: `1px solid ${T.border}`,
        display: "flex", flexDirection: "column",
        padding: "12px 6px",
        flexShrink: 0, height: "100%",
        overflowY: "auto", overflowX: "hidden",
      }}>
      {/* Top spacer to align icons with TopBar height */}
      <div style={{ height: 8, flexShrink: 0 }} />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        {allItems.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button key={id} onClick={() => setActive(id)} style={{
              width: "100%", display: "flex", alignItems: "center",
              gap: expanded ? 10 : 0,
              padding: "9px 0", paddingLeft: expanded ? 10 : 0,
              justifyContent: expanded ? "flex-start" : "center",
              borderRadius: 9, border: "none", cursor: "pointer",
              background: isActive ? T.accentGlow : "transparent",
              color: isActive ? T.accent : T.textSub,
              transition: "all 0.15s",
              whiteSpace: "nowrap", overflow: "hidden",
              minWidth: 0, flexShrink: 0,
            }}>
              <span style={{ flexShrink: 0, display: "flex", alignItems: "center" }}>
                <Icon size={16} color={isActive ? T.accent : T.textMuted} />
              </span>
              {expanded && (
                <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* User avatar at bottom */}
      <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 10, marginTop: 8, display: "flex", alignItems: "center", justifyContent: expanded ? "flex-start" : "center", gap: 8, paddingLeft: expanded ? 6 : 0 }}>
        <div style={{ width: 28, height: 28, background: `linear-gradient(135deg, ${T.accent}, ${T.purple})`, borderRadius: 99, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <User size={12} color="#fff" />
        </div>
        {expanded && <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{currentUser?.name || currentUser?.username || "Usuário"}</div>}
      </div>
    </nav>
  );
};

// ─── TOP BAR ──────────────────────────────────────────────────────────────────
const TopBar = ({ title, filterDate, setFilterDate, openTxModal, bills, settledBills, settledCardBills, settledLoanBills, setPage }) => {
  const [showNotif, setShowNotif] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(new Set()); // IDs dismissed by user
  const today = new Date().toISOString().split("T")[0];

  // Compute real paid status for any bill type
  const isBillPaid = (b) => {
    if (b.isCardBill) return !!((settledCardBills || {})[b.id]);
    if (b.isLoanBill) return !!((settledLoanBills || {})[b.id]);
    if (b.recurrence === "once") return b.status === "paid" || b.status === "received";
    // Recurring manual bills: check settledBills map with all possible month keys
    const sb = settledBills || {};
    return Object.keys(sb).some(k => k.startsWith(b.id + "::") && sb[k]);
  };

  // Include ALL bills (pending + paid/received), excluding only dismissed ones
  const allAlerts = (bills || [])
    .filter(b => !dismissed.has(String(b.id)))
    .map(b => {
      const isPaid = isBillPaid(b);
      const isOverdue = !isPaid && b.dueDate && b.dueDate < today;
      const daysLeft = !isPaid && b.dueDate
        ? Math.ceil((new Date(b.dueDate + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000)
        : null;
      return { ...b, isPaid, isOverdue, daysLeft };
    })
    .sort((a, b) => {
      // Order: overdue → pending → paid; within each group sort by dueDate asc
      const rank = x => x.isOverdue ? 0 : x.isPaid ? 2 : 1;
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return (a.dueDate || "") < (b.dueDate || "") ? -1 : 1;
    })
    .slice(0, 30);

  const pendingCount = allAlerts.filter(a => !a.isPaid).length;
  const overdueCount = allAlerts.filter(a => a.isOverdue).length;
  const hasAlerts = allAlerts.length > 0;

  const dismiss = (id, e) => {
    e.stopPropagation();
    setDismissed(prev => new Set([...prev, String(id)]));
  };
  const dismissAll = () => setDismissed(new Set((bills || []).map(b => String(b.id))));

  return (
    <div style={{
      height: 56, display: "flex", alignItems: "center",
      justifyContent: "space-between", padding: "0 20px",
      borderBottom: `1px solid ${T.border}`, background: T.surface,
      flexShrink: 0, gap: 12, zIndex: 10, position: "relative",
    }}>
      <span style={{
        fontSize: 12, fontWeight: 700, color: T.textMuted,
        letterSpacing: "0.08em", textTransform: "uppercase",
        flexShrink: 0, minWidth: 0,
      }}>{title}</span>

      <MonthSelector filterDate={filterDate} setFilterDate={setFilterDate} />

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {/* Notification bell */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setShowNotif(v => !v)}
            style={{
              background: showNotif ? T.accentGlow : T.card,
              border: `1px solid ${showNotif ? T.accent : T.border}`,
              borderRadius: 9, padding: "7px 9px",
              color: showNotif ? T.accent : T.textSub,
              position: "relative", lineHeight: 0, cursor: "pointer",
              transition: "all 0.15s",
            }}>
            <Bell size={14} />
            {pendingCount > 0 && (
              <span style={{
                position: "absolute", top: 3, right: 3,
                minWidth: overdueCount > 0 ? 14 : 7,
                height: overdueCount > 0 ? 14 : 7,
                background: overdueCount > 0 ? T.red : T.accent,
                borderRadius: 99, fontSize: 8, fontWeight: 800, color: "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
                padding: overdueCount > 0 ? "0 3px" : 0, lineHeight: 1,
              }}>
                {overdueCount > 0 ? overdueCount : ""}
              </span>
            )}
          </button>

          {showNotif && (
            <>
              <div onClick={() => setShowNotif(false)}
                style={{ position: "fixed", inset: 0, zIndex: 200 }} />
              <div style={{
                position: "absolute", top: "calc(100% + 8px)", right: 0,
                width: 350, maxHeight: 480, display: "flex", flexDirection: "column",
                background: T.card, border: `1px solid ${T.borderLight}`,
                borderRadius: 14, boxShadow: "0 16px 48px rgba(0,0,0,0.55)",
                zIndex: 201, overflow: "hidden",
              }}>
                {/* Header — sticky */}
                <div style={{
                  padding: "13px 16px", borderBottom: `1px solid ${T.border}`,
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  flexShrink: 0,
                }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>
                    Alertas Financeiros
                    {hasAlerts && (
                      <span style={{ marginLeft: 7, background: overdueCount > 0 ? T.red + "22" : T.accentGlow, color: overdueCount > 0 ? T.red : T.accent, borderRadius: 6, padding: "1px 7px", fontSize: 10, fontWeight: 700 }}>
                        {allAlerts.length}
                      </span>
                    )}
                  </span>
                  <button onClick={() => setShowNotif(false)}
                    style={{ color: T.textMuted, fontSize: 14, lineHeight: 1, padding: "2px 7px", borderRadius: 6, background: T.surface, border: `1px solid ${T.border}`, cursor: "pointer" }}>
                    ✕
                  </button>
                </div>

                {/* Scrollable list */}
                <div style={{ overflowY: "auto", flex: 1 }}>
                  {allAlerts.length === 0 ? (
                    <div style={{ padding: 32, textAlign: "center" }}>
                      <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
                      <div style={{ color: T.textMuted, fontSize: 13 }}>Tudo em dia!</div>
                    </div>
                  ) : (
                    allAlerts.map((b, i) => {
                      const isPay = b.type === "payable";
                      // Color logic: green for paid, red for overdue, amber for payable pending, green for receivable pending
                      const color = b.isPaid
                        ? T.green
                        : b.isOverdue ? T.red
                        : isPay ? T.amber
                        : T.green;
                      const badge = b.isPaid
                        ? (isPay ? "✓ Pago" : "✓ Recebido")
                        : b.isOverdue ? "Vencida"
                        : b.daysLeft === 0 ? "Vence hoje"
                        : b.daysLeft === 1 ? "Amanhã"
                        : b.daysLeft > 0 ? `${b.daysLeft}d`
                        : "Pendente";
                      return (
                        <div key={String(b.id) + i}
                          style={{
                            display: "flex", alignItems: "center",
                            borderBottom: i < allAlerts.length - 1 ? `1px solid ${T.border}` : "none",
                            opacity: b.isPaid ? 0.75 : 1,
                            transition: "background 0.1s",
                          }}>
                          {/* Main row — clickable */}
                          <button
                            onClick={() => { setPage && setPage("bills"); setShowNotif(false); }}
                            style={{
                              flex: 1, padding: "11px 14px",
                              display: "flex", alignItems: "center", gap: 11,
                              textAlign: "left", background: b.isPaid ? T.green + "08" : "transparent",
                              border: "none", cursor: "pointer", transition: "background 0.1s",
                              minWidth: 0,
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = b.isPaid ? T.green + "14" : T.cardHover}
                            onMouseLeave={e => e.currentTarget.style.background = b.isPaid ? T.green + "08" : "transparent"}>
                            <div style={{
                              width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                              background: color + "20",
                              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14,
                            }}>
                              {b.isPaid ? "✅" : isPay ? "📤" : "📥"}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: b.isPaid ? T.green : T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {b.desc}
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                                <span style={{ fontSize: 10, background: color + "22", color, borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>{badge}</span>
                                {b.dueDate && <span style={{ fontSize: 10, color: T.textMuted }}>{fmtDate(b.dueDate)}</span>}
                              </div>
                            </div>
                            <ValueDisplay value={b.value} size="xs" color={color} />
                          </button>
                          {/* X dismiss button */}
                          <button
                            onClick={(e) => dismiss(b.id, e)}
                            title="Remover notificação"
                            style={{
                              padding: "6px 10px", flexShrink: 0, background: "transparent",
                              border: "none", color: T.textMuted, cursor: "pointer",
                              fontSize: 12, lineHeight: 1, transition: "color 0.1s",
                            }}
                            onMouseEnter={e => e.currentTarget.style.color = T.red}
                            onMouseLeave={e => e.currentTarget.style.color = T.textMuted}>
                            ✕
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer — excluir todas */}
                {allAlerts.length > 0 && (
                  <div style={{
                    borderTop: `1px solid ${T.border}`, padding: "10px 14px",
                    flexShrink: 0,
                  }}>
                    <button
                      onClick={dismissAll}
                      style={{
                        width: "100%", padding: "8px", borderRadius: 8,
                        background: T.redGlow, color: T.red,
                        border: `1px solid ${T.red}33`, fontSize: 11, fontWeight: 600,
                        cursor: "pointer", fontFamily: T.font,
                      }}>
                      🗑 Excluir todas as notificações
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <button
          onClick={openTxModal}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "8px 15px", borderRadius: 9, cursor: "pointer",
            background: T.accent, color: "#fff", border: "none",
            fontSize: 13, fontWeight: 600, letterSpacing: "-0.01em",
            fontFamily: T.font,
            boxShadow: "0 1px 6px rgba(59,130,246,0.35)",
            transition: "background 0.15s",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "#2563eb"; }}
          onMouseLeave={e => { e.currentTarget.style.background = T.accent; }}
        >
          <span style={{ fontSize: 17, lineHeight: 1 }}>+</span> Nova Transação
        </button>
      </div>
    </div>
  );
};

// ─── TRANSACTION MODAL ────────────────────────────────────────────────────────
const TODAY_ISO = "2026-03-18";

const TransactionModal = ({ state, dispatch, onClose, onNeedAccount, onNeedCard }) => {
  const [tab, setTab] = useState("expense");
  const [desc, setDesc] = useState("");
  const [value, setValue] = useState(0);
  const [date, setDate] = useState(TODAY_ISO);
  const [catId, setCatId] = useState(201);
  const [accId, setAccId] = useState(state.accounts[0]?.id || 1);
  const [cardId, setCardId] = useState(state.cards[0]?.id || 1);
  const [paymentType, setPaymentType] = useState("account");
  const [installment, setInstallment] = useState(false);
  const [numInstallments, setNumInstallments] = useState(2);
  const [error, setError] = useState("");

  const hasAccounts = state.accounts.length > 0;
  const hasCards    = state.cards.length > 0;
  const switchTab = (t) => { setTab(t); setCatId(t === "income" ? 101 : 201); setInstallment(false); setPaymentType("account"); };

  const validate = () => {
    if (!desc.trim()) return "Informe uma descrição.";
    if (!value || value <= 0) return "O valor deve ser maior que zero.";
    if (!date) return "Informe uma data válida.";
    return null;
  };

  const save = () => {
    const err = validate();
    if (err) { setError(err); return; }
    setError("");

    if (tab === "income") {
      dispatch({ type: "ADD_TX", payload: { id: Date.now(), desc, value, type: "income", catId: +catId, accId: +accId, date } });
    } else {
      const n = installment ? Math.max(2, parseInt(numInstallments) || 2) : 1;
      const linkedAccId = paymentType === "account" ? +accId : null;
      const linkedCardId = paymentType === "card" ? +cardId : null;
      if (n > 1) {
        const perInstallment = +(value / n).toFixed(2);
        const remainder = +(value - perInstallment * (n - 1)).toFixed(2);
        const txs = Array.from({ length: n }, (_, i) => {
          const d = new Date(date + "T12:00:00");
          d.setMonth(d.getMonth() + i);
          const txVal = i === n - 1 ? -remainder : -perInstallment;
          return { id: Date.now() + i, desc: `${desc} (${i + 1}/${n})`, value: txVal, type: "expense", catId: +catId, accId: linkedAccId, cardId: linkedCardId, date: d.toISOString().split("T")[0] };
        });
        dispatch({ type: "ADD_TX_BATCH", payload: txs });
        // Deduct FULL purchase value from card limit (total committed = all installments).
        // The bill per month is derived from transactions, so fatura stays per-installment.
        if (linkedCardId) dispatch({ type: "CARD_EXPENSE", payload: { cardId: linkedCardId, totalAmount: value } });
      } else {
        dispatch({ type: "ADD_TX", payload: { id: Date.now(), desc, value: -value, type: "expense", catId: +catId, accId: linkedAccId, cardId: linkedCardId, date } });
        if (linkedCardId) dispatch({ type: "CARD_EXPENSE", payload: { cardId: linkedCardId, totalAmount: value } });
      }
    }
    onClose();
  };

  const activeCats = tab === "income" ? INCOME_CATS : EXPENSE_CATS;
  const parsedN = Math.max(2, parseInt(numInstallments) || 2);
  const installmentAmt = value > 0 && parsedN > 1 ? (value / parsedN) : 0;

  return (
    <Modal title="Nova Transação" onClose={onClose}>
      {/* Tabs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, background: T.surface, borderRadius: 12, padding: 4, marginBottom: 20 }}>
        {[["income", "📈", "Receita", T.green], ["expense", "📉", "Despesa", T.red]].map(([t, emoji, label, color]) => (
          <button key={t} onClick={() => switchTab(t)} style={{
            padding: "10px", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer",
            background: tab === t ? color + "20" : "transparent",
            color: tab === t ? color : T.textMuted,
            border: `1px solid ${tab === t ? color + "55" : "transparent"}`,
            transition: "all 0.15s",
          }}>{emoji} {label}</button>
        ))}
      </div>

      {/* If income tab selected but no accounts → inline warning */}
      {tab === "income" && !hasAccounts && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{
            background: T.amber + "18", border: `1px solid ${T.amber}44`,
            borderRadius: 12, padding: "14px 16px",
            display: "flex", gap: 12, alignItems: "flex-start",
          }}>
            <span style={{ fontSize: 20, flexShrink: 0 }}>⚠️</span>
            <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
              Para registrar uma <strong style={{ color: T.text }}>receita</strong>, é necessário ter pelo menos uma{" "}
              <strong style={{ color: T.text }}>conta bancária</strong> cadastrada.
              Cartões de crédito não podem receber receitas.
            </p>
          </div>
          <button
            onClick={() => { onClose(); onNeedAccount && onNeedAccount(); }}
            style={{
              width: "100%", padding: "11px", borderRadius: 10, cursor: "pointer",
              background: T.accent, color: "#fff", border: "none",
              fontSize: 13, fontWeight: 600, fontFamily: T.font,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            }}>
            <span style={{ fontSize: 16 }}>🏦</span> Adicionar conta bancária
          </button>
          <button onClick={onClose} style={{
            width: "100%", padding: "9px", borderRadius: 10, cursor: "pointer",
            background: "transparent", color: T.textMuted,
            border: `1px solid ${T.border}`, fontSize: 12, fontFamily: T.font,
          }}>Cancelar</button>
        </div>
      )}

      {/* Expense via account but no accounts exist */}
      {tab === "expense" && paymentType === "account" && !hasAccounts && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: T.amber + "18", border: `1px solid ${T.amber}44`, borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ fontSize: 20, flexShrink: 0 }}>⚠️</span>
            <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
              Para registrar uma <strong style={{ color: T.text }}>despesa em conta bancária</strong>, é necessário ter pelo menos uma <strong style={{ color: T.text }}>conta bancária</strong> cadastrada.
            </p>
          </div>
          <button onClick={() => { onClose(); onNeedAccount && onNeedAccount(); }}
            style={{ width: "100%", padding: "11px", borderRadius: 10, cursor: "pointer", background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, fontFamily: T.font, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>🏦</span> Adicionar conta bancária
          </button>
          <button onClick={onClose} style={{ width: "100%", padding: "9px", borderRadius: 10, cursor: "pointer", background: "transparent", color: T.textMuted, border: `1px solid ${T.border}`, fontSize: 12, fontFamily: T.font }}>Cancelar</button>
        </div>
      )}

      {/* Expense via card but no cards exist */}
      {tab === "expense" && paymentType === "card" && !hasCards && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: T.amber + "18", border: `1px solid ${T.amber}44`, borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ fontSize: 20, flexShrink: 0 }}>⚠️</span>
            <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
              Para registrar uma <strong style={{ color: T.text }}>despesa em cartão de crédito</strong>, você precisa ter pelo menos um <strong style={{ color: T.text }}>cartão cadastrado</strong>.
            </p>
          </div>
          <button onClick={() => { onClose(); onNeedCard && onNeedCard(); }}
            style={{ width: "100%", padding: "11px", borderRadius: 10, cursor: "pointer", background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, fontFamily: T.font, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>💳</span> Adicionar cartão de crédito
          </button>
          <button onClick={onClose} style={{ width: "100%", padding: "9px", borderRadius: 10, cursor: "pointer", background: "transparent", color: T.textMuted, border: `1px solid ${T.border}`, fontSize: 12, fontFamily: T.font }}>Cancelar</button>
        </div>
      )}

      {/* Normal form — only when tab has the required resources */}
      {((tab === "expense" && !(paymentType === "account" && !hasAccounts) && !(paymentType === "card" && !hasCards)) || (tab === "income" && hasAccounts)) ? (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Payment type (expense only) */}
        {tab === "expense" && (
          <div>
            <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 8 }}>Tipo de pagamento</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[["account", "🏦 Conta bancária"], ["card", "💳 Cartão de crédito"]].map(([tp, label]) => (
                <button key={tp} onClick={() => { setPaymentType(tp); if (tp === "account") setInstallment(false); }} style={{
                  padding: "10px", borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: "pointer",
                  background: paymentType === tp ? T.accentGlow : T.surface,
                  color: paymentType === tp ? T.accent : T.textSub,
                  border: `1px solid ${paymentType === tp ? T.accent + "88" : T.border}`,
                  transition: "all 0.15s",
                }}>{label}</button>
              ))}
            </div>
          </div>
        )}

        <TextInput label="Descrição" value={desc} onChange={e => setDesc(e.target.value)} placeholder="Ex: Mercado, Salário, iFood…" required />
        <CurrencyInput label="Valor" value={value} onChange={setValue} required />

        {/* Installment (only for card payments) */}
        {tab === "expense" && paymentType === "card" && (
          <div style={{ background: T.surface, borderRadius: 10, padding: 12, border: `1px solid ${T.border}` }}>
            <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer" }}>
              <input type="checkbox" checked={installment} onChange={e => setInstallment(e.target.checked)} />
              <span style={{ fontSize: 13, fontWeight: 500, color: T.textSub }}>Compra parcelada</span>
            </label>
            {installment && (
              <div style={{ marginTop: 12 }}>
                <TextInput label="Número de parcelas" value={numInstallments}
                  onChange={e => setNumInstallments(e.target.value)} type="number" />
                {installmentAmt > 0 && (
                  <div style={{ marginTop: 10, background: T.accentGlow, borderRadius: 8, padding: "9px 12px", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 14, color: T.textSub }}>
                      {parsedN}× de
                    </span>
                    <ValueDisplay value={installmentAmt} size="sm" color={T.accent} />
                    <span style={{ fontSize: 12, color: T.textMuted, marginLeft: "auto" }}>
                      Total: R$ {value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <DateInput label="Data" value={date} onChange={setDate} required />

        {/* Categories */}
        <div>
          <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Categoria</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
            {activeCats.map(c => {
              const isActive = +catId === c.id;
              return (
                <button key={c.id} onClick={() => setCatId(c.id)} style={{
                  padding: "9px 4px", borderRadius: 9, fontSize: 10, fontWeight: 700, cursor: "pointer",
                  background: isActive ? c.color + "28" : T.surface,
                  color: isActive ? c.color : T.textMuted,
                  border: `1px solid ${isActive ? c.color + "66" : T.border}`,
                  transition: "all 0.15s", display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  textTransform: "uppercase", letterSpacing: 0.3,
                }}>
                  <span style={{ fontSize: 18 }}>{c.icon}</span>
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account or Card selector */}
        {(tab === "income" || paymentType === "account") && state.accounts.length > 0 && (
          <SelectInput
            label={tab === "income" ? "Conta de destino" : "Conta bancária"}
            value={accId}
            onChange={e => setAccId(e.target.value)}
            options={state.accounts.map(a => ({ value: a.id, label: `${a.name} · ${a.bank}` }))}
            required
          />
        )}
        {tab === "expense" && paymentType === "card" && state.cards.length > 0 && (
          <SelectInput
            label="Cartão de crédito"
            value={cardId}
            onChange={e => setCardId(e.target.value)}
            options={state.cards.map(c => ({ value: c.id, label: c.name ? `${c.name} · ${c.bank}` : c.bank }))}
            required
          />
        )}

        {/* Error */}
        {error && (
          <div style={{ background: T.redGlow, border: `1px solid ${T.red}44`, borderRadius: 9, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
            <AlertTriangle size={13} color={T.red} />
            <span style={{ fontSize: 12, color: T.red, fontWeight: 500 }}>{error}</span>
          </div>
        )}

        <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center", padding: "13px" }}>
          {tab === "income"
            ? "Registrar Receita"
            : installment
              ? `Criar ${parsedN} parcelas`
              : "Registrar Despesa"}
        </Btn>
      </div>
      ) : null}
    </Modal>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
const Dashboard = ({ state, filterDate }) => {
  const monthTxs     = filterByMonth(state.transactions, filterDate);
  const totalBalance = state.accounts.reduce((s, a) => s + a.balance, 0);
  const monthIncome  = monthTxs.filter(t => t.value > 0).reduce((s, t) => s + t.value, 0);
  const monthExpense = monthTxs.filter(t => t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0);
  const result       = monthIncome - monthExpense;
  const evolution    = getMonthlyEvolution(state.transactions, filterDate);

  const catPie = EXPENSE_CATS.map(c => ({
    name: c.name, value: monthTxs.filter(t => t.catId === c.id && t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0), color: c.color,
  })).filter(c => c.value > 0).sort((a, b) => b.value - a.value).slice(0, 5);

  const recent = [...monthTxs].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader
        title="Dashboard"
        subtitle={`${MONTH_NAMES[filterDate.month - 1]} ${filterDate.year} · Visão geral`}
      />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14, marginBottom: 20 }}>
        <StatCard label="Saldo Total"     rawValue={totalBalance}  icon={Wallet}       color={T.accent} />
        <StatCard label="Receitas do Mês" rawValue={monthIncome}   icon={TrendingUp}   color={T.green} />
        <StatCard label="Despesas do Mês" rawValue={monthExpense}  icon={TrendingDown} color={T.red} />
        <StatCard label="Resultado Mês"   rawValue={result}        icon={BarChart3}    color={result >= 0 ? T.green : T.red} signed sub={result >= 0 && result > 0 ? "Saldo positivo ✨" : result < 0 ? "Atenção nos gastos" : ""} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14, marginBottom: 14 }}>
        <Card>
          <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 11, color: T.textSub, letterSpacing: 0.8, textTransform: "uppercase" }}>Evolução Financeira — 6 meses</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={evolution}>
              <defs>
                <linearGradient id="gI" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={T.green} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={T.green} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gE" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={T.red} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={T.red} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
              <XAxis dataKey="month" tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 12 }} formatter={v => `R$ ${(+v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`} />
              <Area type="monotone" dataKey="income"  stroke={T.green} fill="url(#gI)" strokeWidth={2} name="Receitas" />
              <Area type="monotone" dataKey="expense" stroke={T.red}   fill="url(#gE)" strokeWidth={2} name="Despesas" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 11, color: T.textSub, letterSpacing: 0.8, textTransform: "uppercase" }}>Gastos por Categoria</div>
          {catPie.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={catPie} cx="50%" cy="50%" innerRadius={38} outerRadius={58} dataKey="value" paddingAngle={3}>
                    {catPie.map((c, i) => <Cell key={i} fill={c.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 12 }} formatter={v => `R$ ${(+v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`} />
                </PieChart>
              </ResponsiveContainer>
              {catPie.map((c, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 7, fontSize: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <div style={{ width: 7, height: 7, borderRadius: 99, background: c.color, flexShrink: 0 }} />
                    <span style={{ color: T.textSub }}>{c.name}</span>
                  </div>
                  <ValueDisplay value={c.value} size="xs" color={T.text} />
                </div>
              ))}
            </>
          ) : (
            <div style={{ padding: "32px 0", textAlign: "center", color: T.textMuted, fontSize: 13 }}>Sem despesas neste mês</div>
          )}
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
        <Card>
          <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 11, color: T.textSub, letterSpacing: 0.8, textTransform: "uppercase" }}>Suas Contas</div>
          {state.accounts.map((a, i) => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: i < state.accounts.length - 1 ? `1px solid ${T.border}` : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, background: a.color + "22", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Building2 size={14} color={a.color} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{a.name}</div>
                  <div style={{ fontSize: 11, color: T.textMuted, marginTop: 1 }}>{a.bank} · {a.type}</div>
                </div>
              </div>
              <ValueDisplay value={a.balance} size="sm" color={T.green} />
            </div>
          ))}
        </Card>

        <Card>
          <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 11, color: T.textSub, letterSpacing: 0.8, textTransform: "uppercase" }}>Últimas Transações</div>
          {recent.length === 0
            ? <div style={{ padding: "32px 0", textAlign: "center", color: T.textMuted, fontSize: 13 }}>Nenhuma transação este mês</div>
            : recent.map((t, i) => {
              const cat = getCat(t.catId);
              return (
                <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: i < recent.length - 1 ? `1px solid ${T.border}` : "none" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{ width: 30, height: 30, background: cat.color + "22", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, flexShrink: 0 }}>{cat.icon}</div>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 12, lineHeight: 1.2 }}>{t.desc}</div>
                      <div style={{ fontSize: 10, color: T.textMuted, marginTop: 2 }}>{fmtDate(t.date)}</div>
                    </div>
                  </div>
                  <ValueDisplay value={t.value} size="xs" signed color={t.value > 0 ? T.green : T.red} />
                </div>
              );
            })
          }
        </Card>
      </div>
    </div>
  );
};

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────
const Transactions = ({ state, dispatch, openTxModal, filterDate }) => {
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => { setSelected(new Set()); }, [typeFilter, search, filterDate.month, filterDate.year]);

  const monthTxs = filterByMonth(state.transactions, filterDate);
  const filtered = monthTxs.filter(t => {
    const matchType = typeFilter === "all" || (typeFilter === "income" && t.value > 0) || (typeFilter === "expense" && t.value < 0);
    const matchSearch = !search || t.desc.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  const allChecked  = filtered.length > 0 && selected.size === filtered.length;
  const someSelected = selected.size > 0;

  const toggleOne = (id) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(filtered.map(t => t.id)));

  const doBulkDelete = () => {
    dispatch({ type: "DEL_TX_BATCH", payload: Array.from(selected) });
    setSelected(new Set());
    setConfirmBulk(false);
  };
  const doSingleDelete = (id) => {
    dispatch({ type: "DEL_TX", payload: id });
    setConfirmId(null);
  };

  const monthIncome  = monthTxs.filter(t => t.value > 0).reduce((s, t) => s + t.value, 0);
  const monthExpense = monthTxs.filter(t => t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0);

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader
        title="Transações"
        subtitle={`${MONTH_NAMES[filterDate.month - 1]} ${filterDate.year} · ${filtered.length} registros`}
        action={<Btn icon={Plus} onClick={openTxModal}>Nova Transação</Btn>}
      />

      {/* Summary row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, marginBottom: 20 }}>
        <Card style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: T.greenGlow, borderRadius: 9, padding: 9, lineHeight: 0 }}><TrendingUp size={16} color={T.green} /></div>
          <div>
            <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase" }}>Receitas</div>
            <ValueDisplay value={monthIncome} size="sm" color={T.green} />
          </div>
        </Card>
        <Card style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: T.redGlow, borderRadius: 9, padding: 9, lineHeight: 0 }}><TrendingDown size={16} color={T.red} /></div>
          <div>
            <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase" }}>Despesas</div>
            <ValueDisplay value={monthExpense} size="sm" color={T.red} />
          </div>
        </Card>
        <Card style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: T.accentGlow, borderRadius: 9, padding: 9, lineHeight: 0 }}><BarChart3 size={16} color={T.accent} /></div>
          <div>
            <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase" }}>Saldo</div>
            <ValueDisplay value={monthIncome - monthExpense} size="sm" signed />
          </div>
        </Card>
      </div>

      {/* Filter bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {[["all","Todas"],["income","Receitas"],["expense","Despesas"]].map(([f, label]) => (
          <button key={f} onClick={() => setTypeFilter(f)} style={{
            padding: "7px 16px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
            background: typeFilter === f ? T.accent : T.card,
            color: typeFilter === f ? "#fff" : T.textSub,
            border: `1px solid ${typeFilter === f ? T.accent : T.border}`,
            transition: "all 0.15s",
          }}>{label}</button>
        ))}
        {someSelected && (
          <button onClick={() => setConfirmBulk(true)} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 8,
            fontSize: 12, fontWeight: 600, cursor: "pointer", animation: "fadeSlide 0.15s ease",
            background: T.redGlow, color: T.red, border: `1px solid ${T.red}44`,
          }}>
            <Trash2 size={12} /> Excluir selecionadas ({selected.size})
          </button>
        )}
        <div style={{ flex: 1 }} />
        <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 9, padding: "7px 12px", display: "flex", alignItems: "center", gap: 7, width: 220 }}>
          <Search size={12} color={T.textMuted} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar transações..."
            style={{ background: "none", fontSize: 12, color: T.text, flex: 1, border: "none", outline: "none" }} />
          {search && <button onClick={() => setSearch("")} style={{ color: T.textMuted, lineHeight: 0 }}><X size={12} /></button>}
        </div>
      </div>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${T.border}`, background: T.surface }}>
              <th style={{ padding: "12px 16px", width: 44 }}>
                <input type="checkbox" checked={allChecked} onChange={toggleAll} title="Selecionar todas" />
              </th>
              {[["Descrição","left"],["Categoria","left"],["Conta","left"],["Data","left"],["Valor","right"],["","center"]].map(([h, align], i) => (
                <th key={i} style={{ padding: "10px 16px", textAlign: align, fontSize: 10, fontWeight: 700, color: T.textMuted, letterSpacing: 1, textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((t, idx) => {
              const cat = getCat(t.catId);
              const acc = state.accounts.find(a => a.id === t.accId);
              const isSel = selected.has(t.id);
              return (
                <tr key={t.id} style={{ borderBottom: idx < filtered.length - 1 ? `1px solid ${T.border}` : "none", background: isSel ? T.accentGlow : "transparent", transition: "background 0.12s" }}
                  onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = T.cardHover; }}
                  onMouseLeave={e => { e.currentTarget.style.background = isSel ? T.accentGlow : "transparent"; }}>
                  <td style={{ padding: "12px 16px" }}>
                    <input type="checkbox" checked={isSel} onChange={() => toggleOne(t.id)} />
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 32, height: 32, background: cat.color + "22", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>{cat.icon}</div>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{t.desc}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <Badge color={cat.color}>{cat.name}</Badge>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: T.textSub }}>{acc?.name || "—"}</td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: T.textSub }}>{fmtDate(t.date)}</td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <ValueDisplay value={t.value} size="sm" signed color={t.value > 0 ? T.green : T.red} />
                  </td>
                  <td style={{ padding: "12px 10px 12px 0", textAlign: "center" }}>
                    <button onClick={() => setConfirmId(t.id)}
                      style={{ color: T.textMuted, borderRadius: 7, padding: "5px 6px", lineHeight: 0, transition: "all 0.15s", background: "transparent", border: "none" }}
                      onMouseEnter={e => { e.currentTarget.style.color = T.red; e.currentTarget.style.background = T.redGlow; }}
                      onMouseLeave={e => { e.currentTarget.style.color = T.textMuted; e.currentTarget.style.background = "transparent"; }}
                      title="Excluir transação">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ padding: 52, textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>📭</div>
            <div style={{ color: T.textMuted, fontSize: 13 }}>Nenhuma transação encontrada</div>
          </div>
        )}
        </div>
      </Card>

      {confirmBulk && (
        <ConfirmModal
          title="Excluir transações selecionadas"
          message={`Tem certeza que deseja excluir ${selected.size} transação(ões)? Esta ação não pode ser desfeita.`}
          onConfirm={doBulkDelete}
          onClose={() => setConfirmBulk(false)}
        />
      )}
      {confirmId !== null && (
        <ConfirmModal
          title="Excluir transação"
          message="Tem certeza que deseja excluir esta transação? Esta ação não pode ser desfeita."
          onConfirm={() => doSingleDelete(confirmId)}
          onClose={() => setConfirmId(null)}
        />
      )}
    </div>
  );
};

// ─── ACCOUNTS ─────────────────────────────────────────────────────────────────
const Accounts = ({ state, dispatch, autoOpenAdd = false, onAutoOpenHandled }) => {
  const [modal, setModal] = useState(false);
  const [confirmDelId, setConfirmDelId] = useState(null);
  useEffect(() => {
    if (autoOpenAdd) { setModal(true); onAutoOpenHandled && onAutoOpenHandled(); }
  }, [autoOpenAdd]);
  const [form, setForm] = useState({ name: "", bank: "", type: "Corrente", balance: 0, color: "#3b82f6" });
  const COLORS = ["#3b82f6","#10b981","#8b5cf6","#f59e0b","#ef4444","#06b6d4"];
  const total = state.accounts.reduce((s, a) => s + a.balance, 0);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const doDelete = (id) => { dispatch({ type: "DEL_ACCOUNT", payload: id }); setConfirmDelId(null); };

  const [formErr, setFormErr] = useState("");
  const save = () => {
    if (!form.bank.trim()) { setFormErr("Preencha o nome do banco."); return; }
    setFormErr("");
    dispatch({ type: "ADD_ACCOUNT", payload: { ...form, id: Date.now(), initialBalance: form.balance } });
    setModal(false);
    setFormErr("");
    setForm({ name: "", bank: "", type: "Corrente", balance: 0, color: "#3b82f6" });
  };

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader title="Contas Bancárias" subtitle="Gerencie suas contas"
        action={<Btn icon={Plus} onClick={() => setModal(true)}>Nova Conta</Btn>} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, marginBottom: 20 }}>
        {state.accounts.map(a => (
          <Card key={a.id} style={{ background: `linear-gradient(135deg, ${a.color}16, ${T.card})`, border: `1px solid ${a.color}28` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div style={{ background: a.color + "28", borderRadius: 10, padding: 10, lineHeight: 0 }}>
                <Building2 size={17} color={a.color} />
              </div>
              <Badge color={a.color}>{a.type}</Badge>
            </div>
            <ValueDisplay value={a.balance} size="md" color={T.green} />
            <div style={{ fontWeight: 700, fontSize: 13, marginTop: 8 }}>{a.name || a.bank}</div>
            <div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>{a.bank}</div>
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${T.border}` }}>
              <button onClick={() => setConfirmDelId(a.id)}
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7, background: T.redGlow, color: T.red, border: `1px solid ${T.red}33`, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                🗑 Excluir conta
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Card style={{ padding: 22 }}>
        <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 600, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 10 }}>Saldo consolidado · {state.accounts.length} contas</div>
        <ValueDisplay value={total} size="lg" color={T.green} />
      </Card>

      {confirmDelId !== null && (
        <ConfirmModal
          title="Excluir conta"
          message="Tem certeza que deseja excluir esta conta? As transações vinculadas a ela continuarão existindo, mas sem vínculo com conta."
          onConfirm={() => doDelete(confirmDelId)}
          onClose={() => setConfirmDelId(null)}
        />
      )}
      {modal && (
        <Modal title="Nova Conta Bancária" onClose={() => { setModal(false); setFormErr(""); }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <TextInput label="Banco" value={form.bank} onChange={e => setF("bank", e.target.value)} placeholder="Ex: Nubank" required />
            <TextInput label="Nome da Conta (opcional)" value={form.name} onChange={e => setF("name", e.target.value)} placeholder="Ex: Conta Principal, PJ, Reserva" />
            <SelectInput label="Tipo" value={form.type} onChange={e => setF("type", e.target.value)}
              options={["Corrente","Poupança","Investimento","Digital"].map(t => ({ value: t, label: t }))} />
            <CurrencyInput label="Saldo Inicial" value={form.balance} onChange={v => setF("balance", v)} />
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Cor</label>
              <div style={{ display: "flex", gap: 8 }}>
                {COLORS.map(c => <button key={c} onClick={() => setF("color", c)} style={{ width: 26, height: 26, borderRadius: 99, background: c, border: form.color === c ? "3px solid #fff" : "3px solid transparent", cursor: "pointer" }} />)}
              </div>
            </div>
            {formErr && (
              <div style={{ background: T.redGlow, border: `1px solid ${T.red}44`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.red, fontWeight: 500 }}>⚠️ {formErr}</div>
            )}
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>Adicionar Conta</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── CARDS ────────────────────────────────────────────────────────────────────
const Cards = ({ state, dispatch, autoOpenAdd = false, onAutoOpenHandled }) => {
  const [modal, setModal] = useState(false);
  const [confirmDelId, setConfirmDelId] = useState(null);
  useEffect(() => {
    if (autoOpenAdd) { setModal(true); onAutoOpenHandled && onAutoOpenHandled(); }
  }, [autoOpenAdd]);
  const [form, setForm] = useState({ name: "", bank: "", limit: 0, used: 0, closing: "", due: "", color: "#8b5cf6" });
  const COLORS = ["#8b5cf6","#f59e0b","#3b82f6","#10b981","#ef4444","#06b6d4"];
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const doDelete = (id) => { dispatch({ type: "DEL_CARD", payload: id }); setConfirmDelId(null); };

  const save = () => {
    if (!form.bank) return;
    dispatch({ type: "ADD_CARD", payload: { ...form, id: Date.now(), closing: parseInt(form.closing) || 1, due: parseInt(form.due) || 1 } });
    setModal(false);
    setForm({ name: "", bank: "", limit: 0, used: 0, closing: "", due: "", color: "#8b5cf6" });
  };

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader title="Cartões de Crédito" subtitle="Faturas e limites"
        action={<Btn icon={Plus} onClick={() => setModal(true)}>Novo Cartão</Btn>} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 20 }}>
        {state.cards.map(c => {
          const available = c.limit - c.used;
          const usedPct = pct(c.used, c.limit);
          const barColor = usedPct > 80 ? T.red : usedPct > 60 ? T.amber : c.color;
          return (
            <Card key={c.id} style={{ background: `linear-gradient(135deg, ${c.color}12, ${T.card})`, border: `1px solid ${c.color}30`, padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                <div>
                  <div style={{ fontSize: 10, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>{c.bank}</div>
                  <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4, letterSpacing: "-0.02em" }}>{c.name || c.bank}</div>
                </div>
                <div style={{ background: c.color + "22", borderRadius: 10, padding: 10, lineHeight: 0 }}>
                  <CreditCard size={17} color={c.color} />
                </div>
              </div>
              <div style={{ fontFamily: "'Courier New', monospace", fontSize: 14, letterSpacing: 3, color: T.textMuted, marginBottom: 24 }}>
                •••• •••• •••• ••••
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 20 }}>
                {[["LIMITE",c.limit,T.text],["FATURA",c.used,T.red],["DISPONÍVEL",available,T.green]].map(([lbl, val, col]) => (
                  <div key={lbl}>
                    <div style={{ fontSize: 9, color: T.textMuted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 5, textTransform: "uppercase" }}>{lbl}</div>
                    <ValueDisplay value={val} size="xs" color={col} />
                  </div>
                ))}
              </div>
              <ProgressBar value={usedPct} color={barColor} height={8} />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 11 }}>
                <span style={{ fontWeight: 700, color: usedPct > 80 ? T.red : T.textMuted }}>{usedPct}% utilizado</span>
                <span style={{ color: T.textMuted }}>Fecha {c.closing} · Vence {c.due}</span>
              </div>
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${T.border}` }}>
                <button onClick={() => setConfirmDelId(c.id)}
                  style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7, background: T.redGlow, color: T.red, border: `1px solid ${T.red}33`, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                  🗑 Excluir cartão
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {confirmDelId !== null && (
        <ConfirmModal
          title="Excluir cartão"
          message="Tem certeza que deseja excluir este cartão? Esta ação não pode ser desfeita."
          onConfirm={() => doDelete(confirmDelId)}
          onClose={() => setConfirmDelId(null)}
        />
      )}
      {modal && (
        <Modal title="Novo Cartão de Crédito" onClose={() => setModal(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <TextInput label="Nome do Cartão" value={form.name} onChange={e => setF("name", e.target.value)} placeholder="Ex: Roxinho, Black, Platinum (opcional)" />
            <TextInput label="Banco" value={form.bank} onChange={e => setF("bank", e.target.value)} placeholder="Ex: Nubank" required />
            <CurrencyInput label="Limite Total" value={form.limit} onChange={v => setF("limit", v)} />
            <CurrencyInput label="Fatura Atual" value={form.used} onChange={v => setF("used", v)} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <TextInput label="Dia de Fechamento" value={form.closing} onChange={e => setF("closing", e.target.value)} type="number" />
              <TextInput label="Dia de Vencimento" value={form.due} onChange={e => setF("due", e.target.value)} type="number" />
            </div>
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Cor do Cartão</label>
              <div style={{ display: "flex", gap: 8 }}>
                {COLORS.map(c => <button key={c} onClick={() => setF("color", c)} style={{ width: 26, height: 26, borderRadius: 99, background: c, border: form.color === c ? "3px solid #fff" : "3px solid transparent", cursor: "pointer" }} />)}
              </div>
            </div>
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>Adicionar Cartão</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── LOANS ────────────────────────────────────────────────────────────────────
const Loans = ({ state, dispatch }) => {
  const [subTab, setSubTab] = useState("taken"); // "taken" | "given"
  const [modal, setModal] = useState(false);
  const [confirmDelId, setConfirmDelId] = useState(null);
  const EMPTY = { name: "", total: 0, paid: 0, installments: "", installmentsDone: "0", rate: "", type: subTab, partner: "", loanDate: "2026-03-20", startMonth: "2026-03", singleInstallment: false };
  const [form, setForm] = useState(EMPTY);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setForm({ ...EMPTY, type: subTab }); setModal(true); };
  const save = () => {
    if (!form.name.trim()) return;
    const installments = form.singleInstallment ? 1 : (parseInt(form.installments) || 1);
    dispatch({ type: "ADD_LOAN", payload: {
      ...form, id: Date.now(),
      installments,
      installmentsDone: parseInt(form.installmentsDone) || 0,
      rate: parseFloat(form.rate) || 0,
      loanDate: form.loanDate || "2026-03-20",
      startMonth: form.startMonth || "2026-03",
    }});
    setModal(false);
  };
  const doDelete = (id) => { dispatch({ type: "DEL_LOAN", payload: id }); setConfirmDelId(null); };

  const loans = (state.loans || []).filter(l => l.type === subTab);

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader
        title="Empréstimos"
        subtitle="Controle de empréstimos tomados e concedidos"
        action={<Btn icon={Plus} onClick={openAdd}>Novo Empréstimo</Btn>}
      />

      {/* Sub-tabs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, background: T.surface, borderRadius: 12, padding: 4, marginBottom: 20, maxWidth: 360 }}>
        {[["taken","📥 Tomados", T.red], ["given","📤 Concedidos", T.green]].map(([id, label, color]) => (
          <button key={id} onClick={() => setSubTab(id)} style={{
            padding: "9px", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer",
            background: subTab === id ? color + "20" : "transparent",
            color: subTab === id ? color : T.textMuted,
            border: `1px solid ${subTab === id ? color + "55" : "transparent"}`,
            transition: "all 0.15s",
          }}>{label}</button>
        ))}
      </div>

      {loans.length === 0 ? (
        <Card style={{ padding: 40, textAlign: "center" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>{subTab === "taken" ? "🏦" : "🤝"}</div>
          <div style={{ color: T.textMuted, fontSize: 13 }}>
            Nenhum empréstimo {subTab === "taken" ? "tomado" : "concedido"} cadastrado
          </div>
          <button onClick={openAdd} style={{ marginTop: 16, padding: "9px 20px", borderRadius: 9, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>
            + Adicionar
          </button>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {loans.map(l => {
            const remaining = l.total - l.paid;
            const progress  = pct(l.paid, l.total);
            const instVal   = l.installments > 0 ? l.total / l.installments : 0;
            const color     = subTab === "taken" ? T.red : T.green;
            return (
              <Card key={l.id} style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 38, height: 38, background: color + "22", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Landmark size={16} color={color} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{l.name}</div>
                      <div style={{ fontSize: 12, color: T.textMuted, marginTop: 2 }}>{l.partner}</div>
                    </div>
                  </div>
                  <Badge color={color}>{subTab === "taken" ? "Tomado" : "Concedido"}</Badge>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(80px,1fr))", gap: 10, marginBottom: 14 }}>
                  {[["TOTAL",l.total,T.text],["PAGO",l.paid,T.green],["RESTANTE",remaining,T.red],["PARCELA",instVal,T.amber]].map(([lbl,val,col]) => (
                    <div key={lbl} style={{ background: T.surface, borderRadius: 9, padding: "10px 12px" }}>
                      <div style={{ fontSize: 9, color: T.textMuted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 6, textTransform: "uppercase" }}>{lbl}</div>
                      <ValueDisplay value={val} size="xs" color={col} />
                    </div>
                  ))}
                </div>
                <ProgressBar value={progress} color={subTab === "taken" ? T.amber : T.green} height={8} />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, flexWrap: "wrap", gap: 6 }}>
                  <span style={{ fontSize: 11, color: T.textSub, fontWeight: 600 }}>{progress}% quitado</span>
                  <span style={{ fontSize: 11, color: T.textMuted }}>
                    {l.installmentsDone}/{l.installments} parcelas{l.rate > 0 ? ` · ${l.rate}% a.m.` : ""}
                    {l.startMonth && ` · Início ${l.startMonth}`}
                  </span>
                  <button onClick={() => setConfirmDelId(l.id)}
                    style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 7, background: T.redGlow, color: T.red, border: `1px solid ${T.red}33`, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
                    🗑 Excluir
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {confirmDelId !== null && (
        <ConfirmModal
          title="Excluir empréstimo"
          message="Tem certeza que deseja excluir este empréstimo? Esta ação não pode ser desfeita."
          onConfirm={() => doDelete(confirmDelId)}
          onClose={() => setConfirmDelId(null)}
        />
      )}

      {/* Modal: single-column layout, no small 3-col grids (fixes truncation) */}
      {modal && (
        <Modal title={`Novo Empréstimo ${subTab === "taken" ? "Tomado" : "Concedido"}`} onClose={() => setModal(false)} width={480}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <TextInput label="Descrição" value={form.name} onChange={e => setF("name", e.target.value)} placeholder={subTab === "taken" ? "Ex: Financiamento carro, Pessoal..." : "Ex: Empréstimo para amigo..."} required />
            <TextInput label={subTab === "taken" ? "Credor / Banco" : "Devedor / Pessoa"} value={form.partner} onChange={e => setF("partner", e.target.value)} placeholder={subTab === "taken" ? "Ex: Banco Itaú, Caixa..." : "Ex: João Silva..."} />
            <CurrencyInput label="Valor Total" value={form.total} onChange={v => setF("total", v)} />
            <CurrencyInput label="Valor Já Pago/Recebido" value={form.paid} onChange={v => setF("paid", v)} />
            {subTab === "given" && (
              <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: "12px 14px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer" }}>
                  <input type="checkbox" checked={!!form.singleInstallment} onChange={e => setF("singleInstallment", e.target.checked)} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>Parcela única</div>
                    <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>O valor total será recebido em uma única parcela no mês de início</div>
                  </div>
                </label>
              </div>
            )}
            {!form.singleInstallment && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <TextInput label="Nº de Parcelas" value={form.installments} onChange={e => setF("installments", e.target.value)} type="number" placeholder="Ex: 36" />
              <TextInput label="Parcelas já pagas" value={form.installmentsDone} onChange={e => setF("installmentsDone", e.target.value)} type="number" placeholder="0" />
            </div>
            )}
            <TextInput label="Taxa de Juros a.m. (%)" value={form.rate} onChange={e => setF("rate", e.target.value)} type="number" placeholder="0 para sem juros" />
            <DateInput label="Data do empréstimo" value={form.loanDate} onChange={v => setF("loanDate", v)} />
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>
                Mês de início das cobranças
              </label>
              <input
                type="month"
                value={form.startMonth || ""}
                onChange={e => setF("startMonth", e.target.value)}
                style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: "10px 14px", fontSize: 14, color: T.text, outline: "none", width: "100%", fontFamily: T.font }}
                onFocus={e => e.target.style.borderColor = T.accent}
                onBlur={e => e.target.style.borderColor = T.border}
              />
              <div style={{ fontSize: 11, color: T.textMuted, marginTop: 4 }}>
                Define a partir de qual mês as parcelas começam a aparecer
              </div>
            </div>
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>Salvar Empréstimo</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── SAFES ────────────────────────────────────────────────────────────────────
const Safes = ({ state, dispatch, onNeedAccount }) => {
  const [modal, setModal]       = useState(false);
  const [safeTxModal, setSafeTxModal] = useState(null); // { safeId, type: "deposit"|"withdraw" }
  const [confirmDelId, setConfirmDelId] = useState(null);
  const [blockedDelSafe, setBlockedDelSafe] = useState(null);
  const ICONS   = ["🏦","✈️","🏠","💻","🚗","💍","🎓","🛡️","🌟","🎮"];
  const COLORS  = ["#10b981","#3b82f6","#8b5cf6","#f59e0b","#ef4444","#06b6d4"];
  const EMPTY_F = { name: "", initialBalance: 0, accId: state.accounts[0]?.id || "", icon: "🏦", color: "#10b981" };
  const [form, setForm] = useState(EMPTY_F);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const noAccounts = state.accounts.length === 0;

  const openAdd = () => {
    if (noAccounts) { onNeedAccount && onNeedAccount(); return; }
    setForm({ ...EMPTY_F, accId: state.accounts[0]?.id || "" });
    setModal(true);
  };

  const save = () => {
    if (!form.name.trim() || !form.accId) return;
    const { goal: _g, ...safeForm } = form; // goal removed from cofre
    dispatch({ type: "ADD_SAFE", payload: { ...safeForm, id: Date.now(), balance: form.initialBalance || 0 } });
    setModal(false);
    setForm(EMPTY_F);
  };

  const doDelete = (id) => {
    dispatch({ type: "DEL_SAFE", payload: id });
    setConfirmDelId(null);
  };

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader title="Cofre" subtitle="Reservas vinculadas às suas contas"
        action={<Btn icon={Plus} onClick={openAdd}>Novo Cofre</Btn>} />

      {noAccounts && (
        <Card style={{ padding: 28, textAlign: "center", marginBottom: 20, border: `1px solid ${T.amber}44`, background: T.amber + "08" }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>⚠️</div>
          <div style={{ color: T.textSub, fontSize: 13, marginBottom: 16 }}>
            Você precisa ter uma <strong style={{ color: T.text }}>conta bancária</strong> cadastrada para criar um cofre.
          </div>
          <button onClick={() => onNeedAccount && onNeedAccount()}
            style={{ padding: "9px 20px", borderRadius: 9, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>
            🏦 Adicionar conta bancária
          </button>
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
        {state.safes.map(s => {
          const progress = 0; // goal field removed from cofre
          const acc = state.accounts.find(a => a.id === s.accId);
          return (
            <Card key={s.id} style={{ background: `linear-gradient(145deg, ${s.color}16, ${T.card})`, border: `1px solid ${s.color}28` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontSize: 28 }}>{s.icon}</span>

              </div>
              <ValueDisplay value={s.balance} size="md" color={T.green} />
              <div style={{ fontWeight: 700, fontSize: 13, marginTop: 6 }}>{s.name}</div>

              {acc && (
                <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2, marginBottom: 10 }}>
                  🏦 {acc.name || acc.bank}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 12 }}>
                <button onClick={() => setSafeTxModal({ safeId: s.id, type: "deposit", safeName: s.name, accId: s.accId })}
                  style={{ padding: "7px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.greenGlow, color: T.green, border: `1px solid ${T.green}33` }}>
                  + Depositar
                </button>
                <button onClick={() => setSafeTxModal({ safeId: s.id, type: "withdraw", safeName: s.name, accId: s.accId })}
                  style={{ padding: "7px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.redGlow, color: T.red, border: `1px solid ${T.red}33` }}>
                  − Retirar
                </button>
              </div>
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${T.border}` }}>
                <button onClick={() => s.balance > 0 ? setBlockedDelSafe(s) : setConfirmDelId(s.id)}
                  style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 7, background: T.redGlow, color: T.red, border: `1px solid ${T.red}33`, fontSize: 10, fontWeight: 600, cursor: "pointer" }}>
                  🗑 Remover cofre
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Create Safe Modal */}
      {modal && (
        <Modal title="Novo Cofre" onClose={() => setModal(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <TextInput label="Nome do Cofre" value={form.name} onChange={e => setF("name", e.target.value)} placeholder="Ex: Viagem para Paris" required />
            <SelectInput label="Conta bancária vinculada" value={form.accId} onChange={e => setF("accId", +e.target.value)}
              options={state.accounts.map(a => ({ value: a.id, label: `${a.name || a.bank} · ${a.bank}` }))} required />

            <CurrencyInput label="Valor já guardado" value={form.initialBalance} onChange={v => setF("initialBalance", v)} />
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Ícone</label>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {ICONS.map(ic => (
                  <button key={ic} onClick={() => setF("icon", ic)}
                    style={{ fontSize: 20, padding: 8, borderRadius: 9, cursor: "pointer", background: form.icon === ic ? T.accentGlow : T.surface, border: `1px solid ${form.icon === ic ? T.accent : T.border}` }}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Cor</label>
              <div style={{ display: "flex", gap: 8 }}>
                {COLORS.map(c => <button key={c} onClick={() => setF("color", c)} style={{ width: 26, height: 26, borderRadius: 99, background: c, border: form.color === c ? "3px solid #fff" : "3px solid transparent", cursor: "pointer" }} />)}
              </div>
            </div>
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>Criar Cofre</Btn>
          </div>
        </Modal>
      )}

      {/* Deposit / Withdraw Modal */}
      {safeTxModal && (
        <SafeTxModal
          info={safeTxModal}
          state={state}
          dispatch={dispatch}
          onClose={() => setSafeTxModal(null)}
        />
      )}

      {/* Blocked: balance > 0 → must withdraw first */}
      {blockedDelSafe && (
        <Modal title="Cofre com saldo" onClose={() => setBlockedDelSafe(null)} width={400}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ background: T.amber + "18", border: `1px solid ${T.amber}44`, borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ fontSize: 22, flexShrink: 0 }}>⚠️</span>
              <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
                Não é possível remover este cofre pois ainda existe{" "}
                <strong style={{ color: T.green }}>
                  R$ {(blockedDelSafe.balance || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>{" "}armazenado. Transfira o valor para uma conta bancária antes de remover.
              </p>
            </div>
            <Btn
              onClick={() => {
                const safe = blockedDelSafe;
                setBlockedDelSafe(null);
                setSafeTxModal({ safeId: safe.id, type: "withdraw", safeName: safe.name, accId: safe.accId });
              }}
              variant="success" icon={Check}
              style={{ width: "100%", justifyContent: "center" }}>
              Transferir dinheiro agora
            </Btn>
            <Btn onClick={() => setBlockedDelSafe(null)} variant="ghost" style={{ width: "100%", justifyContent: "center" }}>
              Cancelar
            </Btn>
          </div>
        </Modal>
      )}

      {/* Delete confirmation — only shown when balance = 0 */}
      {confirmDelId !== null && (
        <ConfirmModal
          title="Remover cofre"
          message="Tem certeza que deseja remover este cofre? Esta ação não pode ser desfeita."
          onConfirm={() => doDelete(confirmDelId)}
          onClose={() => setConfirmDelId(null)}
        />
      )}
    </div>
  );
};

// ─── SAFE TX MODAL (deposit/withdraw with account + date) ─────────────────────
const SafeTxModal = ({ info, state, dispatch, onClose }) => {
  const TODAY_S = new Date().toISOString().split("T")[0];
  const isDeposit = info.type === "deposit";
  const [amount, setAmount]   = useState(0);
  const [selAccId, setSelAccId] = useState(info.accId || state.accounts[0]?.id || "");
  const [date, setDate]       = useState(TODAY_S);
  const [note, setNote]       = useState("");
  const [err, setErr]         = useState("");

  const confirm = () => {
    if (!amount || amount <= 0) { setErr("Informe um valor."); return; }
    if (!selAccId) { setErr("Selecione uma conta."); return; }
    if (!date) { setErr("Informe a data."); return; }
    const safe = state.safes.find(s => s.id === info.safeId);
    if (!isDeposit && safe && amount > safe.balance) {
      setErr("Saldo insuficiente no cofre."); return;
    }
    dispatch({
      type: "SAFE_TX",
      payload: {
        id: info.safeId,
        safeName: info.safeName,
        amount: isDeposit ? amount : -amount,
        accId: +selAccId,
        date,
        note,
      },
    });
    onClose();
  };

  const safe = state.safes.find(s => s.id === info.safeId);

  return (
    <Modal title={isDeposit ? "Depositar no Cofre" : "Retirar do Cofre"} onClose={onClose} width={420}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Safe summary */}
        <div style={{ background: isDeposit ? T.greenGlow : T.redGlow, borderRadius: 10, padding: "11px 14px" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{info.safeName}</div>
          <div style={{ fontSize: 11, color: T.textMuted, marginTop: 3 }}>
            Saldo atual: <strong style={{ color: T.green }}>R$ {(safe?.balance || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
          </div>
        </div>

        <CurrencyInput label="Valor" value={amount} onChange={setAmount} required />

        <SelectInput
          label={isDeposit ? "Conta de origem (o dinheiro SAI desta conta)" : "Conta de destino (o dinheiro ENTRA nesta conta)"}
          value={selAccId}
          onChange={e => setSelAccId(e.target.value)}
          options={state.accounts.map(a => ({ value: a.id, label: `${a.name || a.bank} · ${a.bank}` }))}
          required
        />

        <DateInput label="Data da movimentação" value={date} onChange={setDate} required />
        <TextInput label="Observação (opcional)" value={note} onChange={e => setNote(e.target.value)} placeholder="Ex: Transferência interna, Emergência..." />

        <div style={{ background: T.accentGlow, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.textSub }}>
          💡 {isDeposit
            ? "O valor será descontado da conta bancária e adicionado ao cofre."
            : "O valor será retirado do cofre e creditado na conta bancária."}
        </div>

        {err && <div style={{ background: T.redGlow, border: `1px solid ${T.red}44`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.red }}>⚠️ {err}</div>}

        <div style={{ display: "flex", gap: 10 }}>
          <Btn onClick={onClose} variant="ghost" style={{ flex: 1, justifyContent: "center" }}>Cancelar</Btn>
          <Btn onClick={confirm} variant={isDeposit ? "success" : "danger"} icon={Check} style={{ flex: 1, justifyContent: "center" }}>
            {isDeposit ? "Confirmar depósito" : "Confirmar retirada"}
          </Btn>
        </div>
      </div>
    </Modal>
  );
};

// ─── GOALS ────────────────────────────────────────────────────────────────────
const Goals = ({ state, dispatch, onNeedAccount }) => {
  const COLORS = ["#f59e0b","#10b981","#3b82f6","#8b5cf6","#ef4444","#06b6d4"];
  const GOAL_ICONS = ["🎯","🏠","✈️","🚗","💻","💍","🎓","🏋️","💰","🌟","🛡️","👶"];
  const EMPTY  = { name: "", target: 0, current: 0, deadline: "", color: "#f59e0b", icon: "🎯", accId: state.accounts[0]?.id || "" };
  const [modal, setModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [goalTxInfo, setGoalTxInfo] = useState(null); // { goalId, goalName, type, current }
  const [confirmDelId, setConfirmDelId] = useState(null);
  const [blockedDelGoal, setBlockedDelGoal] = useState(null);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const noAccounts = state.accounts.length === 0;
  const openAdd = () => {
    if (noAccounts) { onNeedAccount && onNeedAccount(); return; }
    setEditGoal(null);
    setForm({ ...EMPTY, accId: state.accounts[0]?.id || "" });
    setModal(true);
  };
  const openEdit = (g) => { setEditGoal(g); setForm({ name: g.name, target: g.target, current: g.current, deadline: g.deadline, color: g.color, icon: g.icon || "🎯" }); setModal(true); };

  const [formErr, setFormErr] = useState("");
  const save = () => {
    if (!form.name.trim()) { setFormErr("Informe o nome da meta."); return; }
    if (!form.target || form.target <= 0) { setFormErr("Informe o valor alvo."); return; }
    if (!form.accId && state.accounts.length > 0) { setFormErr("Selecione uma conta bancária."); return; }
    setFormErr("");
    if (editGoal) {
      dispatch({ type: "UPDATE_GOAL", payload: { ...form, id: editGoal.id } });
    } else {
      dispatch({ type: "ADD_GOAL", payload: { ...form, id: Date.now() } });
    }
    setModal(false);
  };

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader title="Metas Financeiras" subtitle="Objetivos de longo prazo"
        action={!noAccounts ? <Btn icon={Plus} onClick={openAdd}>Nova Meta</Btn> : null} />

      {noAccounts && (
        <Card style={{ padding: 28, textAlign: "center", marginBottom: 20, border: `1px solid ${T.amber}44`, background: T.amber + "08" }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>⚠️</div>
          <div style={{ color: T.textSub, fontSize: 13, marginBottom: 16 }}>
            Você precisa ter uma <strong style={{ color: T.text }}>conta bancária</strong> cadastrada para criar e movimentar metas financeiras.
          </div>
          <button onClick={() => onNeedAccount && onNeedAccount()}
            style={{ padding: "9px 20px", borderRadius: 9, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>
            🏦 Adicionar conta bancária
          </button>
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {state.goals.map(g => {
          const progress  = pct(g.current, g.target);
          const remaining = g.target - g.current;
          const daysLeft  = Math.ceil((new Date(g.deadline) - new Date()) / 86400000);
          return (
            <Card key={g.id} style={{ padding: 22 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, background: g.color + "22", borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                    {g.icon || "🎯"}
                  </div>
                  <div>
                    <div style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 15, letterSpacing: -0.2 }}>{g.name}</div>
                    <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>
                      {g.deadline ? (daysLeft > 0 ? `${daysLeft} dias restantes` : "Prazo encerrado") + " · " + fmtDate(g.deadline) : "Sem prazo definido"}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: T.fontDisplay, fontSize: 30, fontWeight: 800, color: g.color, letterSpacing: -1, lineHeight: 1 }}>{progress}%</div>
                  <div style={{ fontSize: 10, color: T.textMuted }}>concluído</div>
                </div>
              </div>
              <ProgressBar value={progress} color={g.color} height={10} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 16 }}>
                {[["ATUAL",g.current,T.green],["FALTAM",remaining < 0 ? 0 : remaining,T.red],["META",g.target,T.text]].map(([lbl, val, col]) => (
                  <div key={lbl} style={{ background: T.surface, borderRadius: 9, padding: 12, textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: T.textMuted, fontWeight: 700, letterSpacing: 0.8, marginBottom: 7, textTransform: "uppercase" }}>{lbl}</div>
                    <ValueDisplay value={val} size="xs" color={col} />
                  </div>
                ))}
              </div>
              {/* Actions */}
              <div style={{ display: "flex", gap: 8, marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.border}`, flexWrap: "wrap" }}>
                <button onClick={() => setGoalTxInfo({ goalId: g.id, goalName: g.name, type: "deposit", current: g.current })}
                  style={{ padding: "5px 12px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.greenGlow, color: T.green, border: `1px solid ${T.green}33` }}>
                  + Adicionar dinheiro
                </button>
                <button onClick={() => setGoalTxInfo({ goalId: g.id, goalName: g.name, type: "withdraw", current: g.current })}
                  style={{ padding: "5px 12px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.redGlow, color: T.red, border: `1px solid ${T.red}33` }}>
                  − Retirar
                </button>
                <button onClick={() => openEdit(g)}
                  style={{ padding: "5px 10px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.accentGlow, color: T.accent, border: `1px solid ${T.accent}33` }}>
                  ✏️ Editar
                </button>
                <button onClick={() => g.current > 0 ? setBlockedDelGoal(g) : setConfirmDelId(g.id)}
                  style={{ padding: "5px 10px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.redGlow, color: T.red, border: `1px solid ${T.red}33` }}>
                  🗑 Remover
                </button>
              </div>
            </Card>
          );
        })}
        {state.goals.length === 0 && (
          <Card style={{ padding: 40, textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>🎯</div>
            <div style={{ color: T.textMuted, fontSize: 13 }}>Nenhuma meta cadastrada ainda</div>
            {!noAccounts && (
              <button onClick={openAdd} style={{ marginTop: 16, padding: "9px 20px", borderRadius: 9, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>
                + Nova Meta
              </button>
            )}
          </Card>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modal && (
        <Modal title={editGoal ? "Editar Meta" : "Nova Meta Financeira"} onClose={() => setModal(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <TextInput label="Nome da Meta" value={form.name} onChange={e => setF("name", e.target.value)} placeholder="Ex: Comprar apartamento" required />
            {!editGoal && state.accounts.length > 0 && (
              <SelectInput label="Conta bancária vinculada" value={form.accId || ""} onChange={e => setF("accId", +e.target.value)}
                options={state.accounts.map(a => ({ value: a.id, label: `${a.name || a.bank} · ${a.bank}` }))} required />
            )}
            <CurrencyInput label="Valor Alvo (Meta)" value={form.target} onChange={v => setF("target", v)} required />
            <CurrencyInput label="Valor já acumulado" value={form.current} onChange={v => setF("current", v)} />
            <DateInput label="Prazo (opcional)" value={form.deadline} onChange={v => setF("deadline", v)} />
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Ícone</label>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {GOAL_ICONS.map(ic => (
                  <button key={ic} onClick={() => setF("icon", ic)}
                    style={{ fontSize: 20, padding: 8, borderRadius: 9, cursor: "pointer", background: form.icon === ic ? T.accentGlow : T.surface, border: `1px solid ${form.icon === ic ? T.accent : T.border}` }}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 9 }}>Cor</label>
              <div style={{ display: "flex", gap: 8 }}>
                {COLORS.map(c => <button key={c} onClick={() => setF("color", c)} style={{ width: 26, height: 26, borderRadius: 99, background: c, border: form.color === c ? "3px solid #fff" : "3px solid transparent", cursor: "pointer" }} />)}
              </div>
            </div>
            {formErr && <div style={{ background: T.redGlow, border: `1px solid ${T.red}44`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.red }}>⚠️ {formErr}</div>}
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>
              {editGoal ? "Salvar alterações" : "Criar Meta"}
            </Btn>
          </div>
        </Modal>
      )}

      {/* Goal Tx Modal (add/withdraw money) */}
      {goalTxInfo && (
        <GoalTxModal info={goalTxInfo} state={state} dispatch={dispatch} onClose={() => setGoalTxInfo(null)} onNeedAccount={onNeedAccount} />
      )}

      {blockedDelGoal && (
        <Modal title="Meta com saldo" onClose={() => setBlockedDelGoal(null)} width={400}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ background: T.amber + "18", border: `1px solid ${T.amber}44`, borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ fontSize: 22, flexShrink: 0 }}>⚠️</span>
              <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
                Não é possível remover esta meta pois ainda existe{" "}
                <strong style={{ color: T.green }}>R$ {(blockedDelGoal.current || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>{" "}
                armazenado. Transfira o valor para uma conta bancária antes de remover.
              </p>
            </div>
            <Btn onClick={() => { const g = blockedDelGoal; setBlockedDelGoal(null); setGoalTxInfo({ goalId: g.id, goalName: g.name, type: "withdraw", current: g.current }); }}
              variant="success" icon={Check} style={{ width: "100%", justifyContent: "center" }}>
              Transferir dinheiro agora
            </Btn>
            <Btn onClick={() => setBlockedDelGoal(null)} variant="ghost" style={{ width: "100%", justifyContent: "center" }}>Cancelar</Btn>
          </div>
        </Modal>
      )}
      {confirmDelId !== null && (
        <ConfirmModal
          title="Remover meta"
          message="Tem certeza que deseja remover esta meta? Esta ação não pode ser desfeita."
          onConfirm={() => { dispatch({ type: "DEL_GOAL", payload: confirmDelId }); setConfirmDelId(null); }}
          onClose={() => setConfirmDelId(null)}
        />
      )}
    </div>
  );
};

// ─── GOAL TX MODAL (add/withdraw money to/from goal) ─────────────────────────
const GoalTxModal = ({ info, state, dispatch, onClose, onNeedAccount }) => {
  const TODAY_S = new Date().toISOString().split("T")[0];
  const isDeposit = info.type === "deposit";
  const [amount, setAmount]   = useState(0);
  const [selAccId, setSelAccId] = useState(state.accounts[0]?.id || "");
  const [date, setDate]       = useState(TODAY_S);
  const [note, setNote]       = useState("");
  const [err, setErr]         = useState("");

  const noAccounts = state.accounts.length === 0;

  const confirm = () => {
    if (noAccounts) { setErr("Adicione uma conta bancária primeiro."); return; }
    if (!amount || amount <= 0) { setErr("Informe um valor."); return; }
    if (!selAccId) { setErr("Selecione uma conta."); return; }
    if (!date) { setErr("Informe a data."); return; }
    if (!isDeposit && amount > info.current) { setErr("Valor maior que o acumulado na meta."); return; }
    dispatch({ type: "GOAL_TX", payload: {
      goalId: info.goalId, goalName: info.goalName,
      amount: isDeposit ? amount : -amount,
      accId: +selAccId, date, note,
    }});
    onClose();
  };

  return (
    <Modal title={isDeposit ? "Adicionar à Meta" : "Retirar da Meta"} onClose={onClose} width={420}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ background: isDeposit ? T.greenGlow : T.redGlow, borderRadius: 10, padding: "11px 14px" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{info.goalName}</div>
          <div style={{ fontSize: 11, color: T.textMuted, marginTop: 3 }}>
            Acumulado: <strong style={{ color: T.green }}>R$ {(info.current || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
          </div>
        </div>

        {noAccounts ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: T.amber + "18", border: `1px solid ${T.amber}44`, borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>⚠️</span>
              <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
                Você precisa ter uma <strong style={{ color: T.text }}>conta bancária</strong> cadastrada para movimentar dinheiro nas metas.
              </p>
            </div>
            <Btn onClick={() => { onClose(); onNeedAccount && onNeedAccount(); }} variant="success" icon={Check}
              style={{ width: "100%", justifyContent: "center" }}>
              🏦 Adicionar conta bancária
            </Btn>
            <Btn onClick={onClose} variant="ghost" style={{ width: "100%", justifyContent: "center" }}>Cancelar</Btn>
          </div>
        ) : (
          <>
            <CurrencyInput label="Valor" value={amount} onChange={setAmount} required />
            <SelectInput
              label={isDeposit ? "Conta de origem (dinheiro SAI desta conta)" : "Conta de destino (dinheiro ENTRA nesta conta)"}
              value={selAccId}
              onChange={e => setSelAccId(e.target.value)}
              options={state.accounts.map(a => ({ value: a.id, label: `${a.name || a.bank} · ${a.bank}` }))}
              required
            />
            <DateInput label="Data" value={date} onChange={setDate} required />
            <TextInput label="Observação (opcional)" value={note} onChange={e => setNote(e.target.value)} placeholder="Ex: Guardando para a meta..." />
            {err && <div style={{ background: T.redGlow, border: `1px solid ${T.red}44`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.red }}>⚠️ {err}</div>}
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={onClose} variant="ghost" style={{ flex: 1, justifyContent: "center" }}>Cancelar</Btn>
              <Btn onClick={confirm} variant={isDeposit ? "success" : "danger"} icon={Check} style={{ flex: 1, justifyContent: "center" }}>
                {isDeposit ? "Confirmar depósito" : "Confirmar retirada"}
              </Btn>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

// ─── HELPERS for reports ─────────────────────────────────────────────────────
const fmtR = (v) => `R$ ${Math.abs(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const LabelRow = ({ label, value, color, bold }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${T.border}` }}>
    <span style={{ fontSize: 12, color: T.textSub, fontWeight: bold ? 600 : 400 }}>{label}</span>
    <ValueDisplay value={value} size="xs" color={color || T.text} />
  </div>
);

// ─── REPORTS ──────────────────────────────────────────────────────────────────
const Reports = ({ state, filterDate }) => {
  const [section, setSection]     = useState("overview");
  const [filterAcc, setFilterAcc] = useState("");     // "" = all accounts
  const [filterCard, setFilterCard] = useState("");   // "" = all cards
  const [filterCat, setFilterCat] = useState("");     // "" = all categories
  const [filterType, setFilterType] = useState("");   // "" | "income" | "expense"

  const evolution  = getMonthlyEvolution(state.transactions, filterDate);
  // Base transactions for the month
  let monthTxs = filterByMonth(state.transactions, filterDate);
  // Apply additional filters
  if (filterAcc)  monthTxs = monthTxs.filter(t => String(t.accId) === filterAcc);
  if (filterCard) monthTxs = monthTxs.filter(t => String(t.cardId) === filterCard);
  if (filterCat)  monthTxs = monthTxs.filter(t => String(t.catId) === filterCat);
  if (filterType === "income")  monthTxs = monthTxs.filter(t => t.value > 0);
  if (filterType === "expense") monthTxs = monthTxs.filter(t => t.value < 0);
  const monthIncome  = monthTxs.filter(t => t.value > 0).reduce((s, t) => s + t.value, 0);
  const monthExpense = monthTxs.filter(t => t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0);
  const result       = monthIncome - monthExpense;
  const totalBalance = state.accounts.reduce((s, a) => s + a.balance, 0);

  const catExpenses = EXPENSE_CATS.map(c => ({
    name: c.name, icon: c.icon, value: monthTxs.filter(t => t.catId === c.id && t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0), color: c.color,
  })).filter(c => c.value > 0).sort((a, b) => b.value - a.value);
  const catIncomes = INCOME_CATS.map(c => ({
    name: c.name, icon: c.icon, value: monthTxs.filter(t => t.catId === c.id && t.value > 0).reduce((s, t) => s + t.value, 0), color: c.color,
  })).filter(c => c.value > 0).sort((a, b) => b.value - a.value);
  const totalExp = catExpenses.reduce((s, c) => s + c.value, 0);
  const totalInc = catIncomes.reduce((s, c) => s + c.value, 0);

  // Bills summary — compute actual status using settledBills map (same logic as Bills component)
  const mPfx = monthPrefix(filterDate.year, filterDate.month);
  const allBills = state.bills || [];
  const rSettlementKey = (b) => `${b.id}::${mPfx}`;
  const rIsSettled = (b) => {
    if (b.isCardBill)  return !!(state.settledCardBills  || {})[b.id];
    if (b.isLoanBill)  return !!(state.settledLoanBills  || {})[b.id];
    if (b.recurrence === "once") return b.status === "paid" || b.status === "received";
    return !!(state.settledBills || {})[rSettlementKey(b)];
  };
  const rGetStatus = (b) => {
    if (rIsSettled(b)) return b.type === "payable" ? "paid" : "received";
    if ((b.dueDate || "") < new Date().toISOString().split("T")[0]) return "overdue";
    return "pending";
  };
  const payable    = allBills.filter(b => b.type === "payable"    && (b.competencia || b.dueDate || "").startsWith(mPfx));
  const receivable = allBills.filter(b => b.type === "receivable" && (b.competencia || b.dueDate || "").startsWith(mPfx));
  const paidBills  = payable.filter(b => rGetStatus(b) === "paid");
  const recvBills  = receivable.filter(b => rGetStatus(b) === "received");

  // Active filters count
  const activeFilters = [filterAcc, filterCard, filterCat, filterType].filter(Boolean).length;
  const clearFilters = () => { setFilterAcc(""); setFilterCard(""); setFilterCat(""); setFilterType(""); };

  const SECTIONS = [
    { id: "overview",  label: "Visão Geral" },
    { id: "categories", label: "Categorias" },
    { id: "accounts",  label: "Contas" },
    { id: "cards",     label: "Cartões" },
    { id: "bills",     label: "A Pagar/Receber" },
    { id: "loans",     label: "Empréstimos" },
    { id: "savings",   label: "Cofre & Metas" },
  ];

  const TT = { contentStyle: { background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 12 }, formatter: v => fmtR(+v) };

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em" }}>Relatórios</h1>
          <p style={{ color: T.textMuted, fontSize: 13, marginTop: 4 }}>{MONTH_NAMES[filterDate.month - 1]} {filterDate.year}</p>
        </div>

      </div>

      {/* Filter bar */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: T.text, cursor: "pointer" }}>
          <option value="">Todos os tipos</option>
          <option value="income">Só receitas</option>
          <option value="expense">Só despesas</option>
        </select>
        {state.accounts.length > 0 && (
          <select value={filterAcc} onChange={e => setFilterAcc(e.target.value)}
            style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: T.text, cursor: "pointer" }}>
            <option value="">Todas as contas</option>
            {state.accounts.map(a => <option key={a.id} value={a.id}>{a.name || a.bank}</option>)}
          </select>
        )}
        {state.cards.length > 0 && (
          <select value={filterCard} onChange={e => setFilterCard(e.target.value)}
            style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: T.text, cursor: "pointer" }}>
            <option value="">Todos os cartões</option>
            {state.cards.map(c => <option key={c.id} value={c.id}>{c.name || c.bank}</option>)}
          </select>
        )}
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: T.text, cursor: "pointer" }}>
          <option value="">Todas as categorias</option>
          {ALL_CATS.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        {activeFilters > 0 && (
          <button onClick={clearFilters} style={{ padding: "6px 12px", borderRadius: 8, background: T.amber + "22", color: T.amber, border: `1px solid ${T.amber}44`, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
            ✕ Limpar filtros ({activeFilters})
          </button>
        )}
        <span style={{ fontSize: 11, color: T.textMuted, marginLeft: "auto" }}>{monthTxs.length} transações</span>
      </div>

      {/* Section tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {SECTIONS.map(s => (
          <button key={s.id} onClick={() => setSection(s.id)} style={{
            padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
            background: section === s.id ? T.accent : T.card,
            color: section === s.id ? "#fff" : T.textSub,
            border: `1px solid ${section === s.id ? T.accent : T.border}`,
            transition: "all 0.15s",
          }}>{s.label}</button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {section === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
            {[
              { label: "Saldo Total",    val: totalBalance, color: T.accent },
              { label: "Receitas",       val: monthIncome,  color: T.green },
              { label: "Despesas",       val: monthExpense,  color: T.red },
              { label: "Resultado",      val: result,        color: result >= 0 ? T.green : T.red },
            ].map(({ label, val, color }) => (
              <Card key={label} style={{ padding: 16 }}>
                <div style={{ fontSize: 10, color: T.textMuted, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
                <ValueDisplay value={val} size="sm" color={color} />
              </Card>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
            <Card>
              <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 14 }}>Receitas vs Despesas (6 meses)</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={evolution} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                  <XAxis dataKey="month" tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip {...TT} />
                  <Bar dataKey="income" fill={T.green} radius={[4,4,0,0]} name="Receitas" />
                  <Bar dataKey="expense" fill={T.red} radius={[4,4,0,0]} name="Despesas" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 14 }}>Fluxo de Caixa</div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={evolution.map(m => ({ ...m, result: m.income - m.expense }))}>
                  <defs>
                    <linearGradient id="gR2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={T.accent} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={T.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                  <XAxis dataKey="month" tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: T.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip {...TT} />
                  <Area type="monotone" dataKey="result" stroke={T.accent} fill="url(#gR2)" strokeWidth={2} name="Resultado" />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </div>
      )}

      {/* ── CATEGORIES ── */}
      {section === "categories" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
          {[{ title: "Despesas por Categoria", cats: catExpenses, total: totalExp, color: T.red },
            { title: "Receitas por Categoria", cats: catIncomes,  total: totalInc, color: T.green }].map(({ title, cats, total, color }) => (
            <Card key={title}>
              <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>{title}</div>
              {cats.length === 0 ? (
                <div style={{ color: T.textMuted, fontSize: 13, padding: "20px 0" }}>Sem dados</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={120}>
                    <PieChart>
                      <Pie data={cats} cx="50%" cy="50%" outerRadius={50} dataKey="value" paddingAngle={2}>
                        {cats.map((c, i) => <Cell key={i} fill={c.color} />)}
                      </Pie>
                      <Tooltip {...TT} />
                    </PieChart>
                  </ResponsiveContainer>
                  {cats.map((c, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, padding: "5px 0", borderBottom: `1px solid ${T.border}` }}>
                      <span style={{ fontSize: 14 }}>{c.icon}</span>
                      <span style={{ flex: 1, color: T.textSub }}>{c.name}</span>
                      <ValueDisplay value={c.value} size="xs" color={color} />
                      <span style={{ fontSize: 10, color: T.textMuted, minWidth: 30, textAlign: "right" }}>{pct(c.value, total)}%</span>
                    </div>
                  ))}
                </>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* ── ACCOUNTS ── */}
      {section === "accounts" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {state.accounts.map(a => {
            const txs  = monthTxs.filter(t => t.accId === a.id);
            const inc  = txs.filter(t => t.value > 0).reduce((s, t) => s + t.value, 0);
            const exp  = txs.filter(t => t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0);
            return (
              <Card key={a.id} style={{ padding: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <div style={{ width: 34, height: 34, background: a.color + "22", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Building2 size={14} color={a.color} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{a.name || a.bank}</div>
                    <div style={{ fontSize: 11, color: T.textMuted }}>{a.bank} · {a.type}</div>
                  </div>
                  <div style={{ marginLeft: "auto" }}><ValueDisplay value={a.balance} size="sm" color={T.green} /></div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {[["Entradas", inc, T.green],["Saídas", exp, T.red],["Transações", txs.length, T.accent]].map(([l, v, c]) => (
                    <div key={l} style={{ background: T.surface, borderRadius: 8, padding: 10, textAlign: "center" }}>
                      <div style={{ fontSize: 9, color: T.textMuted, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 5 }}>{l}</div>
                      {l === "Transações" ? (
                        <div style={{ fontSize: 16, fontWeight: 700, color: c }}>{v}</div>
                      ) : (
                        <ValueDisplay value={v} size="xs" color={c} />
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
          {state.accounts.length === 0 && <div style={{ color: T.textMuted, fontSize: 13, textAlign: "center", padding: 40 }}>Nenhuma conta cadastrada</div>}
        </div>
      )}

      {/* ── CARDS ── */}
      {section === "cards" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {state.cards.map(c => {
            const available = c.limit - c.used;
            const usedPct   = pct(c.used, c.limit);
            const cardTxs   = monthTxs.filter(t => t.cardId === c.id && t.value < 0);
            const cardSpend = cardTxs.reduce((s, t) => s + Math.abs(t.value), 0);
            return (
              <Card key={c.id} style={{ padding: 18, background: `linear-gradient(135deg, ${c.color}10, ${T.card})`, border: `1px solid ${c.color}30` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name || c.bank}</div>
                    <div style={{ fontSize: 11, color: T.textMuted }}>{c.bank}</div>
                  </div>
                  <Badge color={usedPct > 80 ? T.red : usedPct > 60 ? T.amber : c.color}>{usedPct}% usado</Badge>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 10 }}>
                  {[["Limite",c.limit,T.text],["Fatura",c.used,T.red],["Disponível",available,T.green],["Gasto no mês",cardSpend,T.amber]].map(([l,v,col]) => (
                    <div key={l} style={{ background: T.surface, borderRadius: 8, padding: 10 }}>
                      <div style={{ fontSize: 9, color: T.textMuted, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 5 }}>{l}</div>
                      <ValueDisplay value={v} size="xs" color={col} />
                    </div>
                  ))}
                </div>
                <ProgressBar value={usedPct} color={usedPct > 80 ? T.red : usedPct > 60 ? T.amber : c.color} height={6} />
              </Card>
            );
          })}
          {state.cards.length === 0 && <div style={{ color: T.textMuted, fontSize: 13, textAlign: "center", padding: 40 }}>Nenhum cartão cadastrado</div>}
        </div>
      )}

      {/* ── BILLS ── */}
      {section === "bills" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          {[
            { title: "A Pagar", list: payable, paid: paidBills, paidKey: "paid", color: T.red },
            { title: "A Receber", list: receivable, paid: recvBills, paidKey: "received", color: T.green },
          ].map(({ title, list, paid, paidKey, color }) => (
            <Card key={title}>
              <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>{title}</div>
              <LabelRow label="Total no mês" value={list.reduce((s,b)=>s+b.value,0)} color={color} />
              <LabelRow label={paidKey === "paid" ? "Pago" : "Recebido"} value={paid.reduce((s,b)=>s+b.value,0)} color={T.green} />
              <LabelRow label="Pendente" value={list.filter(b=>rGetStatus(b)==="pending").reduce((s,b)=>s+b.value,0)} color={T.amber} />
              <LabelRow label="Em atraso" value={list.filter(b=>rGetStatus(b)==="overdue").reduce((s,b)=>s+b.value,0)} color={T.red} />
            </Card>
          ))}
        </div>
      )}

      {/* ── LOANS ── */}
      {section === "loans" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          {[["taken","Tomados",T.red],["given","Concedidos",T.green]].map(([type,title,color]) => {
            const loans = (state.loans||[]).filter(l=>l.type===type);
            const totalV = loans.reduce((s,l)=>s+l.total,0);
            const totalP = loans.reduce((s,l)=>s+l.paid,0);
            return (
              <Card key={type}>
                <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Empréstimos {title}</div>
                <LabelRow label="Total" value={totalV} color={color} />
                <LabelRow label="Pago" value={totalP} color={T.green} />
                <LabelRow label="Restante" value={totalV-totalP} color={T.amber} />
                <div style={{ fontSize: 11, color: T.textMuted, marginTop: 8 }}>{loans.length} empréstimo(s) · {loans.reduce((s,l)=>s+l.installmentsDone,0)} parcelas pagas</div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── SAVINGS ── */}
      {section === "savings" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Card>
            <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Cofres</div>
            {(state.safes||[]).length === 0 ? (
              <div style={{ color: T.textMuted, fontSize: 13 }}>Nenhum cofre cadastrado</div>
            ) : (state.safes||[]).map(s => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${T.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 18 }}>{s.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</span>
                </div>
                <ValueDisplay value={s.balance} size="xs" color={T.green} />
              </div>
            ))}
          </Card>
          <Card>
            <div style={{ fontSize: 11, color: T.textMuted, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Metas</div>
            {(state.goals||[]).length === 0 ? (
              <div style={{ color: T.textMuted, fontSize: 13 }}>Nenhuma meta cadastrada</div>
            ) : (state.goals||[]).map(g => {
              const progress = pct(g.current, g.target);
              return (
                <div key={g.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{g.name}</span>
                    <span style={{ fontSize: 12, color: g.color, fontWeight: 700 }}>{progress}%</span>
                  </div>
                  <ProgressBar value={progress} color={g.color} height={6} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: T.textMuted, marginTop: 3 }}>
                    <span>Acumulado: {fmtR(g.current)}</span>
                    <span>Meta: {fmtR(g.target)}</span>
                  </div>
                </div>
              );
            })}
          </Card>
        </div>
      )}


    </div>
  );
};

// ─── PLANNING ─────────────────────────────────────────────────────────────────
const Planning = ({ state, dispatch, filterDate }) => {
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ catId: 201, limit: 0 });
  const monthTxs = filterByMonth(state.transactions, filterDate);

  const budgetWithSpent = state.budget.map(b => {
    const cat   = EXPENSE_CATS.find(c => c.id === b.catId);
    const spent = monthTxs.filter(t => t.catId === b.catId && t.value < 0).reduce((s, t) => s + Math.abs(t.value), 0);
    return { ...b, cat, spent, pctVal: pct(spent, b.limit) };
  });

  const totalLimit = state.budget.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgetWithSpent.reduce((s, b) => s + b.spent, 0);

  const save = () => {
    dispatch({ type: "SET_BUDGET", payload: { catId: +form.catId, limit: form.limit } });
    setModal(false);
    setForm({ catId: 201, limit: 0 });
  };

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader title="Planejamento" subtitle={`Orçamento mensal · ${MONTH_NAMES[filterDate.month - 1]} ${filterDate.year}`}
        action={<Btn icon={Plus} onClick={() => setModal(true)}>Definir Orçamento</Btn>} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14, marginBottom: 22 }}>
        <StatCard label="Total Orçado"    rawValue={totalLimit}             icon={CalendarRange} color={T.accent} />
        <StatCard label="Total Gasto"     rawValue={totalSpent}             icon={TrendingDown}  color={totalSpent > totalLimit ? T.red : T.amber} />
        <StatCard label="Saldo Orçamento" rawValue={totalLimit - totalSpent} icon={TrendingUp}    color={totalLimit - totalSpent >= 0 ? T.green : T.red} signed />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {budgetWithSpent.map(b => (
          <Card key={b.catId} style={{ padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 22 }}>{b.cat?.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{b.cat?.name}</div>
                  <div style={{ fontSize: 11, color: T.textMuted, marginTop: 1 }}>
                    Gasto: R$ {b.spent.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} de R$ {b.limit.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {b.pctVal > 100 && <Badge color={T.red}>⚠️ Estourado</Badge>}
                {b.pctVal > 80 && b.pctVal <= 100 && <Badge color={T.amber}>⚡ Atenção</Badge>}
                <div style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 24, letterSpacing: -0.5, color: b.pctVal > 100 ? T.red : b.pctVal > 80 ? T.amber : T.green, lineHeight: 1 }}>
                  {b.pctVal}%
                </div>
              </div>
            </div>
            <ProgressBar value={Math.min(b.pctVal, 100)} color={b.pctVal > 100 ? T.red : b.pctVal > 80 ? T.amber : b.cat?.color || T.accent} height={8} />
          </Card>
        ))}
      </div>

      {modal && (
        <Modal title="Definir Orçamento" onClose={() => setModal(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <SelectInput label="Categoria" value={form.catId} onChange={e => setForm(f => ({ ...f, catId: +e.target.value }))}
              options={EXPENSE_CATS.map(c => ({ value: c.id, label: `${c.icon} ${c.name}` }))} />
            <CurrencyInput label="Limite Mensal" value={form.limit} onChange={v => setForm(f => ({ ...f, limit: v }))} />
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>Salvar Orçamento</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
};



// ─── SETTLE MODAL ─────────────────────────────────────────────────────────────
// "A pagar": sempre com conta bancária (regra de negócio: cartão não paga conta)
// "A receber": sempre com conta bancária de destino
// Card bills (isCardBill=true) têm IDs sintéticos — tratados com SETTLE_CARD_BILL
const SettleModal = ({ bill, subTab, mPrefix, state, dispatch, onClose }) => {
  const TODAY_S = new Date().toISOString().split("T")[0];
  const isPayable  = subTab === "payable";
  const [selAccId, setSelAccId] = useState(state.accounts[0]?.id || "");
  const [date, setDate] = useState(TODAY_S);
  const [err, setErr]   = useState("");

  const noAccounts = state.accounts.length === 0;

  const confirm = () => {
    if (!date) { setErr("Informe a data do pagamento."); return; }
    if (!selAccId) { setErr("Selecione uma conta bancária."); return; }
    const accId = +selAccId;

    if (bill.isCardBill) {
      dispatch({ type: "SETTLE_CARD_BILL", payload: { cardId: bill.cardId, value: bill.value, accId, date, billKey: bill.id } });
    } else if (bill.isLoanBill) {
      dispatch({ type: "SETTLE_LOAN_BILL", payload: {
        loanId: bill.loanBillId, billKey: bill.id,
        installmentValue: bill.value, accId, date,
        type: bill.loanType, desc: bill.desc,
      }});
    } else {
      dispatch({ type: "SETTLE_BILL", payload: { id: bill.id, accId, cardId: null, date, monthKey: mPrefix } });
    }
    onClose();
  };

  return (
    <Modal title={isPayable ? "Confirmar pagamento" : "Confirmar recebimento"} onClose={onClose} width={420}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Summary */}
        <div style={{ background: isPayable ? T.redGlow : T.greenGlow, borderRadius: 10, padding: "12px 14px" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: T.text }}>{bill.desc}</div>
          <div style={{ marginTop: 4 }}><ValueDisplay value={bill.value} size="sm" color={isPayable ? T.red : T.green} /></div>
          {bill.isCardBill && (
            <div style={{ fontSize: 11, color: T.textMuted, marginTop: 4 }}>
              Pagar fatura do cartão via conta bancária
            </div>
          )}
        </div>

        {noAccounts ? (
          <div style={{ background: T.amber + "18", border: `1px solid ${T.amber}44`, borderRadius: 10, padding: "12px 14px", fontSize: 13, color: T.textSub }}>
            ⚠️ Você precisa ter uma conta bancária cadastrada para registrar pagamentos.
          </div>
        ) : (
          <SelectInput
            label={isPayable ? "Conta bancária usada no pagamento" : "Conta bancária de destino"}
            value={selAccId}
            onChange={e => setSelAccId(e.target.value)}
            options={state.accounts.map(a => ({ value: a.id, label: `${a.name || a.bank} · ${a.bank}` }))}
            required
          />
        )}

        <DateInput
          label={isPayable ? "Data do pagamento" : "Data do recebimento"}
          value={date}
          onChange={setDate}
          required
        />

        <div style={{ background: T.accentGlow, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.textSub }}>
          💡 {bill.isCardBill
            ? "O valor sairá da conta bancária escolhida e a fatura do cartão será quitada."
            : bill.isLoanBill
              ? (bill.loanType === "taken"
                ? "O pagamento da parcela será registrado e o progresso do empréstimo atualizado."
                : "O recebimento da parcela será registrado e o progresso do empréstimo atualizado.")
              : isPayable
                ? "Uma transação de despesa será registrada e o saldo da conta será reduzido."
                : "Uma transação de receita será registrada e o saldo da conta será aumentado."}
        </div>

        {err && (
          <div style={{ background: T.redGlow, border: `1px solid ${T.red}44`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: T.red }}>
            ⚠️ {err}
          </div>
        )}

        <div style={{ display: "flex", gap: 10 }}>
          <Btn onClick={onClose} variant="ghost" style={{ flex: 1, justifyContent: "center" }}>Cancelar</Btn>
          <Btn onClick={confirm} variant="success" icon={Check} disabled={noAccounts} style={{ flex: 1, justifyContent: "center" }}>
            {isPayable ? "Confirmar pagamento" : "Confirmar recebimento"}
          </Btn>
        </div>
      </div>
    </Modal>
  );
};

// ─── BILLS (Contas a Pagar / Receber) ─────────────────────────────────────────
const RECURRENCE_OPTS = [
  { value: "once",    label: "Única" },
  { value: "monthly", label: "Mensal" },
  { value: "weekly",  label: "Semanal" },
  { value: "yearly",  label: "Anual" },
];
const STATUS_PAYABLE   = { pending: { label: "Pendente", color: "#f59e0b" }, paid:     { label: "Pago",     color: "#10b981" }, overdue: { label: "Atrasado", color: "#ef4444" } };
const STATUS_RECEIVABLE= { pending: { label: "Pendente", color: "#f59e0b" }, received: { label: "Recebido", color: "#10b981" }, overdue: { label: "Atrasado", color: "#ef4444" } };
const TODAY = new Date().toISOString().split("T")[0];

const Bills = ({ state, dispatch, filterDate }) => {
  const [subTab, setSubTab] = useState("payable");
  const [modal, setModal] = useState(false);
  const [editBill, setEditBill] = useState(null);
  const [settleBill, setSettleBill] = useState(null);
  const [confirmDelId, setConfirmDelId] = useState(null);

  const emptyForm = { desc: "", value: 0, catId: subTab === "payable" ? 201 : 101, dueDate: TODAY, recurrence: "monthly", accId: state.accounts[0]?.id || "", note: "", type: subTab };
  const [form, setForm] = useState(emptyForm);
  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const openAdd = () => { setEditBill(null); setForm({ ...emptyForm, type: subTab, catId: subTab === "payable" ? 201 : 101 }); setModal(true); };
  const openEdit = (b) => { setEditBill(b); setForm({ ...b }); setModal(true); };

  const save = () => {
    if (!form.desc.trim() || !form.value || !form.dueDate) return;
    if (editBill) {
      dispatch({ type: "UPDATE_BILL", payload: { ...form, id: editBill.id } });
    } else {
      dispatch({ type: "ADD_BILL", payload: { ...form, id: Date.now(), status: "pending", type: subTab } });
    }
    setModal(false);
  };

  const doDelete = (id) => { dispatch({ type: "DEL_BILL", payload: id }); setConfirmDelId(null); };

  // doSettle is now handled inside <SettleModal>

  // months between two "YYYY-MM" strings
  const billMonthsBetween = (a, b) => {
    if (!a || !b) return 0;
    const [ay, am] = a.split("-").map(Number);
    const [by, bm] = b.split("-").map(Number);
    return (by - ay) * 12 + (bm - am);
  };

  const mPrefix = `${filterDate.year}-${String(filterDate.month).padStart(2,"0")}`;

  // Per-month settlement key
  const settlementKey = (b) => `${b.id}::${mPrefix}`;
  const isSettledThisMonth = (b) => {
    if (b.isCardBill) return !!(state.settledCardBills || {})[b.id];
    if (b.isLoanBill) return !!(state.settledLoanBills || {})[b.id];
    if (b.recurrence === "once") return b.status === "paid" || b.status === "received";
    return !!(state.settledBills || {})[settlementKey(b)];
  };

  // Filter bills by type and month
  const bills = (state.bills || []).filter(b => {
    if (b.type !== subTab) return false;
    const startM = (b.competencia || b.dueDate || "").slice(0, 7);
    if (!startM) return false;

    if (b.recurrence === "once") {
      // Once-bills: show in their month, or past months if still pending
      return startM === mPrefix || (!isSettledThisMonth(b) && startM < mPrefix);
    }

    // Recurring bills: appear every month from startM onward
    const occIdx = billMonthsBetween(startM, mPrefix); // 0 = first month
    if (occIdx < 0) return false; // hasn't started yet
    // Stop after totalInstall occurrences (for limited recurrence)
    if (b.hasLimit && b.totalInstall) {
      // Respect already-paid installments: only show (totalInstall - currentInstall) more months
      const remaining = b.totalInstall - (b.currentInstall || 0);
      if (occIdx >= remaining) return false;
    }
    return true;
  });

  // Compute real status
  const getStatus = (b) => {
    if (isSettledThisMonth(b)) return b.type === "payable" ? "paid" : "received";
    const startM = (b.competencia || b.dueDate || "").slice(0, 7);
    const effDue = `${mPrefix}-${(b.dueDate || "").slice(8) || "28"}`;
    if (effDue < TODAY) return "overdue";
    return "pending";
  };

  const statusMap = subTab === "payable" ? STATUS_PAYABLE : STATUS_RECEIVABLE;
  const paidKey   = subTab === "payable" ? "paid" : "received";

  const totalPending  = bills.filter(b => getStatus(b) === "pending").reduce((s, b) => s + b.value, 0);
  const totalOverdue  = bills.filter(b => getStatus(b) === "overdue").reduce((s, b) => s + b.value, 0);
  const totalSettled  = bills.filter(b => getStatus(b) === paidKey).reduce((s, b) => s + b.value, 0);

  const activeCats = subTab === "payable" ? EXPENSE_CATS : INCOME_CATS;

  return (
    <div className="page-enter" style={{ padding: 26 }}>
      <SectionHeader
        title="Contas a Pagar / Receber"
        subtitle={`${MONTH_NAMES[filterDate.month - 1]} ${filterDate.year}`}
        action={<Btn icon={Plus} onClick={openAdd}>Adicionar</Btn>}
      />

      {/* Sub-tabs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, background: T.surface, borderRadius: 12, padding: 4, marginBottom: 20, maxWidth: 360 }}>
        {[["payable","📤 A pagar", T.red], ["receivable","📥 A receber", T.green]].map(([id, label, color]) => (
          <button key={id} onClick={() => setSubTab(id)} style={{
            padding: "9px", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer",
            background: subTab === id ? color + "20" : "transparent",
            color: subTab === id ? color : T.textMuted,
            border: `1px solid ${subTab === id ? color + "55" : "transparent"}`,
            transition: "all 0.15s",
          }}>{label}</button>
        ))}
      </div>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, marginBottom: 22 }}>
        {[
          { label: "Pendente", value: totalPending, color: T.amber, icon: "⏳" },
          { label: "Atrasado", value: totalOverdue,  color: T.red,   icon: "⚠️" },
          { label: subTab === "payable" ? "Pago" : "Recebido", value: totalSettled, color: T.green, icon: "✅" },
        ].map(({ label, value, color, icon }) => (
          <Card key={label} style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 22 }}>{icon}</span>
            <div>
              <div style={{ fontSize: 10, color: T.textMuted, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 4 }}>{label}</div>
              <ValueDisplay value={value} size="sm" color={color} />
            </div>
          </Card>
        ))}
      </div>

      {/* Bills list */}
      {bills.length === 0 ? (
        <Card style={{ padding: 40, textAlign: "center" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>📋</div>
          <div style={{ color: T.textMuted, fontSize: 13 }}>
            Nenhuma conta {subTab === "payable" ? "a pagar" : "a receber"} neste mês
          </div>
          <button onClick={openAdd} style={{ marginTop: 16, padding: "9px 20px", borderRadius: 9, background: T.accent, color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: T.font }}>
            + Adicionar
          </button>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {bills.map(b => {
            const st = getStatus(b);
            const stInfo = statusMap[st] || statusMap.pending;
            const cat = getCat(b.catId);
            const isSettled = st === "paid" || st === "received";
            // Occurrence number for recurring non-loan bills (1-based)
            const occNum = (b.recurrence !== "once" && !b.isLoanBill)
              ? billMonthsBetween((b.competencia || b.dueDate || "").slice(0,7), mPrefix) + 1
              : null;
            return (
              <Card key={b.id} style={{ padding: 16, opacity: isSettled ? 0.7 : 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 36, height: 36, background: cat.color + "22", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
                    {cat.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{b.desc}</span>
                      <span style={{ background: stInfo.color + "22", color: stInfo.color, borderRadius: 5, padding: "2px 7px", fontSize: 10, fontWeight: 700 }}>{stInfo.label}</span>
                      {b.recurrence !== "once" && (
                        <span style={{ background: T.accentGlow, color: T.accent, borderRadius: 5, padding: "2px 7px", fontSize: 10, fontWeight: 600 }}>
                          {b.hasLimit && b.totalInstall
                            ? `${b.isLoanBill ? b.currentInstall : (b.currentInstall || 0) + occNum}/${b.totalInstall} parcelas`
                            : RECURRENCE_OPTS.find(r => r.value === b.recurrence)?.label}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: T.textMuted, marginTop: 3 }}>
                      Vencimento: {fmtDate(b.dueDate)} {b.note && `· ${b.note}`}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <ValueDisplay value={b.value} size="sm" color={subTab === "payable" ? T.red : T.green} />
                  </div>
                </div>
                {/* Actions */}
                <div style={{ display: "flex", gap: 8, marginTop: 12, paddingTop: 10, borderTop: `1px solid ${T.border}` }}>
                  {!isSettled ? (
                    <button onClick={() => setSettleBill(b)} style={{
                      padding: "5px 12px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer",
                      background: T.greenGlow, color: T.green, border: `1px solid ${T.green}33`,
                    }}>
                      ✓ Marcar como {subTab === "payable" ? "pago" : "recebido"}
                    </button>
                  ) : (
                    <button onClick={() => {
                      if (b.isCardBill) {
                        dispatch({ type: "UNSETTLE_CARD_BILL", payload: { billKey: b.id } });
                      } else if (b.isLoanBill) {
                        dispatch({ type: "UNSETTLE_LOAN_BILL", payload: { billKey: b.id } });
                      } else {
                        dispatch({ type: "UNSETTLE_BILL", payload: { id: b.id, monthKey: mPrefix } });
                      }
                    }} style={{
                      padding: "5px 12px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer",
                      background: T.amber + "22", color: T.amber, border: `1px solid ${T.amber}44`,
                    }}>
                      ↩ Desfazer
                    </button>
                  )}
                  {!b.isLoanBill && !b.isCardBill && (
                    <button onClick={() => openEdit(b)} style={{ padding: "5px 10px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.accentGlow, color: T.accent, border: `1px solid ${T.accent}33` }}>
                      ✏️ Editar
                    </button>
                  )}
                  {!b.isLoanBill && !b.isCardBill && (
                    <button onClick={() => setConfirmDelId(b.id)} style={{ padding: "5px 10px", borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: "pointer", background: T.redGlow, color: T.red, border: `1px solid ${T.red}33` }}>
                      🗑 Excluir
                    </button>
                  )}
                  {(b.isLoanBill || b.isCardBill) && (
                    <span style={{ fontSize: 11, color: T.textMuted, fontStyle: "italic" }}>
                      {b.isLoanBill ? "Gerenciar em Empréstimos" : "Gerenciar em Cartões"}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <Modal title={editBill ? "Editar lançamento" : `Nova conta ${subTab === "payable" ? "a pagar" : "a receber"}`} onClose={() => setModal(false)} width={500}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <TextInput label="Descrição" value={form.desc} onChange={e => setF("desc", e.target.value)} placeholder={subTab === "payable" ? "Ex: Aluguel, Energia..." : "Ex: Salário, Freelance..."} required />
            <CurrencyInput label="Valor" value={form.value} onChange={v => setF("value", v)} required />
            <DateInput label="Vencimento" value={form.dueDate} onChange={v => setF("dueDate", v)} required />
            <SelectInput label="Recorrência" value={form.recurrence} onChange={e => { setF("recurrence", e.target.value); if (e.target.value !== "monthly") setF("hasLimit", false); }}
              options={RECURRENCE_OPTS.map(r => ({ value: r.value, label: r.label }))} />

            {/* Monthly installment limit option */}
            {form.recurrence === "monthly" && (
              <div style={{ background: T.surface, borderRadius: 10, padding: 12, border: `1px solid ${T.border}` }}>
                <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", marginBottom: form.hasLimit ? 12 : 0 }}>
                  <input type="checkbox" checked={!!form.hasLimit} onChange={e => setF("hasLimit", e.target.checked)} />
                  <span style={{ fontSize: 13, fontWeight: 500, color: T.textSub }}>Possui limite de parcelas</span>
                </label>
                {form.hasLimit && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <TextInput label="Parcela atual" value={form.currentInstall || ""} onChange={e => setF("currentInstall", parseInt(e.target.value) || 1)} type="number" />
                    <TextInput label="Total de parcelas" value={form.totalInstall || ""} onChange={e => setF("totalInstall", parseInt(e.target.value) || 2)} type="number" />
                  </div>
                )}
                {form.hasLimit && form.currentInstall > 0 && form.totalInstall > 0 && (
                  <div style={{ marginTop: 10, background: T.accentGlow, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: T.textSub }}>
                    Parcela {form.currentInstall} de {form.totalInstall}
                    {form.currentInstall >= form.totalInstall ? " · Última parcela" : ` · Encerra em ${form.totalInstall - form.currentInstall} mês(es)`}
                  </div>
                )}
              </div>
            )}

            <div>
              <label style={{ fontSize: 11, color: T.textSub, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 8 }}>Categoria</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 5 }}>
                {activeCats.map(c => {
                  const isActive = +form.catId === c.id;
                  return (
                    <button key={c.id} onClick={() => setF("catId", c.id)} style={{
                      padding: "8px 4px", borderRadius: 8, fontSize: 9, fontWeight: 700, cursor: "pointer",
                      background: isActive ? c.color + "28" : T.surface, color: isActive ? c.color : T.textMuted,
                      border: `1px solid ${isActive ? c.color + "66" : T.border}`,
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 3, textTransform: "uppercase",
                    }}>
                      <span style={{ fontSize: 16 }}>{c.icon}</span><span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {state.accounts.length > 0 && (
              <SelectInput
                label={subTab === "payable" ? "Conta de pagamento (opcional)" : "Conta de destino (opcional)"}
                value={form.accId || ""}
                onChange={e => setF("accId", e.target.value ? +e.target.value : null)}
                options={[{ value: "", label: "Não vincular" }, ...state.accounts.map(a => ({ value: a.id, label: `${a.name || a.bank} · ${a.bank}` }))]}
              />
            )}
            <TextInput label="Observações (opcional)" value={form.note || ""} onChange={e => setF("note", e.target.value)} placeholder="Observações adicionais..." />
            <Btn onClick={save} icon={Check} style={{ width: "100%", justifyContent: "center" }}>
              {editBill ? "Salvar alterações" : "Adicionar"}
            </Btn>
          </div>
        </Modal>
      )}

      {/* Settle modal — rich flow with account, date, undo */}
      {settleBill && <SettleModal bill={settleBill} subTab={subTab} mPrefix={mPrefix} state={state} dispatch={dispatch} onClose={() => setSettleBill(null)} />}

      {/* Delete confirmation */}
      {confirmDelId !== null && (
        <ConfirmModal
          title="Excluir lançamento"
          message="Tem certeza que deseja excluir este lançamento? Esta ação não pode ser desfeita."
          onConfirm={() => doDelete(confirmDelId)}
          onClose={() => setConfirmDelId(null)}
        />
      )}
    </div>
  );
};

// ─── SETTINGS ─────────────────────────────────────────────────────────────────
const SettingsPage = ({ onLogout }) => (
  <div className="page-enter" style={{ padding: 26 }}>
    <SectionHeader title="Configurações" subtitle="Opções da conta" />
    <div style={{ maxWidth: 420 }}>
      <Card onClick={onLogout} style={{
        display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
        border: `1px solid ${T.red}33`, background: T.red + "08",
      }}>
        <div style={{ width: 40, height: 40, background: T.red + "22", borderRadius: 11,
                      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <LogOut size={17} color={T.red} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: T.red }}>Deslogar</div>
          <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>Encerrar sessão e voltar ao login</div>
        </div>
        <ChevronRight size={14} color={T.red} />
      </Card>
    </div>
  </div>
);

// ─── COMPUTED BALANCE — single source of truth ────────────────────────────────
// balance = initialBalance + sum of ALL linked transactions (never stored, always derived)
const computeBalance = (account, transactions) =>
  account.initialBalance +
  transactions.filter(t => t.accId === account.id).reduce((s, t) => s + t.value, 0);

const enrichAccounts = (accounts, transactions) =>
  accounts.map(a => ({ ...a, balance: computeBalance(a, transactions) }));

// ─── REDUCER ──────────────────────────────────────────────────────────────────
const reducer = (state, { type, payload }) => {
  switch (type) {
    case "ADD_TX":       return { ...state, transactions: [...state.transactions, payload] };
    case "ADD_TX_BATCH": return { ...state, transactions: [...state.transactions, ...payload] };
    case "DEL_TX":       return { ...state, transactions: state.transactions.filter(t => t.id !== payload) };
    case "DEL_TX_BATCH": { const ids = new Set(payload); return { ...state, transactions: state.transactions.filter(t => !ids.has(t.id)) }; }
    case "ADD_ACCOUNT":  return { ...state, accounts: [...state.accounts, payload] };
    case "DEL_ACCOUNT":  return { ...state, accounts: state.accounts.filter(a => a.id !== payload) };
    case "ADD_CARD":     return { ...state, cards: [...state.cards, { ...payload, initialUsed: payload.used || 0 }] };
    case "DEL_CARD":     return { ...state, cards: state.cards.filter(c => c.id !== payload) };
    // CARD_EXPENSE: payload = { cardId, totalAmount, installmentAmount }
    // - totalAmount deducted from available limit (used += totalAmount)
    // - installmentAmount is informational (tracked via transactions)
    case "CARD_EXPENSE": return {
      ...state,
      cards: state.cards.map(c => c.id === payload.cardId
        ? { ...c, used: Math.min(c.limit, c.used + payload.totalAmount) }
        : c),
    };
    case "ADD_LOAN":     return { ...state, loans: [...state.loans, payload] };
    case "DEL_LOAN":     return { ...state, loans: state.loans.filter(l => l.id !== payload) };
    case "ADD_SAFE":     return { ...state, safes: [...state.safes, payload] };
    case "DEL_SAFE":     return { ...state, safes: state.safes.filter(s => s.id !== payload) };
    case "SAFE_TX": {
      // payload: { id (safeId), amount (+ deposit, - withdraw), accId, date, note }
      // Update safe balance + create transaction to/from linked account
      const newSafes = state.safes.map(s => s.id === payload.id
        ? { ...s, balance: Math.max(0, s.balance + payload.amount) }
        : s);
      const tx = payload.accId ? {
        id: Date.now(),
        desc: payload.amount > 0 ? `Depósito cofre: ${payload.safeName || ""}` : `Retirada cofre: ${payload.safeName || ""}`,
        value: payload.amount > 0 ? -Math.abs(payload.amount) : Math.abs(payload.amount), // deposit: money leaves account; withdraw: money enters account
        type: payload.amount > 0 ? "expense" : "income",
        catId: 208, accId: payload.accId,
        date: payload.date,
        isSafeTx: true, safeId: payload.id,
        note: payload.note || "",
      } : null;
      return {
        ...state, safes: newSafes,
        transactions: tx ? [...state.transactions, tx] : state.transactions,
      };
    }
    case "ADD_GOAL":     return { ...state, goals: [...state.goals, payload] };
    case "DEL_GOAL":     return { ...state, goals: state.goals.filter(g => g.id !== payload) };
    case "UPDATE_GOAL":  return { ...state, goals: state.goals.map(g => g.id === payload.id ? { ...g, ...payload } : g) };
    case "GOAL_TX": {
      // payload: { goalId, goalName, amount (+ add, - withdraw), accId, date, note }
      const tx = payload.accId ? {
        id: Date.now(),
        desc: payload.amount > 0 ? `Depósito meta: ${payload.goalName}` : `Retirada meta: ${payload.goalName}`,
        value: payload.amount > 0 ? -Math.abs(payload.amount) : Math.abs(payload.amount),
        type: payload.amount > 0 ? "expense" : "income",
        catId: 208, accId: payload.accId, date: payload.date,
        isGoalTx: true, goalId: payload.goalId, note: payload.note || "",
      } : null;
      return {
        ...state,
        goals: state.goals.map(g => g.id === payload.goalId
          ? { ...g, current: Math.max(0, g.current + payload.amount) }
          : g),
        transactions: tx ? [...state.transactions, tx] : state.transactions,
      };
    }
    case "SET_BUDGET":   return {
      ...state,
      budget: state.budget.some(b => b.catId === payload.catId)
        ? state.budget.map(b => b.catId === payload.catId ? { ...b, limit: payload.limit } : b)
        : [...state.budget, payload],
    };
    case "ADD_BILL":    return { ...state, bills: [...(state.bills||[]), payload] };
    // SETTLE_LOAN_BILL: pay one installment of a loan
    // payload: { loanId, accId, date, installmentValue }
    case "SETTLE_LOAN_BILL": {
      const txId = Date.now();
      const tx = {
        id: txId, desc: payload.desc || "Pagamento de empréstimo",
        value: payload.type === "given" ? Math.abs(payload.installmentValue) : -Math.abs(payload.installmentValue),
        type: payload.type === "given" ? "income" : "expense",
        catId: 208, accId: payload.accId, date: payload.date,
        loanBillPayment: true, loanId: payload.loanId,
      };
      return {
        ...state,
        transactions: [...state.transactions, tx],
        loans: state.loans.map(l => l.id === payload.loanId
          ? { ...l, paid: +(l.paid + payload.installmentValue).toFixed(2), installmentsDone: l.installmentsDone + 1 }
          : l),
        settledLoanBills: {
          ...(state.settledLoanBills || {}),
          [payload.billKey]: { txId, loanId: payload.loanId, accId: payload.accId, value: payload.installmentValue },
        },
      };
    }
    // UNSETTLE_LOAN_BILL: reverse one installment payment
    case "UNSETTLE_LOAN_BILL": {
      const settled = (state.settledLoanBills || {})[payload.billKey];
      if (!settled) return state;
      return {
        ...state,
        transactions: state.transactions.filter(t => t.id !== settled.txId),
        loans: state.loans.map(l => l.id === settled.loanId
          ? { ...l, paid: Math.max(0, +(l.paid - settled.value).toFixed(2)), installmentsDone: Math.max(0, l.installmentsDone - 1) }
          : l),
        settledLoanBills: { ...(state.settledLoanBills || {}), [payload.billKey]: undefined },
      };
    }
    case "SETTLE_CARD_BILL": {
      // payload: { cardId, value, accId, date, billKey }
      const txId = Date.now();
      // Expense transaction: money leaves the bank account to pay the card bill
      const tx = {
        id: txId,
        desc: `Pagamento fatura cartão`,
        value: -Math.abs(payload.value),
        type: "expense",
        catId: 208,
        accId: payload.accId,
        date: payload.date,
        isCardBillPayment: true,
        cardId: payload.cardId,
      };
      // Mark initialUsedCleared on the card once any bill is paid (so initialUsed stops being added)
      const updatedCards = state.cards.map(c => {
        if (c.id !== payload.cardId) return c;
        const cleared = c.initialUsedCleared || (c.initialUsed > 0);
        return { ...c, used: Math.max(0, c.used - payload.value), initialUsedCleared: cleared };
      });
      return {
        ...state,
        transactions: [...state.transactions, tx],
        cards: updatedCards,
        // Track settled card bills so Desfazer works
        settledCardBills: {
          ...(state.settledCardBills || {}),
          [payload.billKey]: { txId, accId: payload.accId, cardId: payload.cardId, value: payload.value },
        },
      };
    }
    case "UNSETTLE_CARD_BILL": {
      // payload: { billKey }
      const settled = (state.settledCardBills || {})[payload.billKey];
      if (!settled) return state;
      let newState = {
        ...state,
        // Remove the payment transaction
        transactions: state.transactions.filter(t => t.id !== settled.txId),
        // Restore card.used by adding back the monthly amount; also restore initialUsedCleared
        cards: state.cards.map(c => c.id === settled.cardId
          ? { ...c, used: c.used + settled.value, initialUsedCleared: false }
          : c),
        settledCardBills: { ...(state.settledCardBills || {}), [payload.billKey]: undefined },
      };
      return newState;
    }
    case "DEL_BILL":    return { ...state, bills: (state.bills||[]).filter(b => b.id !== payload) };
    case "UPDATE_BILL": return { ...state, bills: (state.bills||[]).map(b => b.id === payload.id ? { ...b, ...payload } : b) };
    case "SETTLE_BILL": {
      // Per-month settlement — recurring bills stay pending in future months
      // Key: "billId::YYYY-MM" so each month is independent
      const bill = (state.bills||[]).find(b => b.id === payload.id);
      if (!bill) return state;
      const monthKey = payload.monthKey || payload.date?.slice(0,7) || bill.dueDate?.slice(0,7);
      const settlementKey = `${bill.id}::${monthKey}`;
      const txId = Date.now();
      const txValue = bill.type === "payable" ? -Math.abs(bill.value) : Math.abs(bill.value);
      let newState = {
        ...state,
        // Only permanently mark non-recurring bills; recurring ones use settledBills map
        bills: bill.recurrence === "once"
          ? (state.bills||[]).map(b => b.id === payload.id
              ? { ...b, status: bill.type === "payable" ? "paid" : "received", settledTxId: txId }
              : b)
          : (state.bills||[]),
        settledBills: {
          ...(state.settledBills || {}),
          [settlementKey]: { txId, accId: payload.accId, date: payload.date, value: Math.abs(bill.value) },
        },
      };
      if (payload.accId) {
        const tx = { id: txId, desc: bill.desc, value: txValue, type: bill.type === "payable" ? "expense" : "income", catId: bill.catId || 208, accId: +payload.accId, date: payload.date || bill.dueDate, billId: bill.id };
        newState = { ...newState, transactions: [...newState.transactions, tx] };
      }
      return newState;
    }
    case "UNSETTLE_BILL": {
      const bill = (state.bills||[]).find(b => b.id === payload.id);
      if (!bill) return state;
      const monthKey = payload.monthKey;
      const settlementKey = monthKey ? `${bill.id}::${monthKey}` : null;
      const settled = settlementKey ? (state.settledBills || {})[settlementKey] : null;
      const txIdToRemove = settled?.txId || bill.settledTxId;
      let newState = {
        ...state,
        bills: bill.recurrence === "once"
          ? (state.bills||[]).map(b => b.id === payload.id ? { ...b, status: "pending", settledTxId: null } : b)
          : (state.bills||[]),
      };
      if (txIdToRemove) {
        newState = { ...newState, transactions: newState.transactions.filter(t => t.id !== txIdToRemove) };
      }
      if (settlementKey) {
        const newSettled = { ...(newState.settledBills || {}) };
        delete newSettled[settlementKey];
        newState = { ...newState, settledBills: newSettled };
      }
      return newState;
    }
    default: return state;
  }
};

// ─── PAGE TITLES ──────────────────────────────────────────────────────────────
const PAGE_TITLES = {
  dashboard: "Dashboard", transactions: "Transações", accounts: "Contas Bancárias",
  cards: "Cartões de Crédito", loans: "Empréstimos", safes: "Cofre",
  goals: "Metas Financeiras", reports: "Relatórios",
  bills: "Contas a Pagar / Receber", settings: "Configurações",
};

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App({ currentUser, onLogout }) {
  const [page, setPage]               = useState("dashboard");
  const [data, setData]               = useState(INIT);
  const [filterDate, setFilterDate]   = useState({ month: 3, year: 2026 });
  const [txModal, setTxModal]         = useState(false);
  const [noAccWarn, setNoAccWarn]     = useState(false);
  const [autoOpenAcc, setAutoOpenAcc] = useState(false);
  const [autoOpenCard, setAutoOpenCard] = useState(false);

  const [dataLoaded, setDataLoaded] = React.useState(false);
  const [dataSaving, setDataSaving] = React.useState(false);
  const saveTimerRef = React.useRef(null);

  const dispatch = (action) => setData(prev => reducer(prev, action));

  // Load state from Supabase/DB on mount
  React.useEffect(() => {
    fetch("/api/finance/state")
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(({ state }) => { if (state) setData(state); })
      .catch(() => {})
      .finally(() => setDataLoaded(true));
  }, []);

  // Auto-save with 1.5s debounce after any state change
  React.useEffect(() => {
    if (!dataLoaded) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      setDataSaving(true);
      fetch("/api/finance/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: data }),
      })
        .catch(() => {})
        .finally(() => setDataSaving(false));
    }, 1500);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [data, dataLoaded]); // eslint-disable-line

  const openTxModal = () => {
    // Guard: need at least one account OR card to create a transaction
    const d = { ...data, accounts: enrichAccounts(data.accounts, data.transactions) };
    if (d.accounts.length === 0 && d.cards.length === 0) {
      setNoAccWarn(true);
    } else {
      setTxModal(true);
    }
  };

  const goAddAccount = () => {
    setNoAccWarn(false);
    setPage("accounts");
    setAutoOpenAcc(true);
  };

  const goAddCard = () => {
    setPage("cards");
    setAutoOpenCard(true);
  };

  // Always compute account balances fresh from transactions — single source of truth
  const enrichedAccounts = enrichAccounts(data.accounts, data.transactions);

  // Derive card bills per competencia month.
  // value = sum of card transactions IN that month (not c.used which is the running total).
  // This correctly handles installments: 2x R$50 purchase → R$50 bill each month, not R$100.
  const curCompPrefix = monthPrefix(filterDate.year, filterDate.month);
  const cardBills = data.cards
    .map(c => {
      // How much was charged to this card in the current competencia month via transactions?
      const monthlyValue = data.transactions
        .filter(t => t.cardId === c.id && t.value < 0 && (t.date||"").startsWith(curCompPrefix))
        .reduce((s, t) => s + Math.abs(t.value), 0);
      const billKey  = `card-bill-${c.id}-${curCompPrefix}`;
      const settled  = (data.settledCardBills || {})[billKey];

      // initialUsed: balance entered at card creation, not yet reflected in transactions.
      // It should be added to the bill ONLY if it hasn't been cleared by a payment yet.
      // We track this by a dedicated flag: c.initialUsedCleared (set when a bill covering
      // the initial balance is settled). Until then, always add initialUsed to the bill.
      const initialPending = (c.initialUsed || 0) > 0 && !c.initialUsedCleared;
      const effectiveValue = monthlyValue + (initialPending ? (c.initialUsed || 0) : 0);

      // Only generate bill if there are charges OR it was already settled this month
      if (effectiveValue === 0 && !settled) return null;
      // Skip if there's already a manual bill for this card
      const existing = (data.bills || []).find(b => b.cardBillId === c.id && b.status !== "paid");
      if (existing) return null;
      let dueMonth = filterDate.month + 1, dueYear = filterDate.year;
      if (dueMonth > 12) { dueMonth = 1; dueYear++; }
      const dueDate = `${dueYear}-${String(dueMonth).padStart(2,"0")}-${String(c.due || 1).padStart(2,"0")}`;
      const displayValue = settled ? (settled.value || effectiveValue) : effectiveValue;
      return {
        id: billKey, cardBillId: c.id,
        desc: `Fatura ${c.name || c.bank}`,
        value: displayValue,
        catId: 208, competencia: curCompPrefix, dueDate,
        recurrence: "monthly", status: settled ? "paid" : "pending",
        type: "payable", accId: null, cardId: c.id,
        note: `Fatura automática · Fecha dia ${c.closing || "—"} · Vence ${dueDate}`,
        isCardBill: true,
      };
    }).filter(Boolean);
  // months from "YYYY-MM" a to "YYYY-MM" b (positive = b is after a)
  const loanMonthsBetween = (a, b) => {
    if (!a || !b) return 0;
    const [ay, am] = a.split("-").map(Number);
    const [by, bm] = b.split("-").map(Number);
    return (by - ay) * 12 + (bm - am);
  };

  // Derive loan bills: each active loan → monthly installment bill for filterDate month
  const curMonthStr = monthPrefix(filterDate.year, filterDate.month);
  const loanBills = (data.loans || [])
    .filter(l => {
      const startM = l.startMonth || curMonthStr;
      const offset = loanMonthsBetween(startM, curMonthStr);
      if (offset < 0) return false;                        // not started yet
      if (offset >= l.installments) return false;          // all time-slots passed
      if (l.installmentsDone >= l.installments) return false; // fully paid
      return true;
    })
    .map(l => {
      const startM = l.startMonth || curMonthStr;
      const offset = loanMonthsBetween(startM, curMonthStr);
      // currentInstall is PURELY time-based (offset+1), independent of installmentsDone.
      // This ensures March shows 1/3, April shows 2/3, May shows 3/3 regardless of
      // whether earlier installments have been paid.
      const currentInstall = offset + 1;
      const billKey = `loan-bill-${l.id}-${curMonthStr}`;
      const settled  = (data.settledLoanBills || {})[billKey];
      const instVal  = l.installments > 0 ? +(l.total / l.installments).toFixed(2) : 0;
      const dueDate  = `${filterDate.year}-${String(filterDate.month).padStart(2,"0")}-28`;
      return {
        id: billKey,
        loanBillId: l.id,
        desc: l.name,
        value: instVal,
        catId: 208,
        competencia: curMonthStr,
        dueDate,
        recurrence: "monthly",
        hasLimit: true,
        currentInstall,
        totalInstall: l.installments,
        status: settled ? (l.type === "taken" ? "paid" : "received") : "pending",
        type: l.type === "taken" ? "payable" : "receivable",
        accId: null,
        note: `${l.partner ? l.partner + " · " : ""}Parcela ${currentInstall}/${l.installments}${l.rate > 0 ? ` · ${l.rate}% a.m.` : ""}`,
        isLoanBill: true,
        loanType: l.type,
      };
    });

  const enrichedData = { ...data, accounts: enrichedAccounts, bills: [...(data.bills || []), ...cardBills, ...loanBills] };

  // Show loading screen while fetching data from DB
  if (!dataLoaded) {
    return (
      <>
        <GlobalStyle />
        <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:T.bg, flexDirection:"column", gap:14 }}>
          <div style={{ fontSize:38 }}>💰</div>
          <div style={{ color:T.textMuted, fontSize:13, fontFamily:T.font }}>Carregando seus dados…</div>
        </div>
      </>
    );
  }

  const pages = {
    dashboard:    <Dashboard    state={enrichedData} filterDate={filterDate} />,
    transactions: <Transactions state={enrichedData} dispatch={dispatch} openTxModal={openTxModal} filterDate={filterDate} />,
    accounts:     <Accounts     state={enrichedData} dispatch={dispatch} autoOpenAdd={autoOpenAcc} onAutoOpenHandled={() => setAutoOpenAcc(false)} />,
    cards:        <Cards        state={enrichedData} dispatch={dispatch} autoOpenAdd={autoOpenCard} onAutoOpenHandled={() => setAutoOpenCard(false)} />,
    loans:        <Loans        state={enrichedData} dispatch={dispatch} />,
    safes:        <Safes        state={enrichedData} dispatch={dispatch} onNeedAccount={goAddAccount} />,
    goals:        <Goals        state={enrichedData} dispatch={dispatch} onNeedAccount={goAddAccount} />,
    reports:      <Reports      state={enrichedData} filterDate={filterDate} />,
    bills:        <Bills        state={enrichedData} dispatch={dispatch} filterDate={filterDate} />,
    settings:     <SettingsPage onLogout={onLogout} />,
  };

  return (
    <>
      <GlobalStyle />
      <div style={{ height: "100vh", display: "flex", background: T.bg }}>
        <Sidebar active={page} setActive={setPage} currentUser={currentUser} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <TopBar title={PAGE_TITLES[page]} filterDate={filterDate} setFilterDate={setFilterDate} openTxModal={openTxModal} bills={enrichedData.bills} settledBills={data.settledBills} settledCardBills={data.settledCardBills} settledLoanBills={data.settledLoanBills} setPage={setPage} />
          <div key={page} style={{ flex: 1, overflowY: "auto" }}>{pages[page]}</div>
        </div>
        {txModal && <TransactionModal state={enrichedData} dispatch={dispatch} onClose={() => setTxModal(false)} onNeedAccount={goAddAccount} onNeedCard={goAddCard} />}
        {noAccWarn && (
        <div
          onClick={() => setNoAccWarn(false)}
          style={{
            position: "fixed", top: 0, left: 0,
            width: "100vw", height: "100vh",
            zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(7,9,15,0.88)",
          }}>
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: T.card, border: `1px solid ${T.borderLight}`, borderRadius: 16,
              width: "90%", maxWidth: 420,
              boxShadow: "0 24px 64px rgba(0,0,0,0.75)",
            }}>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "13px 16px", borderBottom: `1px solid ${T.border}`,
            }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: T.text }}>Atenção</span>
              <button onClick={() => setNoAccWarn(false)} style={{
                width: 26, height: 26, borderRadius: 7, cursor: "pointer",
                background: T.surface, border: `1px solid ${T.border}`,
                color: T.textMuted, fontSize: 13, display: "flex",
                alignItems: "center", justifyContent: "center",
              }}>✕</button>
            </div>
            <div style={{ padding: "20px" }}>
              <div style={{
                background: T.amber + "18", border: `1px solid ${T.amber}44`,
                borderRadius: 12, padding: "14px 16px", marginBottom: 20,
                display: "flex", gap: 12, alignItems: "flex-start",
              }}>
                <span style={{ fontSize: 22, flexShrink: 0 }}>⚠️</span>
                <p style={{ fontSize: 13, color: T.textSub, lineHeight: 1.6 }}>
                  Você precisa adicionar uma <strong style={{ color: T.text }}>conta bancária</strong> ou <strong style={{ color: T.text }}>cartão</strong> antes de registrar uma transação.
                </p>
              </div>
              <button
                onClick={goAddAccount}
                style={{
                  width: "100%", padding: "11px", borderRadius: 10, cursor: "pointer",
                  background: T.accent, color: "#fff", border: "none",
                  fontSize: 13, fontWeight: 600, fontFamily: T.font,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                }}>
                <span style={{ fontSize: 16 }}>🏦</span> Adicionar conta
              </button>
              <button
                onClick={() => setNoAccWarn(false)}
                style={{
                  width: "100%", padding: "10px", borderRadius: 10, cursor: "pointer",
                  background: "transparent", color: T.textMuted,
                  border: `1px solid ${T.border}`,
                  fontSize: 12, fontWeight: 500, fontFamily: T.font, marginTop: 8,
                }}>Cancelar</button>
            </div>
          </div>
        </div>
        )}
      </div>
      {dataSaving && (
        <div style={{
          position:"fixed", bottom:18, right:18, zIndex:9999,
          background:T.card, border:`1px solid ${T.border}`, borderRadius:10,
          padding:"8px 15px", fontSize:12, color:T.textMuted,
          display:"flex", alignItems:"center", gap:8,
          boxShadow:"0 4px 20px rgba(0,0,0,0.4)",
        }}>
          <span style={{fontSize:14}}>💾</span> Salvando…
        </div>
      )}
    </>
  );
}
