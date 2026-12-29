"use server"

import { revalidatePath } from "next/cache"

import { requireUser } from "@/features/auth/session"
import { insertPost } from "@/features/content/mutations"
import { getPortalUser } from "@/features/portal/session"
import {
  missingToSend,
  parsePostLink,
  type PostLink,
  type StrategyComment,
  type StrategyFields,
  type StrategyStatus,
} from "@/features/strategy/logic"
import { insertStrategy, NOT_FOUND, patchStrategy, setPostLink, STATUS_MOVED, strategyFailure } from "@/features/strategy/mutations"
import { dbFailure } from "@/lib/supabase/errors"
import { createClient } from "@/lib/supabase/server"
import type { ActionResult, ContentFormat, DateKey } from "@/lib/types"
import { isUuid } from "@/lib/utils"

/*
 * Server Actions da estratégia do mês. O banco cuida das situações (só o
 * cliente aprova; mexer no que ele aprovou volta para aprovação), dos avisos
 * e da ligação do post com uma estratégia do mesmo cliente.
 */

function refresh() {
  revalidatePath("/", "layout")
}

/* ------------------------------------------------------------------ */
/* Equipe                                                              */
/* ------------------------------------------------------------------ */

/** Cria o rascunho do mês, com os nomes de etapa que o cliente já usava. */
export async function createStrategy(clientId: string, month: DateKey): Promise<ActionResult> {
  await requireUser()
  const result = await insertStrategy(await createClient(), clientId, month)
  if (result.ok) refresh()
  return result
}

/** Salva os textos; devolve a situação em que ficou (pode ter voltado para aprovação). */
export async function saveStrategy(id: string, input: StrategyFields): Promise<ActionResult<StrategyStatus>> {
  await requireUser()
  const result = await patchStrategy(await createClient(), id, input)
  if (result.ok) refresh()
  return result
}

async function moveStatus(id: string, from: StrategyStatus[], to: StrategyStatus): Promise<ActionResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("content_strategies").update({ status: to }).eq("id", id).in("status", from).select("id")
  if (error) return strategyFailure(error, "Não foi possível mudar a situação.")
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
  const result = await setPostLink(await createClient(), postId, link)
  if (result.ok) refresh()
  return result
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
  if (error) return strategyFailure(error, "Não foi possível enviar sua resposta.")
  refresh()
  return { ok: true, data: null }
}
