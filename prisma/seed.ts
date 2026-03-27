import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.findUnique({ where: { username: "admin" } });
  if (!existing) {
    const hash = await bcrypt.hash("Rayan007@", 12);
    await prisma.user.create({
      data: {
        username: "admin",
        name: "Administrador",
        password: hash,
        role: "ADMIN",
        active: true,
      },
    });
    console.log("✅ Admin criado  →  username: admin  |  senha: Rayan007@");
  } else {
    console.log("ℹ️  Admin já existe, seed ignorado.");
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
