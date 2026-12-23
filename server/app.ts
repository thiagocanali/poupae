import { config as loadEnv } from "dotenv";
loadEnv({ path: [".env.development.local", ".env"] });
import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { PrismaClient } from "@prisma/client";
import { createRemoteJWKSet } from "jose";
import { getNeonAuthIssuer, verifyBearerToken, withAuthenticatedOwner } from "./auth.mjs";
import { z } from "zod";

const prisma = new PrismaClient();

function allowedOrigins() {
  const origins = new Set(
    (process.env.APP_ORIGIN ?? "http://localhost:5173").split(",").map((origin) => origin.trim()).filter(Boolean),
  );
  for (const url of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (url) origins.add(`https://${url}`);
  }
  return [...origins];
}

const dateSchema = z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/);
const moneySchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const expenseInput = z.object({
  title: z.string().trim().min(1).max(160),
  amountCents: moneySchema,
  category: z.string().trim().min(1).max(80),
  dueDate: dateSchema,
  recurring: z.boolean().default(false),
});
const incomeInput = z.object({
  title: z.string().trim().min(1).max(160),
  amountCents: moneySchema,
  receivedAt: dateSchema,
});
const rangeSchema = z.object({ from: dateSchema, to: dateSchema });

function asExpense(row: { id: string; title: string; amountCents: bigint; category: string; dueDate: Date; status: string; paidAt: Date | null; recurring: boolean }) {
  return { id: row.id, title: row.title, amount_cents: Number(row.amountCents), category: row.category, due_date: row.dueDate.toISOString().slice(0, 10), status: row.status, paid_at: row.paidAt?.toISOString().slice(0, 10) ?? null, recurring: row.recurring };
}
function asIncome(row: { id: string; title: string; amountCents: bigint; receivedAt: Date }) {
  return { id: row.id, title: row.title, amount_cents: Number(row.amountCents), received_at: row.receivedAt.toISOString().slice(0, 10) };
}

declare module "fastify" {
  interface FastifyRequest { userId: string }
}

async function createApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  const authBaseUrl = process.env.NEON_AUTH_BASE_URL;
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  if (!authBaseUrl || !jwksUrl) throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_JWKS_URL are required");
  const jwks = createRemoteJWKSet(new URL(jwksUrl));
  const authIssuer = getNeonAuthIssuer(authBaseUrl);

  await app.register(cors, {
    origin: allowedOrigins(),
    credentials: true,
  });

  app.decorateRequest("userId", "");
  app.addHook("preHandler", async (request, reply) => {
    const pathname = request.url.split("?")[0];
    if (pathname === "/health" || pathname === "/api/health") return;
    try {
      request.userId = await verifyBearerToken(request.headers.authorization, jwks, authIssuer);
    } catch {
      return reply.code(401).send({ error: "Sessão inválida ou expirada." });
    }
  });

  const healthHandler = async () => ({ status: "ok", service: "poupae-api" });
  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  app.get("/api/expenses", async (request, reply) => {
    const parsed = rangeSchema.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: "Informe o período no formato AAAA-MM-DD." });
    const rows = await prisma.expense.findMany({
      where: { userId: request.userId, dueDate: { gte: new Date(parsed.data.from), lte: new Date(parsed.data.to) } },
      orderBy: { dueDate: "asc" },
    });
    return rows.map(asExpense);
  });

  app.post("/api/expenses", async (request, reply) => {
    const parsed = expenseInput.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Dados da despesa inválidos." });
    const row = await prisma.expense.create({ data: withAuthenticatedOwner({ ...parsed.data, amountCents: BigInt(parsed.data.amountCents), dueDate: new Date(parsed.data.dueDate) }, request.userId) });
    return reply.code(201).send(asExpense(row));
  });

  app.patch("/api/expenses/:id/status", async (request, reply) => {
    const params = z.object({ id: z.string().min(1) }).safeParse(request.params);
    const body = z.object({ status: z.enum(["paid", "pending"]) }).safeParse(request.body);
    if (!params.success || !body.success) return reply.code(400).send({ error: "Atualização inválida." });
    const existing = await prisma.expense.findFirst({ where: { id: params.data.id, userId: request.userId } });
    if (!existing) return reply.code(404).send({ error: "Despesa não encontrada." });
    const row = await prisma.expense.update({
      where: { id: existing.id },
      data: { status: body.data.status, paidAt: body.data.status === "paid" ? new Date(new Date().toISOString().slice(0, 10)) : null },
    });
    return asExpense(row);
  });

  app.get("/api/incomes", async (request, reply) => {
    const parsed = rangeSchema.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: "Informe o período no formato AAAA-MM-DD." });
    const rows = await prisma.income.findMany({
      where: { userId: request.userId, receivedAt: { gte: new Date(parsed.data.from), lte: new Date(parsed.data.to) } },
      orderBy: { receivedAt: "asc" },
    });
    return rows.map(asIncome);
  });

  app.post("/api/incomes", async (request, reply) => {
    const parsed = incomeInput.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Dados da receita inválidos." });
    const row = await prisma.income.create({ data: withAuthenticatedOwner({ ...parsed.data, amountCents: BigInt(parsed.data.amountCents), receivedAt: new Date(parsed.data.receivedAt) }, request.userId) });
    return reply.code(201).send(asIncome(row));
  });

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    reply.code(500).send({ error: "Não foi possível concluir a operação." });
  });

  await app.ready();
  return app;
}

let appPromise: Promise<FastifyInstance> | undefined;

export function getApp(): Promise<FastifyInstance> {
  appPromise ??= createApp();
  return appPromise;
}
