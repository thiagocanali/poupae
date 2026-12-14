# Poupaê — arquitetura e implementação

## Arquitetura oficial

- Frontend: React + TypeScript + Vite.
- API: Node.js + TypeScript + Fastify.
- Banco: Neon PostgreSQL (conexão exclusivamente pelo servidor).
- ORM: Prisma.
- Identidade: Neon Auth (Managed Better Auth).
- Validação: Zod; autenticação da API por JWT verificado com JWKS do Neon.

O navegador nunca recebe DATABASE_URL nem credenciais administrativas. O backend deriva o proprietário dos registros do `sub` do JWT verificado; nunca confia em `user_id` enviado pelo cliente.

## Desenvolvimento local

1. Node.js 20.19+.
2. `npm install`.
3. Copie `.env.example` para `.env` e configure DATABASE_URL e as URLs do Neon Auth.
4. `npx prisma generate`.
5. `npm run dev:api` em um terminal.
6. `npm run dev` em outro.

A Vite encaminha `/api` para `http://localhost:3333`. O schema Prisma está em `prisma/schema.prisma`; migrations versionadas ficam em `prisma/migrations`.

## Neon Auth

O arquivo `neon.ts` declara Managed Auth para provisionamento posterior. A ativação efetiva requer um projeto Neon AWS, sem IP Allow/Private Networking, e execução de `neon deploy` por alguém autenticado na conta Neon. Depois, configure a URL da branch em `VITE_NEON_AUTH_URL` e cadastre as origens local e de produção como trusted domains.

## Segurança

- Todas as rotas financeiras exigem JWT válido.
- A chave pública JWKS valida assinatura e emissor.
- O ID do usuário vem exclusivamente do claim `sub`.
- Consultas e mutações sempre filtram pelo usuário autenticado.
- Valores monetários são inteiros em centavos.
- DATABASE_URL existe somente no ambiente do backend.
- Não habilitar Data API: a API Fastify acessa PostgreSQL diretamente.

## Estado

A conversão de arquitetura está em andamento no PR #1. Não considerar produção pronta até provisionar Neon, aplicar migrations, configurar trusted domains, testar os fluxos de autenticação e validar build/testes.
