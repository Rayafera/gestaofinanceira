# FinanceOS SaaS — Supabase + Vercel

Plataforma de gestão financeira com autenticação real, banco de dados Supabase (PostgreSQL) e deploy na Vercel.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend + Backend | Next.js 14 App Router |
| Banco de dados | Supabase (PostgreSQL gerenciado) |
| ORM | Prisma |
| Autenticação | iron-session (cookie httpOnly seguro) |
| Senha | bcrypt (salt 12) |
| Deploy | Vercel |

---

## Estrutura

```
financeos/
├── prisma/
│   ├── schema.prisma          # Modelos completos do banco
│   └── seed.ts                # Cria admin: admin / Rayan007@
├── src/
│   ├── middleware.ts           # Proteção de rotas por sessão
│   ├── lib/
│   │   ├── db.ts              # Prisma singleton
│   │   └── session.ts         # iron-session helpers
│   └── app/
│       ├── login/page.tsx     # Tela de login premium dark
│       ├── admin/page.tsx     # Painel admin — gerenciar usuários
│       ├── dashboard/
│       │   ├── page.tsx       # Server: verifica sessão
│       │   ├── DashboardClient.tsx
│       │   └── FinanceApp.jsx # App financeiro completo
│       └── api/
│           ├── auth/login     # POST — autentica
│           ├── auth/logout    # POST — destrói sessão
│           ├── auth/me        # GET — usuário logado
│           ├── admin/users    # CRUD usuários (admin only)
│           └── finance/state  # GET/PUT estado financeiro
├── .env.example
└── README.md
```

---

## PASSO A PASSO COMPLETO

### PARTE 1 — Supabase (banco de dados)

**1.1 Criar conta e projeto**
1. Acesse **https://supabase.com** e clique em **Start your project**
2. Faça login com GitHub ou e-mail
3. Clique em **New project**
4. Preencha:
   - **Organization:** sua org (ou crie uma)
   - **Name:** `financeos` (ou qualquer nome)
   - **Database Password:** anote essa senha (você vai precisar)
   - **Region:** escolha a mais próxima do Brasil (ex: `São Paulo` ou `us-east-1`)
5. Clique em **Create new project** — aguarde ~2 minutos

**1.2 Pegar as connection strings**
1. No painel do projeto, vá em **Settings** (ícone de engrenagem) → **Database**
2. Role até a seção **Connection string**
3. Selecione a aba **URI**
4. Você verá dois tipos:

**Connection Pooling (para Vercel/serverless):**
- Mude o modo para **Session** na lista suspensa
- Copie a URL — ela começa com: `postgresql://postgres.[ref]:[senha]@aws-0-[região].pooler.supabase.com:6543/postgres`
- Esta será a sua **DATABASE_URL**

**Direct connection (para migrations):**
- Abaixo, em "Direct connection", copie a URL
- Ela começa com: `postgresql://postgres:[senha]@db.[ref].supabase.co:5432/postgres`
- Esta será a sua **DIRECT_URL**

> ⚠️ Substitua `[YOUR-PASSWORD]` pela senha que você definiu no passo 1.1

---

### PARTE 2 — Rodar localmente

**2.1 Instalar**
```bash
# Clone ou extraia o projeto
cd financeos
npm install
```

**2.2 Configurar variáveis**
```bash
cp .env.example .env.local
```

Edite `.env.local` com seus valores do Supabase:
```env
DATABASE_URL="postgresql://postgres.[REF]:[SENHA]@aws-0-[REGIAO].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres:[SENHA]@db.[REF].supabase.co:5432/postgres"
SESSION_SECRET="gere-com-openssl-rand-base64-32"
```

**Gerar SESSION_SECRET:**
```bash
openssl rand -base64 32
# ou no PowerShell:
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

**2.3 Criar tabelas no Supabase**
```bash
npm run db:push
```

**2.4 Criar o admin**
```bash
npm run db:seed
```
Saída esperada: `✅ Admin criado → username: admin | senha: Rayan007@`

**2.5 Rodar**
```bash
npm run dev
```
Acesse: **http://localhost:3000**

---

### PARTE 3 — Deploy na Vercel

**3.1 Subir para GitHub**
1. Crie um repositório no GitHub (pode ser privado)
2. Faça push do projeto:
```bash
git init
git add .
git commit -m "FinanceOS SaaS"
git remote add origin https://github.com/seu-usuario/financeos.git
git push -u origin main
```

**3.2 Conectar na Vercel**
1. Acesse **https://vercel.com** e faça login com GitHub
2. Clique em **Add New → Project**
3. Selecione o repositório `financeos`
4. Clique em **Import**

**3.3 Configurar variáveis de ambiente na Vercel**
Na tela de configuração do projeto, antes de clicar em Deploy, role até **Environment Variables** e adicione:

| Nome | Valor |
|---|---|
| `DATABASE_URL` | sua URL de pooling do Supabase |
| `DIRECT_URL` | sua URL direta do Supabase |
| `SESSION_SECRET` | string aleatória gerada (mínimo 32 chars) |

> ⚠️ **Importante:** Na `DATABASE_URL` adicione `?pgbouncer=true&connection_limit=1` no final se não estiver

**3.4 Deploy**
1. Clique em **Deploy**
2. Aguarde o build (~2-3 minutos)
3. Sua URL será: `https://financeos-xxxxx.vercel.app`

**3.5 Seed em produção (criar o admin)**

Após o primeiro deploy, rode o seed apontando para o banco de produção:

**Opção A — via terminal local:**
```bash
DATABASE_URL="sua-direct-url-do-supabase" DIRECT_URL="sua-direct-url" npm run db:seed
```

**Opção B — via Supabase SQL Editor:**
1. No Supabase → **SQL Editor** → **New query**
2. Cole e execute (substituindo `[HASH]` pelo hash bcrypt de `Rayan007@`):
```sql
-- Para gerar o hash: use https://bcrypt-generator.com com 12 rounds
INSERT INTO users (id, username, name, password, role, active, "createdAt", "updatedAt", budget, "settledBills", "settledCardBills", "settledLoanBills")
VALUES (
  gen_random_uuid(),
  'admin',
  'Administrador',
  '$2b$12$HASH_GERADO_AQUI',
  'ADMIN',
  true,
  now(),
  now(),
  '[]',
  '{}',
  '{}',
  '{}'
);
```

---

## Fluxo do Sistema

```
Acessa /          → middleware verifica sessão
                     ├── Sem sessão  → /login
                     ├── USER        → /dashboard
                     └── ADMIN       → /admin

/login            → POST /api/auth/login → cria cookie de sessão
/dashboard        → carrega dados via GET /api/finance/state
                  → salva automaticamente via PUT /api/finance/state (debounce 1.5s)
/admin            → cria/edita/desativa/exclui usuários
Configurações     → botão "Deslogar" → POST /api/auth/logout → volta para /login
```

---

## Credenciais padrão

| Campo | Valor |
|---|---|
| Usuário | `admin` |
| Senha | `Rayan007@` |

> Troque a senha do admin após o primeiro acesso em produção.

---

## Segurança

- Senhas com **bcrypt** (salt 12 rounds)
- Sessões em **cookie httpOnly + secure + sameSite:lax**
- Middleware bloqueia todas as rotas sem sessão
- Admin panel restrito a `role = ADMIN`
- Cada operação financeira filtra por `userId` da sessão
- Zero exposição de dados entre usuários
- Sem cadastro público — somente admin cria contas
