import "server-only"

import { cache } from "react"

import { requireUser } from "@/features/auth/session"
import { isMissingRelation } from "@/features/client-files/queries"
import { asSlides } from "@/features/content/queries"
import { requirePortalUser } from "@/features/portal/session"
import { STRATEGY_STAGES, type Strategy, type StrategyPost, type StrategyStatus } from "@/features/strategy/logic"
import { monthRangeOf } from "@/lib/dates"
import type { Json } from "@/lib/supabase/database.types"
import { loadError } from "@/lib/supabase/errors"
import { createClient, type SupabaseServerClient } from "@/lib/supabase/server"
import type { DateKey } from "@/lib/types"

/*
 * Leitura da estratégia do mês: a equipe (a tela e o conector do Claude, com
 * `fetch…`) pelas tabelas, com RLS, e o cliente por
 * `portal_strategies`, que nunca devolve rascunho.
 */

const POST_COLUMNS =
  "id, title, format, publish_on, publish_time, stage, cover_path, slides, strategy_stage, strategy_week, strategy_reason, strategy_model"
const STRATEGY_COLUMNS =
  "id, client_id, month, status, objective, audience, measures, week_ideas, discover_name, trust_name, call_name, discover_goal, trust_goal, call_goal, models, updated_at"

type RawPost = Omit<StrategyPost, "slides" | "visible"> & { slides: Json; visible?: boolean }
type RawStrategy = Omit<Strategy, "posts" | "reviews"> & { posts: RawPost[]; reviews: unknown }

const toPost = (row: RawPost): StrategyPost => ({ ...row, slides: asSlides(row.slides), visible: row.visible ?? true })

function toStrategy(row: RawStrategy): Strategy {
  // Os comentários vêm de jsonb; o banco confere o formato ao gravar.
  const reviews = [...(row.reviews as Strategy["reviews"])].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return { ...row, posts: row.posts.map(toPost), reviews }
}

/** A situação de cada cliente num mês (a visão geral). */
export interface StrategySummary {
  client_id: string
  status: StrategyStatus
  posts: number
  /** Etapas sem nenhum post. */
  emptyStages: number
}

/** `null` antes da migration (a tela não existe). */
export async function getMonthStrategies(month: DateKey): Promise<StrategySummary[] | null> {
  await requireUser()
  return fetchMonthStrategies(await createClient(), month)
}

export async function fetchMonthStrategies(supabase: SupabaseServerClient, month: DateKey): Promise<StrategySummary[] | null> {
  const { data, error } = await supabase
    .from("content_strategies")
    .select("client_id, status, posts:content_posts(strategy_stage)")
    .eq("month", month)
  if (error) {
    if (isMissingRelation(error)) return null
    throw loadError(error, "as estratégias")
  }
  return data.map(({ client_id, status, posts }) => ({
    client_id,
    status,
    posts: posts.length,
    emptyStages: STRATEGY_STAGES.filter((stage) => !posts.some((post) => post.strategy_stage === stage)).length,
  }))
}

export interface ClientStrategy {
  strategy: Strategy | null
  /** Posts do cliente com data no mês (ou sem data e ainda não publicados) fora de qualquer estratégia. */
  unlinked: StrategyPost[]
}

/** A estratégia de um cliente num mês, com os posts que ainda podem entrar nela. */
export async function getClientStrategy(clientId: string, month: DateKey): Promise<ClientStrategy | null> {
  await requireUser()
  return fetchClientStrategy(await createClient(), clientId, month)
}

export async function fetchClientStrategy(supabase: SupabaseServerClient, clientId: string, month: DateKey): Promise<ClientStrategy | null> {
  const { start, end } = monthRangeOf(month)
  const [strategy, posts] = await Promise.all([
    supabase
      .from("content_strategies")
      .select(
        `${STRATEGY_COLUMNS}, posts:content_posts(${POST_COLUMNS}), reviews:content_strategy_reviews(id, decision, comments, author_name, created_at)`
      )
      .eq("client_id", clientId)
      .eq("month", month)
      .maybeSingle(),
    supabase
      .from("content_posts")
      .select(POST_COLUMNS)
      .eq("client_id", clientId)
      .is("strategy_id", null)
      .or(`and(publish_on.gte.${start},publish_on.lte.${end}),and(publish_on.is.null,stage.neq.published)`)
      .order("publish_on", { nullsFirst: false })
      .limit(200),
  ])
  if (strategy.error) {
    if (isMissingRelation(strategy.error)) return null
    throw loadError(strategy.error, "a estratégia")
  }
  if (posts.error) throw loadError(posts.error, "os posts")
  return { strategy: strategy.data ? toStrategy(strategy.data) : null, unlinked: posts.data.map(toPost) }
}

/** As estratégias que o cliente vê no portal, da mais nova para a mais antiga. */
export const getPortalStrategies = cache(async (clientId: string): Promise<Strategy[]> => {
  await requirePortalUser()
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("portal_strategies", { target_client: clientId })
  if (error) {
    if (isMissingRelation(error)) return []
    throw loadError(error, "a estratégia")
  }
  return (data as unknown as RawStrategy[]).map(toStrategy)
})
