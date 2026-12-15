import { authClient } from "./auth";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!authClient) throw new Error("Configure o Neon Auth para continuar.");

  // @neon/auth 0.8.2 injects the signed JWT into session.token after auth
  // responses; this is also the source used by the SDK's internal getJWTToken().
  const { data, error } = await authClient.getSession();
  const token = data?.session?.token;
  if (error || !token) throw new Error("Sua sessão expirou. Entre novamente.");

  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? "Não foi possível concluir a operação.");
  return payload as T;
}

export type Expense = { id: string; title: string; amount_cents: number; category: string; due_date: string; status: "paid" | "pending"; paid_at: string | null; recurring: boolean };
export type Income = { id: string; title: string; amount_cents: number; received_at: string };

export const api = {
  expenses: (from: string, to: string) => request<Expense[]>(`/api/expenses?from=${from}&to=${to}`),
  incomes: (from: string, to: string) => request<Income[]>(`/api/incomes?from=${from}&to=${to}`),
  createExpense: (body: { title: string; amountCents: number; category: string; dueDate: string; recurring: boolean }) => request<Expense>("/api/expenses", { method: "POST", body: JSON.stringify(body) }),
  createIncome: (body: { title: string; amountCents: number; receivedAt: string }) => request<Income>("/api/incomes", { method: "POST", body: JSON.stringify(body) }),
  setExpenseStatus: (id: string, status: "paid" | "pending") => request<Expense>(`/api/expenses/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
};
