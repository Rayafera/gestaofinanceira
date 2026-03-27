import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

/* ── GET — load full financial state for the logged-in user ──────────────── */
export async function GET() {
  try {
    const { userId } = await requireAuth();

    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        accounts:     { orderBy: { createdAt: "asc" } },
        cards:        { orderBy: { createdAt: "asc" } },
        transactions: { orderBy: { createdAt: "asc" } },
        bills:        { orderBy: { createdAt: "asc" } },
        loans:        { orderBy: { createdAt: "asc" } },
        safes:        { orderBy: { createdAt: "asc" } },
        goals:        { orderBy: { createdAt: "asc" } },
      },
    });

    if (!user) return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });

    const state = {
      accounts: user.accounts.map(a => ({
        id: a.id, name: a.name, bank: a.bank, type: a.type,
        initialBalance: a.initialBalance, color: a.color,
      })),
      cards: user.cards.map(c => ({
        id: c.id, name: c.name, bank: c.bank, limit: c.limit, used: c.used,
        initialUsed: c.initialUsed, initialUsedCleared: c.initialUsedCleared,
        closing: c.closing, due: c.due, color: c.color,
      })),
      transactions: user.transactions.map(t => ({
        id: t.id, desc: t.desc, value: t.value, type: t.type, catId: t.catId,
        date: t.date, accId: t.accountId, cardId: t.cardId, note: t.note,
        ...(t.extra as object ?? {}),
      })),
      bills: user.bills.map(b => ({
        id: b.id, desc: b.desc, value: b.value, catId: b.catId,
        dueDate: b.dueDate, recurrence: b.recurrence, status: b.status,
        type: b.type, note: b.note, accId: b.accountId,
        hasLimit: b.hasLimit, currentInstall: b.currentInstall,
        totalInstall: b.totalInstall, settledTxId: b.settledTxId,
      })),
      loans: user.loans.map(l => ({
        id: l.id, name: l.name, total: l.total, paid: l.paid,
        installments: l.installments, installmentsDone: l.installmentsDone,
        rate: l.rate, type: l.type, partner: l.partner,
        loanDate: l.loanDate, startMonth: l.startMonth,
        singleInstallment: l.singleInstallment,
      })),
      safes: user.safes.map(s => ({
        id: s.id, name: s.name, balance: s.balance,
        initialBalance: s.initialBalance, icon: s.icon, color: s.color, accId: s.accountId,
      })),
      goals: user.goals.map(g => ({
        id: g.id, name: g.name, target: g.target, current: g.current,
        deadline: g.deadline, color: g.color, icon: g.icon, accId: g.accountId,
      })),
      budget:           user.budget           as object[],
      settledBills:     user.settledBills     as object,
      settledCardBills: user.settledCardBills as object,
      settledLoanBills: user.settledLoanBills as object,
    };

    return NextResponse.json({ state });
  } catch (e: any) {
    if (e.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    console.error("[GET /api/finance/state]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}

/* ── PUT — persist full financial state for the logged-in user ───────────── */
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await requireAuth();
    const { state }  = await req.json();

    await db.$transaction(async (tx) => {
      // Delete existing rows (cascade would handle children, but we're explicit)
      await tx.transaction.deleteMany({ where: { userId } });
      await tx.bill.deleteMany(       { where: { userId } });
      await tx.loan.deleteMany(       { where: { userId } });
      await tx.safe.deleteMany(       { where: { userId } });
      await tx.goal.deleteMany(       { where: { userId } });
      await tx.card.deleteMany(       { where: { userId } });
      await tx.account.deleteMany(    { where: { userId } });

      // Accounts
      if (state.accounts?.length) {
        await tx.account.createMany({
          data: state.accounts.map((a: any) => ({
            id: String(a.id), userId,
            name: a.name ?? "", bank: a.bank ?? "",
            type: a.type ?? "Corrente",
            initialBalance: Number(a.initialBalance) || 0,
            color: a.color ?? "#3b82f6",
          })),
          skipDuplicates: true,
        });
      }

      // Cards
      if (state.cards?.length) {
        await tx.card.createMany({
          data: state.cards.map((c: any) => ({
            id: String(c.id), userId,
            name: c.name ?? "", bank: c.bank ?? "",
            limit: Number(c.limit) || 0,
            used:  Number(c.used)  || 0,
            initialUsed:        Number(c.initialUsed) || 0,
            initialUsedCleared: Boolean(c.initialUsedCleared),
            closing: Number(c.closing) || 1,
            due:     Number(c.due)     || 1,
            color:   c.color ?? "#8b5cf6",
          })),
          skipDuplicates: true,
        });
      }

      // Transactions
      if (state.transactions?.length) {
        await tx.transaction.createMany({
          data: state.transactions.map((t: any) => {
            const { id, desc, value, type, catId, date, accId, cardId, note, ...extra } = t;
            return {
              id: String(id), userId,
              desc: desc ?? "", value: Number(value) || 0,
              type: type ?? "expense", catId: Number(catId) || 208,
              date: date ?? "",
              accountId: accId  ? String(accId)  : null,
              cardId:    cardId ? String(cardId) : null,
              note:      note   ? String(note)   : null,
              extra: Object.keys(extra).length ? extra : undefined,
            };
          }),
          skipDuplicates: true,
        });
      }

      // Bills
      if (state.bills?.length) {
        await tx.bill.createMany({
          data: state.bills.map((b: any) => ({
            id: String(b.id), userId,
            desc: b.desc ?? "", value: Number(b.value) || 0,
            catId: Number(b.catId) || 208,
            dueDate:    b.dueDate    ?? "",
            recurrence: b.recurrence ?? "once",
            status:     b.status     ?? "pending",
            type:       b.type       ?? "payable",
            note:       b.note ? String(b.note) : null,
            accountId:  b.accId ? String(b.accId) : null,
            hasLimit:      Boolean(b.hasLimit),
            currentInstall: b.currentInstall != null ? Number(b.currentInstall) : null,
            totalInstall:   b.totalInstall   != null ? Number(b.totalInstall)   : null,
            settledTxId:    b.settledTxId ? String(b.settledTxId) : null,
          })),
          skipDuplicates: true,
        });
      }

      // Loans
      if (state.loans?.length) {
        await tx.loan.createMany({
          data: state.loans.map((l: any) => ({
            id: String(l.id), userId,
            name: l.name ?? "",
            total: Number(l.total) || 0,
            paid:  Number(l.paid)  || 0,
            installments:     Number(l.installments)     || 1,
            installmentsDone: Number(l.installmentsDone) || 0,
            rate: Number(l.rate) || 0,
            type: l.type ?? "taken",
            partner:    l.partner    ? String(l.partner)    : null,
            loanDate:   l.loanDate   ? String(l.loanDate)   : null,
            startMonth: l.startMonth ? String(l.startMonth) : null,
            singleInstallment: Boolean(l.singleInstallment),
          })),
          skipDuplicates: true,
        });
      }

      // Safes
      if (state.safes?.length) {
        await tx.safe.createMany({
          data: state.safes.map((s: any) => ({
            id: String(s.id), userId,
            name: s.name ?? "",
            balance:        Number(s.balance)        || 0,
            initialBalance: Number(s.initialBalance) || 0,
            icon:  s.icon  ?? "🏦",
            color: s.color ?? "#10b981",
            accountId: s.accId ? String(s.accId) : null,
          })),
          skipDuplicates: true,
        });
      }

      // Goals
      if (state.goals?.length) {
        await tx.goal.createMany({
          data: state.goals.map((g: any) => ({
            id: String(g.id), userId,
            name:    g.name    ?? "",
            target:  Number(g.target)  || 0,
            current: Number(g.current) || 0,
            deadline:  g.deadline  ? String(g.deadline)  : null,
            color:     g.color     ?? "#f59e0b",
            icon:      g.icon      ?? "🎯",
            accountId: g.accId ? String(g.accId) : null,
          })),
          skipDuplicates: true,
        });
      }

      // JSON blobs (budget + settlements)
      await tx.user.update({
        where: { id: userId },
        data: {
          budget:           state.budget           ?? [],
          settledBills:     state.settledBills      ?? {},
          settledCardBills: state.settledCardBills  ?? {},
          settledLoanBills: state.settledLoanBills  ?? {},
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    console.error("[PUT /api/finance/state]", e);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}
