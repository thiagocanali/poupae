# Poupaê

Aplicação de finanças pessoais com React, TypeScript, Fastify, Prisma e Neon PostgreSQL.

## Stack
- Frontend: React + Vite.
- API: Fastify.
- Banco: Neon PostgreSQL.
- ORM: Prisma.
- Auth: Neon Auth (Managed Better Auth).

## Executar localmente
1. `npm install`
2. Configure as variáveis de ambiente conforme `.env.example`.
3. `npx prisma generate`
4. `npm run dev:api`
5. `npm run dev`

Consulte [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md) para provisionamento Neon, autenticação e segurança e [docs/GOOGLE_INTEGRATION.md](docs/GOOGLE_INTEGRATION.md) para a integração futura com Google Sheets/Drive.

O frontend não acessa o banco diretamente. Toda operação financeira passa pela API Fastify autenticada.
