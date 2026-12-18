# Integração Google — etapa futura

O Neon PostgreSQL será a fonte primária. A integração opcional deverá criar uma planilha no Drive do próprio usuário com abas Dashboard financeiro, Receitas, Despesas, Categorias, Histórico mensal e Metas financeiras.

Requisitos antes de implementar:
- OAuth 2.0 com consentimento explícito e escopos mínimos.
- Fluxo e chamadas Google executados no backend Fastify.
- Refresh tokens criptografados no servidor e nunca enviados ao navegador ou logs.
- Sincronização manual/automática idempotente, com reconexão e tratamento de limites e falhas.
- Não iniciar sincronização até existir backend seguro para tokens e jobs.

Provisionamento futuro: criar projeto no Google Cloud Console, habilitar Drive API e Sheets API, configurar consentimento OAuth e URIs de redirecionamento do backend provisionado.
