# Plano de implementação Poupaê

## Fundação incluída
- React + TypeScript + Vite com interface responsiva.
- Autenticação por e-mail/senha via Supabase Auth.
- Visão mensal com receitas, despesas, saldo, pagas e pendentes.
- Cadastro de receitas e despesas; alteração de status paga/pendente.
- Migration PostgreSQL com RLS por usuário.
- Valores monetários em centavos e índice único para recorrência por período.

## Próximas etapas
1. Provisionar Supabase e aplicar a migration.
2. Completar edição, exclusão, filtros, categorias e recuperação de senha.
3. Metas e geração automática idempotente de despesas recorrentes.
4. Fechamento mensal com snapshot imutável.
5. Relatórios e exportação PDF/XLSX.
6. Testes unitários, integração, E2E e CI.

## Configuração
Crie um projeto Supabase, aplique o SQL em supabase/migrations, configure URLs de autenticação e copie Project URL e anon/publishable key para .env.local. Nunca exponha service_role no navegador. Sem variáveis Supabase, o app funciona somente em modo demonstração sem persistência.
