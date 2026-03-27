import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export async function GET() {
  try {
    await requireAdmin();
    const users = await db.user.findMany({
      select: { id: true, username: true, name: true, role: true, active: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ users });
  } catch (e: any) {
    if (e.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    if (e.message === "FORBIDDEN")       return NextResponse.json({ error: "Acesso negado." },   { status: 403 });
    console.error("[GET /api/admin/users]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const { username, name, password, role = "USER", active = true } = await req.json();

    if (!username?.trim() || !name?.trim() || !password?.trim()) {
      return NextResponse.json({ error: "username, name e password são obrigatórios." }, { status: 400 });
    }

    const exists = await db.user.findUnique({ where: { username: username.trim().toLowerCase() } });
    if (exists) return NextResponse.json({ error: "Username já está em uso." }, { status: 409 });

    const hash = await bcrypt.hash(password, 12);
    const user = await db.user.create({
      data: { username: username.trim().toLowerCase(), name: name.trim(), password: hash, role, active },
      select: { id: true, username: true, name: true, role: true, active: true, createdAt: true },
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (e: any) {
    if (e.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    if (e.message === "FORBIDDEN")       return NextResponse.json({ error: "Acesso negado." },   { status: 403 });
    console.error("[POST /api/admin/users]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
