import "server-only"

import type { StudioStatus } from "@/features/studio/logic"

/*
 * API da Higgsfield (docs.higgsfield.ai), só no servidor. A chave fica nas
 * variáveis da Vercel: HIGGSFIELD_API_KEY_ID e HIGGSFIELD_API_KEY_SECRET.
 * Sem elas, o Studio abre e avisa que a geração não está configurada.
 */

const BASE = "https://api.higgsfield.ai"

function authorization(): string | null {
  const id = process.env.HIGGSFIELD_API_KEY_ID?.trim()
  const secret = process.env.HIGGSFIELD_API_KEY_SECRET?.trim()
  return id && secret ? `Key ${id}:${secret}` : null
}

export function higgsfieldReady(): boolean {
  return authorization() !== null
}

async function call(path: string, init: { method: "GET" | "POST"; body?: unknown; idempotencyKey?: string }): Promise<Record<string, unknown>> {
  const auth = authorization()
  if (!auth) throw new Error("A Higgsfield não está configurada (falta a chave na Vercel).")
  const response = await fetch(BASE + path, {
    method: init.method,
    headers: {
      Authorization: auth,
      Accept: "application/json",
      ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  })
  const text = await response.text()
  let json: Record<string, unknown> = {}
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {}
  } catch {}
  if (!response.ok) {
    console.error(`[higgsfield] ${response.status} ${path}: ${text.slice(0, 500)}`)
    if (response.status === 401 || response.status === 403) throw new Error("A Higgsfield recusou a chave. Confira as variáveis na Vercel.")
    if (response.status === 402) throw new Error("Sem créditos na Higgsfield.")
    if (response.status === 429) throw new Error("A fila da Higgsfield está cheia. Tente de novo em alguns minutos.")
    if (response.status === 422 || response.status === 400) throw new Error(`A Higgsfield recusou o pedido: ${detail(json) ?? "parâmetros inválidos"}.`)
    throw new Error("A Higgsfield não respondeu. Tente de novo.")
  }
  return json
}

function detail(json: Record<string, unknown>): string | null {
  const value = json.detail ?? json.error ?? json.message
  if (typeof value === "string") return value.slice(0, 300)
  if (Array.isArray(value)) return value.map((item) => (item as { msg?: string })?.msg ?? "").filter(Boolean).join("; ").slice(0, 300) || null
  return null
}

/** Põe um vídeo na fila; devolve o id do pedido. */
export async function submitVideo(endpoint: string, body: Record<string, unknown>, idempotencyKey: string): Promise<string> {
  const json = await call(endpoint, { method: "POST", body, idempotencyKey })
  if (typeof json.request_id !== "string") throw new Error("A Higgsfield não devolveu o pedido.")
  return json.request_id
}

/** Custo estimado em dólares de um pedido (ou null se a estimativa falhar). */
export async function estimateVideo(endpoint: string, body: Record<string, unknown>): Promise<number | null> {
  try {
    const json = await call(`/estimate${endpoint}`, { method: "POST", body })
    const usd = Number(json.usd)
    return Number.isFinite(usd) ? usd : null
  } catch (error) {
    console.error("[higgsfield] estimativa:", error instanceof Error ? error.message : error)
    return null
  }
}

export interface VideoStatus {
  status: StudioStatus
  url: string | null
  expiresAt: string | null
  error: string | null
}

const STATUSES: StudioStatus[] = ["queued", "in_progress", "completed", "failed", "nsfw", "canceled"]

export async function videoStatus(requestId: string): Promise<VideoStatus> {
  const json = await call(`/requests/${encodeURIComponent(requestId)}/status`, { method: "GET" })
  const status = STATUSES.includes(json.status as StudioStatus) ? (json.status as StudioStatus) : "in_progress"
  const video = json.video as { url?: unknown } | undefined
  return {
    status,
    url: typeof video?.url === "string" ? video.url : null,
    expiresAt: typeof json.expires_at === "string" ? json.expires_at : null,
    error: status === "failed" ? (detail(json) ?? "A geração falhou.") : null,
  }
}
