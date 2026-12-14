import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { PrismaClient } from "@prisma/client";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";

const app = Fastify({ logger: true });
const prisma = new PrismaClient();
const port = Number(process.env.API_PORT ?? 3333);
const authBaseUrl = process.env.NEON_AUTH_BASE_URL;
const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!authBaseUrl || !jwksUrl) throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_JWKS_URL are required");
const jwks = createRemoteJWKSet(new URL(jwksUrl));

await app.register(cors, {
  origin: (process.env.APP_ORIGIN ?? "http://localhost:5173").split(","),
  credentials: true,
});

app.decorateRequest("userId", "");
app.addHook("preHandler", async (request, reply) => {
  if (request.url === "/health") return;
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) return reply.code(401).send({ error: "Não autenticado." });
  try {
    const { payload } = await jwtVerify(header.slice(7), jwks, { issuer: authBaseUrl });
    if (typeof payload.sub !== "string" || !payload.sub) throw new Error("Missing subject");
    request.userId = payload.sub;
  } catch {
    return reply.code(401).send({ error: "Sessão inválida ou expirada." });
  }
});

declare module "fastify" {
  interface FastifyRequest { userId: string }
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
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

app.get("/health", async () => ({ status: "ok", service: "poupae-api" }));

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
  const row = await prisma.expense.create({ data: { ...parsed.data, userId: request.userId, amountCents: BigInt(parsed.data.amountCents), dueDate: new Date(parsed.data.dueDate) } });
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
  const row = await prisma.income.create({ data: { ...parsed.data, userId: request.userId, amountCents: BigInt(parsed.data.amountCents), receivedAt: new Date(parsed.data.receivedAt) } });
  return reply.code(201).send(asIncome(row));
});

app.setErrorHandler((error, _request, reply) => {
  app.log.error(error);
  reply.code(500).send({ error: "Não foi possível concluir a operação." });
});

try {
  await app.listen({ port, host: process.env.API_HOST ?? "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  await prisma.$disconnect();
  process.exit(1);
}
