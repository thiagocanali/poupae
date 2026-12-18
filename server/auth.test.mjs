import assert from "node:assert/strict";
import { createServer } from "node:http";
import test, { before, after } from "node:test";
import { exportJWK, generateKeyPair, SignJWT, createRemoteJWKSet } from "jose";
import { getNeonAuthIssuer, verifyBearerToken, withAuthenticatedOwner } from "./auth.mjs";

const BASE_URL = "https://auth.example.test/neondb/auth";
const ISSUER = "https://auth.example.test";
const USER_ID = "dc42fa70-09a7-4038-a3bb-f61dda854910";
let privateKey;
let otherPrivateKey;
let jwks;
let server;
let jwksUrl;
let now;

before(async () => {
  ({ privateKey: otherPrivateKey } = await generateKeyPair("RS256"));
  // The JWKS publishes only the public half of the signing key.
  const pair = await generateKeyPair("RS256");
  privateKey = pair.privateKey;
  const jwk = await exportJWK(pair.publicKey);
  jwk.kid = "poupae-test-key";
  jwk.alg = "RS256";
  jwk.use = "sig";
  server = createServer((request, response) => {
    if (request.url !== "/.well-known/jwks.json") {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    response.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  jwksUrl = `http://127.0.0.1:${address.port}/.well-known/jwks.json`;
  jwks = createRemoteJWKSet(new URL(jwksUrl));
  now = Math.floor(Date.now() / 1000);
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

async function token({ key = privateKey, issuer = ISSUER, sub = USER_ID, exp = now + 60, iat = now, nbf, includeSub = true, aud } = {}) {
  const claims = { iat, exp };
  if (nbf !== undefined) claims.nbf = nbf;
  if (includeSub) claims.sub = sub;
  if (aud !== undefined) claims.aud = aud;
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "RS256", kid: "poupae-test-key", typ: "JWT" })
    .setIssuer(issuer)
    .sign(key);
}

test("Neon Auth issuer is the URL origin; path is not part of iss", () => {
  assert.equal(getNeonAuthIssuer(BASE_URL), ISSUER);
});

test("accepts a valid Neon-style RS256 JWT without an undocumented audience claim", async () => {
  const jwt = await token();
  assert.equal(await verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER), USER_ID);
});

test("accepts Bearer scheme case-insensitively", async () => {
  const jwt = await token();
  assert.equal(await verifyBearerToken(`bearer ${jwt}`, jwks, ISSUER), USER_ID);
  assert.equal(await verifyBearerToken(`bEaReR ${jwt}`, jwks, ISSUER), USER_ID);
});

test("accepts outer whitespace and multiple spaces or tabs between scheme and token", async () => {
  const jwt = await token();
  assert.equal(await verifyBearerToken(`  Bearer  ${jwt}  `, jwks, ISSUER), USER_ID);
  assert.equal(await verifyBearerToken(`Bearer\\t\\t${jwt}`, jwks, ISSUER), USER_ID);
  assert.equal(await verifyBearerToken(` \\tbEaReR \\t ${jwt} \\t`, jwks, ISSUER), USER_ID);
});

test("rejects empty headers, missing token, other schemes, and embedded token whitespace", async () => {
  for (const header of [undefined, "", "   ", "Bearer", "Bearer ", "Bearer\\t ", "Basic abc", "Token abc"]) {
    await assert.rejects(() => verifyBearerToken(header, jwks, ISSUER), /authentication required/);
  }
  const jwt = await token();
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt} extra`, jwks, ISSUER), /authentication required/);
});

test("rejects an invalid signature", async () => {
  const jwt = await token({ key: otherPrivateKey });
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER));
});

test("rejects an incorrect issuer", async () => {
  const jwt = await token({ issuer: "https://attacker.example.test" });
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER));
});

test("rejects an expired token", async () => {
  const jwt = await token({ exp: now - 1 });
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER));
});

test("rejects a token whose nbf is in the future", async () => {
  const jwt = await token({ nbf: now + 60 });
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER));
});

test("rejects an invalid iat claim type", async () => {
  const jwt = await token({ iat: "not-a-number" });
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER));
});

test("rejects a missing sub claim", async () => {
  const jwt = await token({ includeSub: false });
  await assert.rejects(() => verifyBearerToken(`Bearer ${jwt}`, jwks, ISSUER), /missing subject/);
});

test("rejects a malformed JWT", async () => {
  await assert.rejects(() => verifyBearerToken("Bearer not.a.jwt", jwks, ISSUER));
});

test("client-supplied userId cannot override the verified JWT subject", () => {
  const clientInput = { title: "Conta de luz", amountCents: 1000, userId: "attacker-user-id" };
  const persisted = withAuthenticatedOwner(clientInput, USER_ID);
  assert.equal(persisted.userId, USER_ID);
  assert.equal(persisted.title, clientInput.title);
});
