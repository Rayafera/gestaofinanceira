"use client";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const FinanceApp = dynamic(() => import("./FinanceApp"), {
  ssr: false,
  loading: () => (
    <div style={{
      height: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "#07090f",
      flexDirection: "column", gap: 16,
      fontFamily: "'Inter',sans-serif", color: "#475569",
    }}>
      <div style={{ fontSize: 38 }}>💰</div>
      <div style={{ fontSize: 13 }}>Carregando FinanceOS…</div>
    </div>
  ),
});

interface Props {
  user: { id: string; username: string; name: string; role: "USER" | "ADMIN" };
}

export default function DashboardClient({ user }: Props) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return <FinanceApp currentUser={user} onLogout={handleLogout} />;
}
