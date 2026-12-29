import { comparePosts } from "@/features/content/logic"
import { addDaysToKey, daysBetween, formatMonthYear, isDateKey, isWithin, monthRangeOf, weekRangeOf, type DateRange } from "@/lib/dates"
import type { ContentFormat, ContentSlide, ContentStage, DateKey, Timestamp } from "@/lib/types"
import { isUuid } from "@/lib/utils"

/*
 * Regras da estratégia do mês: funções puras, sem React.
 *
 * - Uma estratégia por cliente e mês. Situações: rascunho → aguardando
 *   aprovação → ajuste pedido → aprovada → encerrada. Só o cliente aprova.
 * - As semanas dividem o mês inteiro (de segunda a domingo); a ponta com menos
 *   de 4 dias se junta à semana vizinha. Dá sempre 4 ou 5.
 * - Cada post fica numa etapa e numa semana, com o motivo. A semana é o plano:
 *   trocar a data do post não a muda, nem pede nova aprovação.
 * - Mudar o objetivo, o público ou a ideia de uma semana depois do ok volta
 *   para aprovação (o banco faz; `changesKeyParts` só avisa antes).
 */

export type StrategyStatus = "draft" | "awaiting_approval" | "changes_requested" | "approved" | "closed"

export const STRATEGY_STATUS_LABEL: Record<StrategyStatus, string> = {
  draft: "Rascunho",
  awaiting_approval: "Aguardando aprovação",
  changes_requested: "Ajuste pedido",
  approved: "Aprovada",
  closed: "Encerrada",
}

/** As três etapas fixas, na ordem do caminho. */
export const STRATEGY_STAGES = ["discover", "trust", "call"] as const
export type StrategyStage = (typeof STRATEGY_STAGES)[number]

/** O que cada etapa faz (o nome pode mudar por cliente; o papel, não). */
export const STAGE_ROLE: Record<StrategyStage, string> = {
  discover: "Quem ainda não conhece a marca chega até ela.",
  trust: "Quem já chegou entende por que confiar.",
  call: "Quem confia recebe o convite para agir.",
}

export interface StrategyPost {
  id: string
  title: string
  format: ContentFormat
  publish_on: DateKey | null
  publish_time: string | null
  stage: ContentStage
  cover_path: string | null
  slides: ContentSlide[]
  strategy_stage: StrategyStage | null
  strategy_week: number | null
  /** Por que este post existe. */
  strategy_reason: string | null
  /** No portal: o post já chegou ao cliente (dá para abrir). */
  visible: boolean
}

/** Uma parte da estratégia que recebe comentário (o banco confere os mesmos nomes). */
export type StrategyPart = "general" | "objective" | "audience" | "measures" | `week_${number}` | `stage_${StrategyStage}` | `post_${string}`

export interface StrategyComment {
  part: StrategyPart
  body: string
}

/** Uma resposta do cliente: quem, quando e os comentários. */
export interface StrategyReview {
  id: string
  decision: "approved" | "changes"
  comments: StrategyComment[]
  author_name: string
  created_at: Timestamp
}

export interface Strategy {
  id: string
  client_id: string
  /** Primeiro dia do mês. */
  month: DateKey
  status: StrategyStatus
  objective: string | null
  audience: string | null
  /** O que será medido. */
  measures: string | null
  week_ideas: string[]
  discover_name: string
  trust_name: string
  call_name: string
  updated_at: Timestamp
  posts: StrategyPost[]
  /** Da mais nova para a mais antiga. */
  reviews: StrategyReview[]
}

/* ------------------------------------------------------------------ */
/* Mês e semanas                                                       */
/* ------------------------------------------------------------------ */

/** `?mes=aaaa-mm` → primeiro dia do mês; inválido, o mês de `fallback`. */
export function parseMonth(value: unknown, fallback: DateKey): DateKey {
  const key = typeof value === "string" ? `${value}-01` : null
  return key && isDateKey(key) ? key : `${fallback.slice(0, 7)}-01`
}

/** "janeiro" (e "janeiro de 2026" fora do ano de `today`). */
export function monthName(month: DateKey, today?: DateKey): string {
  const label = formatMonthYear(month).toLocaleLowerCase("pt-BR")
  return today && today.slice(0, 4) !== month.slice(0, 4) ? label : (label.split(" de ")[0] ?? label)
}

/** A que o portal abre: a do mês pedido; senão, a que espera resposta, a do mês de hoje ou a mais nova. */
export function pickStrategy(strategies: readonly Strategy[], requested: unknown, today: DateKey): Strategy | null {
  const current = parseMonth(null, today)
  return (
    strategies.find((item) => item.month.slice(0, 7) === requested) ??
    strategies.find((item) => item.status === "awaiting_approval") ??
    strategies.find((item) => item.month === current) ??
    strategies[0] ??
    null
  )
}

const SHORTEST_WEEK = 4

export function monthWeeks(month: DateKey): DateRange[] {
  const range = monthRangeOf(month)
  const weeks: DateRange[] = []
  for (let start = range.start; start <= range.end; ) {
    const sunday = weekRangeOf(start).end
    const end = sunday < range.end ? sunday : range.end
    weeks.push({ start, end })
    start = addDaysToKey(end, 1)
  }
  const short = (week: DateRange) => daysBetween(week.start, week.end) + 1 < SHORTEST_WEEK
  const [first, second] = weeks
  if (first && second && short(first)) weeks.splice(0, 2, { start: first.start, end: second.end })
  const last = weeks.at(-1)
  const previous = weeks.at(-2)
  if (last && previous && short(last)) weeks.splice(-2, 2, { start: previous.start, end: last.end })
  return weeks
}

/** Semana (1 a 5) de uma data no mês; fora dele, null. */
export function weekOfDate(month: DateKey, date: DateKey | null): number | null {
  if (!date) return null
  const index = monthWeeks(month).findIndex((week) => isWithin(date, week))
  return index < 0 ? null : index + 1
}

/* ------------------------------------------------------------------ */
/* Etapas, posts e partes                                              */
/* ------------------------------------------------------------------ */

type StageNames = Pick<Strategy, "discover_name" | "trust_name" | "call_name">

export function stageName(names: StageNames, stage: StrategyStage): string {
  return names[`${stage}_name`]
}

/** Posts de uma etapa por semana (só as que têm post), na ordem de publicação. */
export function stageWeeks(posts: readonly StrategyPost[], stage: StrategyStage): { week: number; posts: StrategyPost[] }[] {
  const weeks = new Map<number, StrategyPost[]>()
  for (const post of posts) {
    if (post.strategy_stage !== stage || post.strategy_week === null) continue
    weeks.set(post.strategy_week, [...(weeks.get(post.strategy_week) ?? []), post])
  }
  return [...weeks].sort(([a], [b]) => a - b).map(([week, list]) => ({ week, posts: list.sort(comparePosts) }))
}

/** Etapas que ainda não têm nenhum post. */
export function emptyStages(posts: readonly StrategyPost[]): StrategyStage[] {
  return STRATEGY_STAGES.filter((stage) => !posts.some((post) => post.strategy_stage === stage))
}

/** O nome de uma parte, para os comentários ("Semana 2", "Post: Bastidores"). */
export function partLabel(strategy: Strategy, part: StrategyPart): string {
  if (part === "objective") return "Objetivo"
  if (part === "audience") return "Público"
  if (part === "measures") return "O que vamos medir"
  if (part.startsWith("week_")) return `Semana ${part.slice(5)}`
  if (part.startsWith("stage_")) return `Etapa ${stageName(strategy, part.slice(6) as StrategyStage)}`
  if (part.startsWith("post_")) {
    const post = strategy.posts.find((item) => item.id === part.slice(5))
    return post ? `Post: ${post.title}` : "Post fora da estratégia"
  }
  return "Geral"
}

/** Comentários do pedido de ajuste em aberto, por parte (vazio fora de "ajuste pedido"). */
export function openComments(strategy: Strategy): Map<StrategyPart, string[]> {
  const comments = new Map<StrategyPart, string[]>()
  const latest = strategy.reviews[0]
  if (strategy.status !== "changes_requested" || latest?.decision !== "changes") return comments
  for (const { part, body } of latest.comments) comments.set(part, [...(comments.get(part) ?? []), body])
  return comments
}

/** Quem aprovou o que está valendo e quando; null se não está aprovada. */
export function currentApproval(strategy: Strategy): StrategyReview | null {
  if (strategy.status !== "approved" && strategy.status !== "closed") return null
  return strategy.reviews.find((review) => review.decision === "approved") ?? null
}

/* ------------------------------------------------------------------ */
/* Escrever e enviar                                                   */
/* ------------------------------------------------------------------ */

export const TEXT_MAX = 2000
export const IDEA_MAX = 900
export const NAME_MAX = 40
export const REASON_MAX = 1000
export const COMMENT_MAX = 2000

export type StrategyFields = Pick<
  Strategy,
  "objective" | "audience" | "measures" | "week_ideas" | "discover_name" | "trust_name" | "call_name"
>

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const record = (raw: unknown) => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {})
const clean = (value: unknown) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "")

export function parseStrategyFields(raw: unknown, month: DateKey): Parsed<StrategyFields> {
  const input = record(raw)
  const texts = [clean(input.objective), clean(input.audience), clean(input.measures)]
  if (texts.some((text) => text.length > TEXT_MAX)) return { ok: false, error: `Cada texto tem até ${TEXT_MAX.toLocaleString("pt-BR")} letras.` }
  const ideas = Array.isArray(input.week_ideas) ? input.week_ideas : []
  const weekIdeas = monthWeeks(month).map((_, index) => clean(ideas[index]))
  if (weekIdeas.some((idea) => idea.length > IDEA_MAX)) return { ok: false, error: `A ideia da semana tem até ${IDEA_MAX} letras.` }
  const names = STRATEGY_STAGES.map((stage) => clean(input[`${stage}_name`]).replace(/\s+/g, " "))
  if (names.some((name) => !name || name.length > NAME_MAX)) return { ok: false, error: `Dê um nome de até ${NAME_MAX} letras a cada etapa.` }
  return {
    ok: true,
    value: {
      objective: texts[0] || null,
      audience: texts[1] || null,
      measures: texts[2] || null,
      week_ideas: weekIdeas,
      discover_name: names[0]!,
      trust_name: names[1]!,
      call_name: names[2]!,
    },
  }
}

/** O que falta para o cliente poder aprovar; null quando dá para enviar. */
export function missingToSend(strategy: Pick<Strategy, "month" | "objective" | "audience" | "measures" | "week_ideas">): string | null {
  const weeks = monthWeeks(strategy.month).flatMap((_, index) => (strategy.week_ideas[index]?.trim() ? [] : [index + 1]))
  const missing = [
    strategy.objective?.trim() ? null : "o objetivo",
    strategy.audience?.trim() ? null : "o público",
    strategy.measures?.trim() ? null : "o que será medido",
    weeks.length === 0 ? null : `a ideia ${weeks.length === 1 ? "da semana" : "das semanas"} ${weeks.join(", ")}`,
  ].filter(Boolean)
  return missing.length > 0 ? `Falta preencher ${missing.join(", ")}.` : null
}

/** A mudança mexe no que o cliente aprovou (objetivo, público ou a ideia de uma semana)? */
export function changesKeyParts(before: StrategyFields, after: StrategyFields): boolean {
  const key = (fields: StrategyFields) => JSON.stringify([clean(fields.objective), clean(fields.audience), fields.week_ideas.map(clean)])
  return key(before) !== key(after)
}

/** A ligação de um post, como vai para o banco. */
export interface PostLink {
  strategy_id: string
  strategy_stage: StrategyStage
  strategy_week: number
  strategy_reason: string | null
}

export function parsePostLink(raw: unknown): Parsed<PostLink> {
  const input = record(raw)
  if (!isUuid(input.strategy_id)) return { ok: false, error: "Essa estratégia não existe mais." }
  const stage = STRATEGY_STAGES.find((item) => item === input.strategy_stage)
  if (!stage) return { ok: false, error: "Escolha a etapa." }
  const week = input.strategy_week
  if (typeof week !== "number" || !Number.isInteger(week) || week < 1 || week > 5) return { ok: false, error: "Escolha a semana." }
  const reason = clean(input.strategy_reason)
  if (reason.length > REASON_MAX) return { ok: false, error: `O motivo tem até ${REASON_MAX.toLocaleString("pt-BR")} letras.` }
  return { ok: true, value: { strategy_id: input.strategy_id, strategy_stage: stage, strategy_week: week, strategy_reason: reason || null } }
}
