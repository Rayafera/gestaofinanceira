import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const { name, password, role, active } = await req.json();
    const data: Record<string, unknown> = {};
    if (name     !== undefined) data.name   = String(name).trim();
    if (role     !== undefined) data.role   = role;
    if (active   !== undefined) data.active = active;
    if (password?.trim())       data.password = await bcrypt.hash(password, 12);

    const user = await db.user.update({
      where: { id: params.id },
      data,
      select: { id: true, username: true, name: true, role: true, active: true, createdAt: true },
    });
    return NextResponse.json({ user });
  } catch (e: any) {
    if (e.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    if (e.message === "FORBIDDEN")       return NextResponse.json({ error: "Acesso negado." },   { status: 403 });
    console.error("[PATCH /api/admin/users/:id]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await requireAdmin();
    if (admin.userId === params.id) {
      return NextResponse.json({ error: "Você não pode excluir sua própria conta." }, { status: 400 });
    }
    await db.user.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    if (e.message === "FORBIDDEN")       return NextResponse.json({ error: "Acesso negado." },   { status: 403 });
    console.error("[DELETE /api/admin/users/:id]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
