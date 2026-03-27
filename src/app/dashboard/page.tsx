import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session.userId) redirect("/login");

  return (
    <DashboardClient
      user={{
        id:       session.userId,
        username: session.username,
        name:     session.name,
        role:     session.role,
      }}
    />
  );
}
