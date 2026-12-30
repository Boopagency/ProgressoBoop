import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"

/*
 * Regras puras da conexão com o Instagram ("API do Instagram com login
 * unificado", Meta). Sem React e sem banco; só no servidor (node:crypto).
 * Teste: `node --test src/features/instagram/logic.test.mjs`.
 */

export const META_API_VERSION = "v27.0"
export const META_LOGIN_URL = "https://www.facebook.com/dialog/oauth"
export const META_GRAPH_URL = "https://graph.facebook.com"

/** Caminhos das rotas do OAuth (a URL de retorno é cadastrada no app da Meta). */
export const CONNECT_PATH = "/api/instagram/conectar"
export const CALLBACK_PATH = "/api/instagram/callback"
/** Avisos da Meta (cadastrados no app): desautorizar e excluir dados. */
export const DEAUTHORIZE_PATH = "/api/instagram/deauthorize"
export const DATA_DELETION_PATH = "/api/instagram/data-deletion"
/** Cookie que amarra o `state` ao navegador que começou a conexão. */
export const STATE_COOKIE = "boop_ig_state"
/** Quanto tempo a pessoa tem para autorizar na Meta e voltar. */
export const STATE_TTL_MS = 10 * 60 * 1000

/** De onde a conexão começou e para onde volta. */
export type ConnectOrigin = "admin" | "portal"

export interface StatePayload {
  /** Quem começou (auth.uid()). */
  userId: string
  clientId: string
  origin: ConnectOrigin
  /** Aleatório; o mesmo valor vai no cookie. */
  nonce: string
  /** Validade, em milissegundos desde 1970. */
  expiresAt: number
}

export type StateCheck =
  | { ok: true; payload: StatePayload }
  | { ok: false; reason: "malformed" | "signature" }
  /** Assinatura certa, mas passou da validade: o payload serve só para saber para onde voltar. */
  | { ok: false; reason: "expired"; payload: StatePayload }

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url")
}

/** Chave própria do `state`, derivada da chave secreta do app (não reusa a chave crua). */
export function stateKey(appSecret: string): Buffer {
  return createHmac("sha256", appSecret).update("boop-admin:instagram-state").digest()
}

function sign(body: string, key: Buffer): string {
  return createHmac("sha256", key).update(body).digest("base64url")
}

export function newNonce(): string {
  return randomBytes(16).toString("base64url")
}

/** `state` assinado: `<payload em base64url>.<HMAC-SHA256>`. */
export function signState(payload: StatePayload, key: Buffer): string {
  const body = base64url(
    JSON.stringify({ u: payload.userId, c: payload.clientId, o: payload.origin, n: payload.nonce, x: payload.expiresAt })
  )
  return `${body}.${sign(body, key)}`
}

/** Confere assinatura e validade do `state` que volta da Meta. */
export function verifyState(token: string, key: Buffer, now: number): StateCheck {
  const parts = token.split(".")
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: "malformed" }
  const [body, given] = parts as [string, string]
  const expected = Buffer.from(sign(body, key))
  const actual = Buffer.from(given)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false, reason: "signature" }
  }
  let raw: unknown
  try {
    raw = JSON.parse(Buffer.from(body, "base64url").toString("utf8"))
  } catch {
    return { ok: false, reason: "malformed" }
  }
  if (!raw || typeof raw !== "object") return { ok: false, reason: "malformed" }
  const { u, c, o, n, x } = raw as Record<string, unknown>
  if (
    typeof u !== "string" ||
    typeof c !== "string" ||
    (o !== "admin" && o !== "portal") ||
    typeof n !== "string" ||
    typeof x !== "number"
  ) {
    return { ok: false, reason: "malformed" }
  }
  const payload: StatePayload = { userId: u, clientId: c, origin: o, nonce: n, expiresAt: x }
  if (x <= now) return { ok: false, reason: "expired", payload }
  return { ok: true, payload }
}

/** Compara dois textos sem vazar pelo tempo (nonce do cookie, segredo dos jobs). */
export function sameText(given: string, expected: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Endereço da tela de login da Meta (Instagram ou Facebook), como a "URL de
 * login" do painel. As permissões vêm da configuração (`config_id`), não da
 * URL. `prompt=login` mostra sempre as duas opções: sem ele, quem já está no
 * Facebook segue com aquela conta.
 */
export function authorizeUrl(input: { appId: string; configId: string; redirectUri: string; state: string }): string {
  const url = new URL(META_LOGIN_URL)
  url.searchParams.set("client_id", input.appId)
  url.searchParams.set("config_id", input.configId)
  url.searchParams.set("redirect_uri", input.redirectUri)
  url.searchParams.set("response_type", "code")
  url.searchParams.set("override_default_response_type", "true")
  url.searchParams.set("display", "popup")
  url.searchParams.set("prompt", "login")
  url.searchParams.set("state", input.state)
  return url.toString()
}

/**
 * Validade gravada quando o token não vence (o padrão da configuração).
 * ponytail: 10 anos no lugar de "sem prazo", porque a coluna
 * `token_expires_at` é obrigatória; se um dia importar, vira coluna nula.
 */
export const NO_EXPIRY_SECONDS = 10 * 365 * 24 * 60 * 60

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null
const asId = (value: unknown) => (typeof value === "number" || typeof value === "string" ? String(value).slice(0, 64) : "")

/** Resposta da troca do código: só o token. A validade e as permissões vêm do debug_token. */
export function parseAccessToken(json: unknown): string | null {
  const token = asRecord(json)?.access_token
  return typeof token === "string" && token ? token : null
}

export interface TokenInfo {
  /** Id do usuário do sistema no app, o dono do token. */
  userId: string | null
  /** Segundos até vencer (NO_EXPIRY_SECONDS quando não vence). */
  expiresIn: number
  permissions: string[]
}

/** Resposta do /debug_token: token deste app e válido, com permissões e validade (`expires_at` 0 = não vence). */
export function parseTokenInfo(json: unknown, appId: string, now: number): TokenInfo | null {
  const data = asRecord(asRecord(json)?.data)
  if (!data || data.is_valid !== true || asId(data.app_id) !== appId) return null
  const expiresAt = typeof data.expires_at === "number" ? data.expires_at : 0
  const expiresIn = expiresAt === 0 ? NO_EXPIRY_SECONDS : Math.floor(expiresAt - now / 1000)
  if (expiresIn <= 0) return null
  const scopes = Array.isArray(data.scopes) ? data.scopes.filter((scope): scope is string => typeof scope === "string") : []
  return { userId: asId(data.user_id) || null, expiresIn, permissions: [...new Set(scopes)].slice(0, 20) }
}

export interface SharedAccount {
  /** Id da conta profissional, usado para publicar e ler as métricas. */
  id: string
  username: string
}

/** Contas do Instagram que a pessoa liberou para o app (/me/assigned_instagram_accounts). */
export function parseSharedAccounts(json: unknown): SharedAccount[] | null {
  const data = asRecord(json)?.data
  if (!Array.isArray(data)) return null
  return data.flatMap((item) => {
    const row = asRecord(item)
    const id = asId(row?.id)
    const username = typeof row?.username === "string" ? row.username.trim() : ""
    return id && /^[A-Za-z0-9._]{1,30}$/.test(username) ? [{ id, username }] : []
  })
}

/**
 * Qual das contas liberadas é a deste cliente: a do @ cadastrado, ou a única.
 * Várias sem o @ bater é ambíguo: não adivinha, para não publicar os posts de
 * um cliente no Instagram de outro.
 */
export function pickAccount(accounts: readonly SharedAccount[], handle: string | null): SharedAccount | "sem-conta" | "varias" {
  const wanted = handle?.trim().replace(/^@/, "").toLowerCase()
  const match = wanted ? accounts.find((account) => account.username.toLowerCase() === wanted) : undefined
  return match ?? (accounts.length > 1 ? "varias" : (accounts[0] ?? "sem-conta"))
}

export interface AccountDetails {
  name: string | null
  pictureUrl: string | null
}

/** Nome e foto da conta (GET /{ig-user-id}). */
export function parseAccountDetails(json: unknown): AccountDetails | null {
  const row = asRecord(json)
  if (!row) return null
  const picture = typeof row.profile_picture_url === "string" && row.profile_picture_url.startsWith("https://") ? row.profile_picture_url : null
  return {
    name: typeof row.name === "string" && row.name.trim() ? row.name.trim().slice(0, 120) : null,
    pictureUrl: picture && picture.length <= 2000 ? picture : null,
  }
}

/**
 * `signed_request` que a Meta manda ao desautorizar o app ou pedir exclusão
 * dos dados: `<assinatura>.<payload>` em base64url, HMAC-SHA256 do payload
 * com a chave secreta do app. Devolve o `user_id` (id da pessoa no app) ou
 * null se a assinatura não bate.
 */
export function parseSignedRequest(value: unknown, appSecret: string): { userId: string } | null {
  if (typeof value !== "string") return null
  const [encodedSig, payload, ...rest] = value.split(".")
  if (!encodedSig || !payload || rest.length > 0) return null
  const expected = createHmac("sha256", appSecret).update(payload).digest()
  const given = Buffer.from(encodedSig, "base64url")
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  let data: unknown
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
  } catch {
    return null
  }
  if (!data || typeof data !== "object") return null
  const { algorithm, user_id } = data as Record<string, unknown>
  if (typeof algorithm !== "string" || algorithm.toUpperCase() !== "HMAC-SHA256") return null
  const userId = typeof user_id === "number" || typeof user_id === "string" ? String(user_id) : ""
  return userId ? { userId: userId.slice(0, 64) } : null
}

/**
 * Código de confirmação da exclusão de dados (só letras e números): o
 * instante do pedido em base 36 e uma assinatura, para a página de status
 * reconhecer o código sem guardar nada.
 */
export function deletionCode(at: number, key: Buffer): string {
  const stamp = Math.floor(at / 1000).toString(36)
  return `${stamp}${createHmac("sha256", key).update(`deletion:${stamp}`).digest("hex").slice(0, 16)}`
}

/** Chave própria dos códigos de exclusão, derivada da chave secreta do app. */
export function deletionKey(appSecret: string): Buffer {
  return createHmac("sha256", appSecret).update("boop-admin:instagram-deletion").digest()
}

/** O instante do pedido, se o código é nosso; senão null. */
export function readDeletionCode(code: unknown, key: Buffer): number | null {
  if (typeof code !== "string" || !/^[0-9a-z]{17,30}$/.test(code)) return null
  const stamp = code.slice(0, -16)
  const expected = Buffer.from(deletionCode(parseInt(stamp, 36) * 1000, key))
  const given = Buffer.from(code)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  return parseInt(stamp, 36) * 1000
}

/** Erro da Graph API que diz que o token não vale mais (OAuthException 190). */
export function isInvalidTokenError(json: unknown): boolean {
  if (!json || typeof json !== "object") return false
  const error = (json as { error?: { code?: unknown } }).error
  return Boolean(error && error.code === 190)
}

/** Mensagem curta do erro da Meta, para guardar no banco (sem token). */
export function metaErrorMessage(json: unknown, status: number): string {
  const error = json && typeof json === "object" ? (json as { error?: unknown }).error : null
  const message =
    error && typeof error === "object" && typeof (error as { message?: unknown }).message === "string"
      ? (error as { message: string }).message
      : typeof (json as { error_message?: unknown } | null)?.error_message === "string"
        ? (json as { error_message: string }).error_message
        : `HTTP ${status}`
  return message.slice(0, 500)
}

/** Resultado da volta do OAuth, no `?instagram=` da tela. */
export const CONNECT_NOTICES = [
  "conectado",
  "cancelado",
  "sem-conta",
  "varias",
  "expirou",
  "sem-acesso",
  "nao-configurado",
  "erro",
] as const
export type ConnectNotice = (typeof CONNECT_NOTICES)[number]

const NOTICE_TEXT: Record<ConnectNotice, { tone: "success" | "error"; text: string }> = {
  conectado: { tone: "success", text: "Instagram conectado." },
  cancelado: { tone: "error", text: "A conexão foi cancelada na tela da Meta. Nada mudou." },
  "sem-conta": {
    tone: "error",
    text: "Nenhuma conta do Instagram foi liberada. Confira se ela é profissional (Empresa ou Criador de conteúdo) e se está no portfólio empresarial escolhido, e conecte de novo.",
  },
  varias: {
    tone: "error",
    text: "Mais de uma conta do Instagram foi liberada e nenhuma tem o @ deste cliente. Preencha o @ no perfil do feed do cliente, ou libere só a conta dele, e conecte de novo.",
  },
  expirou: { tone: "error", text: "A conexão demorou demais ou foi aberta em outro navegador. Tente de novo." },
  "sem-acesso": { tone: "error", text: "Você não tem acesso a esse cliente." },
  "nao-configurado": { tone: "error", text: "Integração com o Instagram não configurada." },
  erro: { tone: "error", text: "Não foi possível conectar o Instagram. Tente de novo em instantes." },
}

/** Aviso a mostrar no cartão a partir do `?instagram=`; null quando não há. */
export function connectNotice(value: unknown): { tone: "success" | "error"; text: string } | null {
  return CONNECT_NOTICES.includes(value as ConnectNotice) ? NOTICE_TEXT[value as ConnectNotice] : null
}

/** Para onde a pessoa volta depois do OAuth. */
export function returnPath(origin: ConnectOrigin, clientId: string, notice: ConnectNotice): string {
  const query = new URLSearchParams({ instagram: notice })
  if (origin === "portal") {
    query.set("cliente", clientId)
    return `/portal/feed?${query.toString()}`
  }
  return `/clientes/${clientId}?${query.toString()}#instagram`
}
