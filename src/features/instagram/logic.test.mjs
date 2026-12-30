// Teste das regras da conexão com o Instagram (sem dependências):
//   node --test src/features/instagram/logic.test.mjs
import assert from "node:assert/strict"
import { createHmac } from "node:crypto"
import { test } from "node:test"

import {
  authorizeUrl,
  connectNotice,
  deletionCode,
  NO_EXPIRY_SECONDS,
  parseAccessToken,
  parseAccountDetails,
  parseSharedAccounts,
  parseSignedRequest,
  parseTokenInfo,
  pickAccount,
  readDeletionCode,
  returnPath,
  signState,
  stateKey,
  verifyState,
} from "./logic.ts"

const key = stateKey("segredo-de-teste")
const now = Date.UTC(2026, 9, 27, 12)
const payload = {
  userId: "11111111-1111-4111-8111-111111111111",
  clientId: "22222222-2222-4222-8222-222222222222",
  origin: "portal",
  nonce: "abc",
  expiresAt: now + 60_000,
}

test("state assinado volta igual dentro da validade", () => {
  const state = signState(payload, key)
  assert.deepEqual(verifyState(state, key, now), { ok: true, payload })
})

test("state vencido é recusado", () => {
  const state = signState(payload, key)
  assert.deepEqual(verifyState(state, key, now + 60_000), { ok: false, reason: "expired", payload })
})

test("state com outra chave ou mexido é recusado", () => {
  const state = signState(payload, key)
  assert.equal(verifyState(state, stateKey("outra"), now).ok, false)
  const [body, mac] = state.split(".")
  const forged = Buffer.from(JSON.stringify({ u: payload.userId, c: "33333333-3333-4333-8333-333333333333", o: "admin", n: "abc", x: payload.expiresAt })).toString("base64url")
  assert.deepEqual(verifyState(`${forged}.${mac}`, key, now), { ok: false, reason: "signature" })
  assert.deepEqual(verifyState(`${body}`, key, now), { ok: false, reason: "malformed" })
  assert.deepEqual(verifyState("", key, now), { ok: false, reason: "malformed" })
})

test("login unificado: configuração, volta e as duas opções de conta", () => {
  const url = new URL(
    authorizeUrl({ appId: "123", configId: "456", redirectUri: "https://admin.deumboop.com.br/api/instagram/callback", state: "s" })
  )
  assert.equal(url.origin + url.pathname, "https://www.facebook.com/dialog/oauth")
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    client_id: "123",
    config_id: "456",
    redirect_uri: "https://admin.deumboop.com.br/api/instagram/callback",
    response_type: "code",
    override_default_response_type: "true",
    display: "popup",
    prompt: "login",
    state: "s",
  })
})

test("token da troca do código", () => {
  assert.equal(parseAccessToken({ access_token: "t", token_type: "bearer" }), "t")
  assert.equal(parseAccessToken({ error: { message: "x" } }), null)
  assert.equal(parseAccessToken(null), null)
})

test("debug_token: validade, permissões e só o token deste app", () => {
  const data = { app_id: "123", is_valid: true, expires_at: 0, scopes: ["instagram_basic", "instagram_basic"], user_id: "9" }
  assert.deepEqual(parseTokenInfo({ data }, "123", now), {
    userId: "9",
    expiresIn: NO_EXPIRY_SECONDS,
    permissions: ["instagram_basic"],
  })
  const inOneHour = now / 1000 + 3600
  assert.equal(parseTokenInfo({ data: { ...data, expires_at: inOneHour } }, "123", now)?.expiresIn, 3600)
  assert.equal(parseTokenInfo({ data: { ...data, expires_at: now / 1000 - 1 } }, "123", now), null)
  assert.equal(parseTokenInfo({ data: { ...data, is_valid: false } }, "123", now), null)
  assert.equal(parseTokenInfo({ data }, "outro-app", now), null)
  // A coluna do banco recebe segundos num integer do Postgres.
  assert.ok(NO_EXPIRY_SECONDS < 2 ** 31)
})

test("contas liberadas: lê as válidas e escolhe a do cliente", () => {
  const accounts = parseSharedAccounts({ data: [{ id: "1", username: "cafe.aurora" }, { id: "2", username: "Boop" }, { id: "3" }] })
  assert.deepEqual(accounts, [{ id: "1", username: "cafe.aurora" }, { id: "2", username: "Boop" }])
  assert.equal(parseSharedAccounts({ error: {} }), null)
  assert.equal(pickAccount(accounts, "@boop").id, "2")
  assert.equal(pickAccount(accounts, "outra"), "varias")
  assert.equal(pickAccount(accounts, null), "varias")
  assert.equal(pickAccount([accounts[0]], null).id, "1")
  assert.equal(pickAccount([], "boop"), "sem-conta")
})

test("nome e foto da conta", () => {
  assert.deepEqual(parseAccountDetails({ id: "1", name: " Boop ", profile_picture_url: "https://cdn/x.jpg" }), {
    name: "Boop",
    pictureUrl: "https://cdn/x.jpg",
  })
  assert.deepEqual(parseAccountDetails({ id: "1", profile_picture_url: "http://cdn/x.jpg" }), { name: null, pictureUrl: null })
})

test("avisos e volta para a tela de origem", () => {
  assert.equal(connectNotice("conectado")?.tone, "success")
  assert.equal(connectNotice("qualquer"), null)
  assert.equal(returnPath("admin", "c1", "varias"), "/clientes/c1?instagram=varias#instagram")
  assert.equal(returnPath("portal", "c1", "conectado"), "/portal/feed?instagram=conectado&cliente=c1")
})

test("signed_request da Meta: assinatura com a chave do app", () => {
  const payload = Buffer.from(JSON.stringify({ algorithm: "HMAC-SHA256", issued_at: 1, user_id: "218471" })).toString("base64url")
  const sig = createHmac("sha256", "chave-do-app").update(payload).digest("base64url")
  assert.deepEqual(parseSignedRequest(`${sig}.${payload}`, "chave-do-app"), { userId: "218471" })
  assert.equal(parseSignedRequest(`${sig}.${payload}`, "outra-chave"), null)
  const other = Buffer.from(JSON.stringify({ algorithm: "HMAC-SHA256", user_id: "999" })).toString("base64url")
  assert.equal(parseSignedRequest(`${sig}.${other}`, "chave-do-app"), null)
  assert.equal(parseSignedRequest(undefined, "chave-do-app"), null)
})

test("código da exclusão de dados é reconhecido só com a mesma chave", () => {
  const at = Date.UTC(2026, 9, 27, 15, 0, 0)
  const code = deletionCode(at, key)
  assert.match(code, /^[0-9a-z]+$/)
  assert.equal(readDeletionCode(code, key), at)
  assert.equal(readDeletionCode(code, stateKey("outra")), null)
  assert.equal(readDeletionCode(`${code.slice(0, -1)}0`=== code ? `${code.slice(0, -1)}1` : `${code.slice(0, -1)}0`, key), null)
})
