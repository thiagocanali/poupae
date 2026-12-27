import assert from "node:assert/strict";
import test, { before, after } from "node:test";

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:5432/poupae_test";
process.env.NEON_AUTH_BASE_URL ??= "https://auth.example.test";
process.env.NEON_AUTH_JWKS_URL ??= "https://auth.example.test/.well-known/jwks.json";
process.env.APP_ORIGIN ??= "http://localhost:5173";

const [{ getApp }, { normalizeUrl }] = await Promise.all([
  import("../dist-server/server/app.js"),
  import("../dist-server/api/index.js"),
]);

let app;

before(async () => {
  app = await getApp();
});

after(async () => {
  await app?.close();
});

test("Vercel API preserves the public health route and query string", () => {
  assert.equal(normalizeUrl("/api/health"), "/api/health");
  assert.equal(normalizeUrl("/api/health?probe=1"), "/api/health?probe=1");
});

test("Vercel API maps the root request to the health route", () => {
  assert.equal(normalizeUrl("/"), "/health");
});

test("health endpoint is public on the local and Vercel API paths", async () => {
  for (const url of ["/health", "/api/health", "/api/health?probe=1"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 200, `${url} should be public`);
    assert.deepEqual(response.json(), { status: "ok", service: "poupae-api" });
  }
});

test("expense and income endpoints still require a valid bearer token", async () => {
  for (const url of ["/api/expenses?from=2026-01-01&to=2026-12-31", "/api/incomes?from=2026-01-01&to=2026-12-31"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 401, `${url} must remain protected`);
    assert.deepEqual(response.json(), { error: "Sessão inválida ou expirada." });
  }
});
