import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export async function GET() {
  const s = await getSession();
  if (!s.userId) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: { id: s.userId, username: s.username, name: s.name, role: s.role } });
}
