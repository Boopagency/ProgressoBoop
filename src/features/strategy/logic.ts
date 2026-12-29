import { comparePosts } from "@/features/content/logic"
import { addDaysToKey, daysBetween, formatMonthYear, isDateKey, isWithin, monthRangeOf, weekRangeOf, type DateRange } from "@/lib/dates"
import type { ContentFormat, ContentSlide, ContentStage, DateKey, Timestamp } from "@/lib/types"
import { CONTENT_FORMAT_LABEL } from "@/lib/labels"
import { foldText } from "@/lib/text"
import { isUuid } from "@/lib/utils"

/*
 * Regras da estratégia do mês: funções puras, sem React.
 *
 * - Uma estratégia por cliente e mês. Situações: rascunho → aguardando
 *   aprovação → ajuste pedido → aprovada → encerrada. Só o cliente aprova.
 * - As semanas dividem o mês inteiro (de segunda a domingo); a ponta com menos
 *   de 4 dias se junta à semana vizinha. Dá sempre 4 ou 5.
 * - A cascata: objetivo → etapas, cada uma com o seu mini sucesso → modelos
 *   (React, tela dividida, podcast…) → peças.
 * - Cada post fica numa etapa e numa semana, com o modelo e o motivo. A semana
 *   é o plano: trocar a data do post não a muda, nem pede nova aprovação.
 * - As pendências avisam, mas não impedem de enviar; só texto em branco impede.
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

/**
 * O que costuma render mais em cada etapa no Instagram, e o número que mostra
 * se rendeu. É referência de mercado (2026), não o número do cliente:
 * - Reels chegam a quase 3x mais não seguidores que carrossel:
 *   https://www.fanpagekarma.com/insights/instagram-format-reach/
 * - Carrossel tem 109% mais engajamento que Reels em quem ele alcança:
 *   https://buffer.com/resources/data-best-content-format-social-media/
 * - Stories aparecem para quem já segue e são ordenados pela chance de resposta:
 *   https://about.instagram.com/blog/announcements/instagram-ranking-explained
 * Para Chamar não há estudo público grande: vem de como os Stories funcionam.
 */
export const STAGE_FORMATS: Record<StrategyStage, { formats: ContentFormat[]; why: string; watch: string }> = {
  discover: { formats: ["reels"], why: "É o que mais chega em quem ainda não segue.", watch: "alcance de não seguidores, envios e novos seguidores" },
  trust: { formats: ["carousel", "static"], why: "Quem para e lê, salva e comenta.", watch: "salvamentos e comentários" },
  call: { formats: ["stories", "static"], why: "Chega em quem já segue e responde na hora.", watch: "respostas, visitas ao perfil e cliques no link" },
}

/** Vídeo vale como Reels e foto, como estático. */
const baseFormat = (format: ContentFormat): ContentFormat => (format === "video" ? "reels" : format === "photo" ? "static" : format)

/** O formato costuma render nesta etapa? Texto (LinkedIn) não tem etapa preferida. */
export function formatFits(format: ContentFormat, stage: StrategyStage): boolean {
  return format === "text" || STAGE_FORMATS[stage].formats.includes(baseFormat(format))
}

/** A etapa em que o formato rende mais ("Carrossel" → Confiar). */
export function bestStageFor(format: ContentFormat): StrategyStage | null {
  return STRATEGY_STAGES.find((stage) => STAGE_FORMATS[stage].formats.includes(baseFormat(format))) ?? null
}

/** Os formatos da etapa, por extenso ("Carrossel ou Estático"). */
export function stageFormatLabel(stage: StrategyStage): string {
  return STAGE_FORMATS[stage].formats.map((format) => CONTENT_FORMAT_LABEL[format]).join(" ou ")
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
  /** O modelo da peça ("React", "Tela dividida", "Podcast"). */
  strategy_model: string | null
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
  /** O mini sucesso de cada etapa. */
  discover_goal: string | null
  trust_goal: string | null
  call_goal: string | null
  /** Os modelos escolhidos para o mês. */
  models: string[]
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

/** O sinal de que a etapa funcionou ("200 envios"). */
export function stageGoal(strategy: Pick<Strategy, "discover_goal" | "trust_goal" | "call_goal">, stage: StrategyStage): string | null {
  return strategy[`${stage}_goal`]
}

const sameModel = (a: string, b: string) => foldText(a) === foldText(b)

/** Os modelos do mês: os escolhidos, na ordem, e os que só aparecem num post. */
export function strategyModels(strategy: Pick<Strategy, "models" | "posts">): string[] {
  return uniqueModels([...strategy.models, ...strategy.posts.flatMap((post) => post.strategy_model ?? [])])
}

function uniqueModels(models: readonly string[]): string[] {
  return models.filter((model, index) => models.findIndex((other) => sameModel(other, model)) === index)
}

/** As peças de uma etapa por modelo, na ordem dos modelos do mês; `null` são as que não têm modelo. */
export function stageModels(strategy: Pick<Strategy, "models" | "posts">, stage: StrategyStage): { model: string | null; posts: StrategyPost[] }[] {
  const posts = strategy.posts.filter((post) => post.strategy_stage === stage).sort(comparePosts)
  return [...strategyModels(strategy), null]
    .map((model) => ({
      model,
      posts: posts.filter((post) => (model === null ? post.strategy_model === null : post.strategy_model !== null && sameModel(post.strategy_model, model))),
    }))
    .filter((group) => group.posts.length > 0)
}

/** O que está aceso no quadro: as peças de uma semana ou as de um modelo. */
export type StrategyFocus = `week_${number}` | `model_${string}`

export function inFocus(post: StrategyPost, focus: StrategyFocus | null): boolean {
  if (focus === null) return true
  if (focus.startsWith("week_")) return post.strategy_week === Number(focus.slice(5))
  return post.strategy_model !== null && sameModel(post.strategy_model, focus.slice(6))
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
export const GOAL_MAX = 300
export const MODELS_MAX = 10

/** Modelos para começar; cada estratégia aceita outros. */
export const MODEL_SUGGESTIONS = ["React", "Tela dividida", "Podcast", "Falando para a câmera", "Bastidor", "Carrossel didático", "Antes e depois"]

export type StrategyFields = Pick<
  Strategy,
  | "objective"
  | "audience"
  | "measures"
  | "week_ideas"
  | "discover_name"
  | "trust_name"
  | "call_name"
  | "discover_goal"
  | "trust_goal"
  | "call_goal"
  | "models"
>

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const record = (raw: unknown) => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {})
const clean = (value: unknown) => (typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "")
const cleanName = (value: unknown) => clean(value).replace(/\s+/g, " ")

export function parseStrategyFields(raw: unknown, month: DateKey): Parsed<StrategyFields> {
  const input = record(raw)
  const texts = [clean(input.objective), clean(input.audience), clean(input.measures)]
  if (texts.some((text) => text.length > TEXT_MAX)) return { ok: false, error: `Cada texto tem até ${TEXT_MAX.toLocaleString("pt-BR")} letras.` }
  const ideas = Array.isArray(input.week_ideas) ? input.week_ideas : []
  const weekIdeas = monthWeeks(month).map((_, index) => clean(ideas[index]))
  if (weekIdeas.some((idea) => idea.length > IDEA_MAX)) return { ok: false, error: `A ideia da semana tem até ${IDEA_MAX} letras.` }
  const names = STRATEGY_STAGES.map((stage) => cleanName(input[`${stage}_name`]))
  if (names.some((name) => !name || name.length > NAME_MAX)) return { ok: false, error: `Dê um nome de até ${NAME_MAX} letras a cada etapa.` }
  const goals = STRATEGY_STAGES.map((stage) => clean(input[`${stage}_goal`]))
  if (goals.some((goal) => goal.length > GOAL_MAX)) return { ok: false, error: `Cada mini sucesso tem até ${GOAL_MAX} letras.` }
  const models = uniqueModels((Array.isArray(input.models) ? input.models : []).map(cleanName).filter(Boolean))
  if (models.length > MODELS_MAX || models.some((model) => model.length > NAME_MAX)) {
    return { ok: false, error: `Escolha até ${MODELS_MAX} modelos, com nomes de até ${NAME_MAX} letras.` }
  }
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
      discover_goal: goals[0] || null,
      trust_goal: goals[1] || null,
      call_goal: goals[2] || null,
      models,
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

/** Um tipo de falta e onde está cada uma (`part` é o lugar no quadro). */
export interface Pending {
  label: string
  targets: { part: StrategyPart | StrategyFocus; label: string }[]
}

/** O que ainda falta na estratégia. `unlinked`: os posts com data no mês e sem etapa. */
export function pendingItems(strategy: Strategy, unlinked: readonly StrategyPost[]): Pending[] {
  const { posts } = strategy
  const ofPosts = (list: readonly StrategyPost[]) => list.map((post) => ({ part: `post_${post.id}` as const, label: post.title }))
  const weeks = monthWeeks(strategy.month).map((_, index) => ({ part: `week_${index + 1}` as const, label: `Semana ${index + 1}`, week: index + 1 }))
  const models = strategyModels(strategy)
  const texts = (["objective", "audience", "measures"] as const).filter((part) => !strategy[part]?.trim())
  return [
    {
      label: "Texto em branco",
      targets: [
        ...texts.map((part) => ({ part, label: partLabel(strategy, part) })),
        ...weeks.filter(({ week }) => !strategy.week_ideas[week - 1]?.trim()),
      ],
    },
    { label: "Etapa sem post", targets: emptyStages(posts).map((stage) => ({ part: `stage_${stage}` as const, label: stageName(strategy, stage) })) },
    { label: "Post sem etapa", targets: ofPosts(unlinked) },
    { label: "Post sem motivo", targets: ofPosts(posts.filter((post) => !post.strategy_reason)) },
    { label: "Semana sem post", targets: weeks.filter(({ week }) => !posts.some((post) => post.strategy_week === week)) },
    // Sem nenhum modelo escolhido, a estratégia não usa modelos: não há o que cobrar.
    { label: "Post sem modelo", targets: models.length > 0 ? ofPosts(posts.filter((post) => !post.strategy_model)) : [] },
    {
      label: "Modelo sem peça",
      targets: models.filter((model) => !posts.some((post) => inFocus(post, `model_${model}`))).map((model) => ({ part: `model_${model}` as const, label: model })),
    },
  ].filter((item) => item.targets.length > 0)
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
  strategy_model: string | null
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
  const model = cleanName(input.strategy_model)
  if (model.length > NAME_MAX) return { ok: false, error: `O nome do modelo tem até ${NAME_MAX} letras.` }
  return {
    ok: true,
    value: { strategy_id: input.strategy_id, strategy_stage: stage, strategy_week: week, strategy_reason: reason || null, strategy_model: model || null },
  }
}
