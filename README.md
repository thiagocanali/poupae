# Poupaê

Sistema web de finanças pessoais com foco em orçamento mensal, receitas, despesas, metas e histórico por competência.

## Stack planejada

- React + TypeScript + Vite
- Tailwind CSS
- Supabase Auth + PostgreSQL + Row Level Security
- Recharts para visualizações

## Princípios

- PostgreSQL/Supabase é a fonte primária dos dados.
- Valores monetários são armazenados em centavos (inteiros).
- Todas as tabelas de dados financeiros são isoladas por usuário com RLS.
- O saldo do mês considera receitas menos todas as despesas lançadas; indicadores de pagas e pendentes são apresentados separadamente.
- Recorrências e sincronizações devem ser idempotentes.
- Integrações Google são opcionais e nunca armazenam credenciais no navegador.

## Desenvolvimento

Consulte [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md) para o plano técnico e [docs/GOOGLE_INTEGRATION.md](docs/GOOGLE_INTEGRATION.md) para a integração opcional com Google Sheets/Drive.

### Configuração local

1. Instale Node.js 20.19+ ou 22.12+.
2. Execute `npm install`.
3. Copie `.env.example` para `.env.local` e preencha as credenciais públicas do Supabase.
4. Execute `npm run dev`.

As migrations em `supabase/migrations` devem ser aplicadas ao projeto Supabase antes de usar os recursos persistidos.