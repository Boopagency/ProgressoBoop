import "server-only"

import type { PostgrestError } from "@supabase/supabase-js"

import { BRIEFING_PENDING_MESSAGE } from "@/features/briefing/logic"
import {
  COMMENT_MAX,
  missingToSend,
  parsePostLink,
  parseStrategyFields,
  type PostLink,
  type StrategyFields,
  type StrategyStatus,
} from "@/features/strategy/logic"
import { isDateKey } from "@/lib/dates"
import { dbFailure } from "@/lib/supabase/errors"
import type { SupabaseServerClient } from "@/lib/supabase/server"
import type { ActionResult, DateKey } from "@/lib/types"
import { isUuid } from "@/lib/utils"

/*
 * Gravações da estratégia do mês, usadas pelas Server Actions e pelo conector
 * do Claude (mesma validação, mesmo RLS). Situação e avisos são do banco.
 */

export const NOT_FOUND = { ok: false, error: "Essa estratégia não existe mais." } as const
export const STATUS_MOVED = { ok: false, error: "A situação da estratégia mudou. Atualize a página." } as const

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

export function strategyFailure(error: PostgrestError, fallback: string): { ok: false; error: string } {
  const known = DB_ERRORS[error.message]
  return known ? { ok: false, error: known } : dbFailure(error, fallback)
}

/** Cria o rascunho do mês, com os nomes de etapa que o cliente já usava. */
export async function insertStrategy(supabase: SupabaseServerClient, clientId: string, month: DateKey): Promise<ActionResult> {
  if (!isUuid(clientId) || !isDateKey(month) || !month.endsWith("-01")) return { ok: false, error: "Escolha o cliente e o mês." }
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
  return { ok: true, data: null }
}

/** Salva os textos; devolve a situação em que ficou (pode ter voltado para aprovação). */
export async function patchStrategy(supabase: SupabaseServerClient, id: string, input: StrategyFields): Promise<ActionResult<StrategyStatus>> {
  if (!isUuid(id)) return NOT_FOUND
  const { data: current, error: readError } = await supabase.from("content_strategies").select("month, status").eq("id", id).maybeSingle()
  if (readError) return dbFailure(readError, "Não foi possível salvar a estratégia.")
  if (!current) return NOT_FOUND
  const parsed = parseStrategyFields(input, current.month)
  if (!parsed.ok) return parsed
  // Fora do rascunho o cliente está vendo: nada pode ficar em branco.
  const missing = current.status === "draft" ? null : missingToSend({ month: current.month, ...parsed.value })
  if (missing) return { ok: false, error: missing }
  const { data, error } = await supabase.from("content_strategies").update(parsed.value).eq("id", id).select("status")
  if (error) return strategyFailure(error, "Não foi possível salvar a estratégia.")
  if (!data[0]) return NOT_FOUND
  return { ok: true, data: data[0].status }
}

/** Põe o post numa etapa e numa semana (ou tira da estratégia, com `null`). */
export async function setPostLink(supabase: SupabaseServerClient, postId: string, link: PostLink | null): Promise<ActionResult> {
  if (!isUuid(postId)) return { ok: false, error: "Esse post não existe mais." }
  const parsed = link === null ? { ok: true as const, value: { strategy_id: null } } : parsePostLink(link)
  if (!parsed.ok) return parsed
  const { data, error } = await supabase.from("content_posts").update(parsed.value).eq("id", postId).select("id")
  if (error) return strategyFailure(error, "Não foi possível salvar o post.")
  if (data.length === 0) return { ok: false, error: "Esse post não existe mais." }
  return { ok: true, data: null }
}
