import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export default async function RootPage() {
  const s = await getSession();
  if (s.userId) redirect(s.role === "ADMIN" ? "/admin" : "/dashboard");
  redirect("/login");
}
