"use server"

import type { PostgrestError } from "@supabase/supabase-js"
import { revalidatePath } from "next/cache"

import { requireUser } from "@/features/auth/session"
import { BRIEFING_PENDING_MESSAGE } from "@/features/briefing/logic"
import { insertPost } from "@/features/content/mutations"
import { getPortalUser } from "@/features/portal/session"
import {
  COMMENT_MAX,
  missingToSend,
  parsePostLink,
  parseStrategyFields,
  type PostLink,
  type StrategyComment,
  type StrategyFields,
  type StrategyStatus,
} from "@/features/strategy/logic"
import { isDateKey } from "@/lib/dates"
import { dbFailure } from "@/lib/supabase/errors"
import { createClient } from "@/lib/supabase/server"
import type { ActionResult, ContentFormat, DateKey } from "@/lib/types"
import { isUuid } from "@/lib/utils"

/*
 * Server Actions da estratégia do mês. O banco cuida das situações (só o
 * cliente aprova; mexer no que ele aprovou volta para aprovação), dos avisos
 * e da ligação do post com uma estratégia do mesmo cliente.
 */

const NOT_FOUND = { ok: false, error: "Essa estratégia não existe mais." } as const
const STATUS_MOVED = { ok: false, error: "A situação da estratégia mudou. Atualize a página." } as const

/** Erros das funções e dos triggers (a mensagem do banco é o código). */
const DB_ERRORS: Partial<Record<string, string>> = {
  strategy_not_found: NOT_FOUND.error,
  strategy_closed: "Essa estratégia foi encerrada. Reabra para mudar.",
  invalid_status: STATUS_MOVED.error,
  not_awaiting_approval: "Essa estratégia já foi respondida. Atualize a página.",
  strategy_changed: "A equipe mudou a estratégia agora há pouco. Atualize a página e confira antes de responder.",
  note_required: "Conte o que precisa mudar.",
  invalid_comments: `Confira os comentários: cada um tem até ${COMMENT_MAX.toLocaleString("pt-BR")} letras.`,
  briefing_pending: BRIEFING_PENDING_MESSAGE,
}

function failure(error: PostgrestError, fallback: string): { ok: false; error: string } {
  const known = DB_ERRORS[error.message]
  return known ? { ok: false, error: known } : dbFailure(error, fallback)
}

function refresh() {
  revalidatePath("/", "layout")
}

/* ------------------------------------------------------------------ */
/* Equipe                                                              */
/* ------------------------------------------------------------------ */

/** Cria o rascunho do mês, com os nomes de etapa que o cliente já usava. */
export async function createStrategy(clientId: string, month: DateKey): Promise<ActionResult> {
  await requireUser()
  if (!isUuid(clientId) || !isDateKey(month) || !month.endsWith("-01")) return { ok: false, error: "Escolha o cliente e o mês." }
  const supabase = await createClient()
  const { data: previous, error: readError } = await supabase
    .from("content_strategies")
    .select("discover_name, trust_name, call_name")
    .eq("client_id", clientId)
    .order("month", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (readError) return dbFailure(readError, "Não foi possível criar a estratégia.")
  const { error } = await supabase.from("content_strategies").insert({ client_id: clientId, month, ...previous })
  // 23505: alguém criou a deste mês agora há pouco; é ela que a tela vai mostrar.
  if (error && error.code !== "23505") return dbFailure(error, "Não foi possível criar a estratégia.")
  refresh()
  return { ok: true, data: null }
}

/** Salva os textos; devolve a situação em que ficou (pode ter voltado para aprovação). */
export async function saveStrategy(id: string, input: StrategyFields): Promise<ActionResult<StrategyStatus>> {
  await requireUser()
  if (!isUuid(id)) return NOT_FOUND
  const supabase = await createClient()
  const { data: current, error: readError } = await supabase.from("content_strategies").select("month, status").eq("id", id).maybeSingle()
  if (readError) return dbFailure(readError, "Não foi possível salvar a estratégia.")
  if (!current) return NOT_FOUND
  const parsed = parseStrategyFields(input, current.month)
  if (!parsed.ok) return parsed
  // Fora do rascunho o cliente está vendo: nada pode ficar em branco.
  const missing = current.status === "draft" ? null : missingToSend({ month: current.month, ...parsed.value })
  if (missing) return { ok: false, error: missing }
  const { data, error } = await supabase.from("content_strategies").update(parsed.value).eq("id", id).select("status")
  if (error) return failure(error, "Não foi possível salvar a estratégia.")
  if (!data[0]) return NOT_FOUND
  refresh()
  return { ok: true, data: data[0].status }
}

async function moveStatus(id: string, from: StrategyStatus[], to: StrategyStatus): Promise<ActionResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("content_strategies").update({ status: to }).eq("id", id).in("status", from).select("id")
  if (error) return failure(error, "Não foi possível mudar a situação.")
  if (data.length === 0) return STATUS_MOVED
  refresh()
  return { ok: true, data: null }
}

/** Envia (ou reenvia, depois do ajuste) para o cliente aprovar. */
export async function sendStrategy(id: string): Promise<ActionResult> {
  await requireUser()
  if (!isUuid(id)) return NOT_FOUND
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("content_strategies")
    .select("month, objective, audience, measures, week_ideas")
    .eq("id", id)
    .maybeSingle()
  if (error) return dbFailure(error, "Não foi possível enviar a estratégia.")
  if (!data) return NOT_FOUND
  const missing = missingToSend(data)
  if (missing) return { ok: false, error: missing }
  return moveStatus(id, ["draft", "changes_requested"], "awaiting_approval")
}

export async function closeStrategy(id: string): Promise<ActionResult> {
  await requireUser()
  return isUuid(id) ? moveStatus(id, ["approved"], "closed") : NOT_FOUND
}

export async function reopenStrategy(id: string): Promise<ActionResult> {
  await requireUser()
  return isUuid(id) ? moveStatus(id, ["closed"], "approved") : NOT_FOUND
}

/** Põe o post numa etapa e numa semana (ou tira da estratégia, com `null`). */
export async function linkPost(postId: string, link: PostLink | null): Promise<ActionResult> {
  await requireUser()
  if (!isUuid(postId)) return { ok: false, error: "Esse post não existe mais." }
  const parsed = link === null ? { ok: true as const, value: { strategy_id: null } } : parsePostLink(link)
  if (!parsed.ok) return parsed
  const supabase = await createClient()
  const { data, error } = await supabase.from("content_posts").update(parsed.value).eq("id", postId).select("id")
  if (error) return failure(error, "Não foi possível salvar o post.")
  if (data.length === 0) return { ok: false, error: "Esse post não existe mais." }
  refresh()
  return { ok: true, data: null }
}

/** Post novo, já na etapa e na semana. */
export async function createLinkedPost(
  post: { client_id: string; title: string; format: ContentFormat; publish_on: DateKey | null },
  link: PostLink
): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = parsePostLink(link)
  if (!parsed.ok) return parsed
  const { client_id, title, format, publish_on } = post
  const result = await insertPost(await createClient(), { client_id, title, format, publish_on, owner_id: user.id }, parsed.value)
  if (!result.ok) return result
  refresh()
  return { ok: true, data: null }
}

/* ------------------------------------------------------------------ */
/* Cliente (portal)                                                    */
/* ------------------------------------------------------------------ */

/** Aprovar ou pedir ajuste. `seen` é o `updated_at` da estratégia que estava na tela. */
export async function reviewStrategy(
  id: string,
  input: { decision: "approve" | "changes"; seen: string; comments: StrategyComment[] }
): Promise<ActionResult> {
  if (!(await getPortalUser())) return { ok: false, error: "Sua sessão terminou. Entre de novo." }
  if (!isUuid(id)) return NOT_FOUND
  const comments = Array.isArray(input.comments) ? input.comments.map(({ part, body }) => ({ part: String(part), body: String(body) })) : []
  const supabase = await createClient()
  const { error } = await supabase.rpc("portal_review_strategy", {
    target_strategy: id,
    decision: input.decision,
    seen: input.seen,
    comments,
  })
  if (error) return failure(error, "Não foi possível enviar sua resposta.")
  refresh()
  return { ok: true, data: null }
}
