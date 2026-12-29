import "server-only"

import { publishLabel } from "@/features/content/logic"
import type { McpContext } from "@/features/mcp/auth"
import { bullet, count, fromClient, joinSections, readList, readRequiredText, readText, section, type Parsed } from "@/features/mcp/logic"
import { textResult, toolError, type Tool } from "@/features/mcp/protocol"
import { loadDirectory, namesOf } from "@/features/mcp/queries"
import { EDIT, READ_ONLY, enumValue, findClient, todayLine } from "@/features/mcp/tools/common"
import { findPost, POST_ARG } from "@/features/mcp/tools/content"
import {
  changesKeyParts,
  GOAL_MAX,
  IDEA_MAX,
  MODELS_MAX,
  monthName,
  monthWeeks,
  NAME_MAX,
  openComments,
  partLabel,
  pendingItems,
  REASON_MAX,
  STAGE_FORMATS,
  stageFormatLabel,
  stageGoal,
  stageModels,
  stageName,
  strategyModels,
  STRATEGY_STAGES,
  STRATEGY_STATUS_LABEL,
  TEXT_MAX,
  weekOfDate,
  type PostLink,
  type Strategy,
  type StrategyFields,
  type StrategyPost,
  type StrategyStage,
} from "@/features/strategy/logic"
import { insertStrategy, patchStrategy, setPostLink } from "@/features/strategy/mutations"
import { fetchClientStrategy, fetchMonthStrategies } from "@/features/strategy/queries"
import { formatRange, isDateKey } from "@/lib/dates"
import { CONTENT_FORMAT_LABEL, CONTENT_STAGE_LABEL } from "@/lib/labels"
import type { DateKey } from "@/lib/types"

/*
 * Estratégia do mês pelo conector: ver a cascata inteira com as pendências,
 * montar (textos, semanas, etapas com mini sucesso, modelos) e pôr cada post
 * no lugar dele. Enviar para o cliente é só na tela. As gravações passam por
 * features/strategy/mutations.ts.
 */

type Args = Record<string, unknown>

const STAGE_LABEL: Record<StrategyStage, string> = { discover: "Descobrir", trust: "Confiar", call: "Chamar" }
const NOT_READY = "Não foi possível ler a estratégia do mês."
const CLIENT_ARG = { type: "string", description: "Nome ou id do cliente." } as const
const MONTH_ARG = { type: "string", description: "Mês no formato aaaa-mm. Sem isso, o mês atual." } as const
const STAGE_ARG = { type: "string", description: "descobrir, confiar ou chamar (ou o nome que o cliente usa)." } as const

function readMonth(args: Args, fallback: DateKey): Parsed<DateKey> {
  if (args.mes === undefined || args.mes === null || args.mes === "") return { ok: true, value: `${fallback.slice(0, 7)}-01` }
  const month = `${String(args.mes).trim()}-01`
  return isDateKey(month) ? { ok: true, value: month } : { ok: false, error: `Mês inválido: use aaaa-mm (ex.: ${fallback.slice(0, 7)}).` }
}

function readStage(raw: unknown, strategy: Strategy | null): Parsed<StrategyStage> {
  const text = typeof raw === "string" ? raw.trim() : null
  const names = strategy && { discover: strategy.discover_name, trust: strategy.trust_name, call: strategy.call_name }
  const stage = enumValue(text, STRATEGY_STAGES, STAGE_LABEL) ?? (names && enumValue(text, STRATEGY_STAGES, names))
  return stage ? { ok: true, value: stage } : { ok: false, error: "Etapa inválida: use descobrir, confiar ou chamar." }
}

/** Uma lista de objetos (`semanas`, `etapas`); não veio, lista vazia. */
function readRows(args: Args, key: string): Parsed<Args[]> {
  const raw = args[key] ?? []
  if (!Array.isArray(raw) || !raw.every((row) => row !== null && typeof row === "object" && !Array.isArray(row))) {
    return { ok: false, error: `"${key}" deve ser uma lista de objetos.` }
  }
  return { ok: true, value: raw as Args[] }
}

function strategyLink(context: McpContext, clientId: string, month: DateKey): string {
  return `${context.origin}/estrategia?cliente=${clientId}&mes=${month.slice(0, 7)}`
}

/** A cascata inteira em texto, com o que falta. */
function describe(context: McpContext, clientName: string, strategy: Strategy, unlinked: StrategyPost[]): string {
  const { today } = context
  const dated = unlinked.filter((post) => post.publish_on !== null)
  const pending = strategy.status === "closed" ? [] : pendingItems(strategy, dated)
  const postLine = (post: StrategyPost) =>
    bullet(
      post.title,
      CONTENT_FORMAT_LABEL[post.format],
      post.strategy_week ? `semana ${post.strategy_week}` : null,
      publishLabel(post, today),
      CONTENT_STAGE_LABEL[post.stage],
      post.strategy_stage ? `por quê: ${post.strategy_reason ?? "(falta o motivo)"}` : null,
      `id ${post.id}`
    )
  return joinSections(
    `Estratégia de ${monthName(strategy.month, today)} · ${clientName} · ${STRATEGY_STATUS_LABEL[strategy.status]}`,
    pending.length === 0
      ? "Sem pendências."
      : section(
          count(pending.length, "pendência", "pendências"),
          pending.map((item) => bullet(item.label, item.targets.map((target) => target.label).join(", ")))
        ),
    section("Base", [
      bullet(`Objetivo: ${strategy.objective ?? "(em branco)"}`),
      bullet(`Público: ${strategy.audience ?? "(em branco)"}`),
      bullet(`O que vamos medir: ${strategy.measures ?? "(em branco)"}`),
      bullet(`Modelos: ${strategyModels(strategy).join(", ") || "(nenhum)"}`),
    ]),
    section(
      "Semanas",
      monthWeeks(strategy.month).map((week, index) => bullet(`Semana ${index + 1} (${formatRange(week)}): ${strategy.week_ideas[index] || "(em branco)"}`))
    ),
    ...STRATEGY_STAGES.map((stage) =>
      section(`Etapa ${stageName(strategy, stage)} · mini sucesso: ${stageGoal(strategy, stage) ?? "(em branco)"}`, [
        `- Costuma render mais aqui: ${stageFormatLabel(stage)}. De olho em: ${STAGE_FORMATS[stage].watch}.`,
        ...stageModels(strategy, stage).flatMap(({ model, posts }) => [`${model ?? "Sem modelo"}:`, ...posts.map(postLine)]),
        ...(strategy.posts.some((post) => post.strategy_stage === stage) ? [] : ["- nenhum post"]),
      ])
    ),
    section("Posts do mês sem etapa", dated.map(postLine)),
    section(
      "Ajustes pedidos pelo cliente",
      [...openComments(strategy)].flatMap(([part, bodies]) => bodies.map((body) => `- ${partLabel(strategy, part)}: ${fromClient(body, 500)}`))
    ),
    strategyLink(context, strategy.client_id, strategy.month)
  )
}

const viewStrategy: Tool<McpContext> = {
  name: "estrategia_do_mes",
  title: "Estratégia do mês",
  description:
    "A estratégia de um cliente no mês, do objetivo às peças: público, o que medir, ideia de cada semana, etapas com o mini sucesso, modelos (React, tela dividida, podcast…), cada post com o motivo, as pendências e os ajustes pedidos pelo cliente. Sem cliente, a situação de todos no mês.",
  inputSchema: { type: "object", properties: { cliente: CLIENT_ARG, mes: MONTH_ARG }, additionalProperties: false },
  annotations: READ_ONLY,
  async run(args, context) {
    const { supabase, today, origin } = context
    const month = readMonth(args, today)
    if (!month.ok) return toolError(month.error)
    const query = readText(args, "cliente", 120)
    if (!query.ok) return toolError(query.error)
    const directory = await loadDirectory(supabase)
    const label = monthName(month.value, today)

    if (query.value === null) {
      const all = await fetchMonthStrategies(supabase, month.value)
      if (!all) return toolError(NOT_READY)
      const names = namesOf(directory)
      const without = directory.clients.filter((client) => client.active && !all.some((item) => item.client_id === client.id))
      return textResult(
        joinSections(
          todayLine(context),
          section(
            `Estratégias de ${label}`,
            all.map((item) =>
              bullet(
                names.client(item.client_id),
                STRATEGY_STATUS_LABEL[item.status],
                count(item.posts, "post", "posts"),
                item.emptyStages > 0 ? count(item.emptyStages, "etapa sem post", "etapas sem post") : null
              )
            )
          ),
          section("Sem estratégia neste mês", without.map((client) => bullet(client.name))),
          `${origin}/estrategia?mes=${month.value.slice(0, 7)}`
        )
      )
    }

    const client = findClient(directory, query.value)
    if (!client.ok) return toolError(client.error)
    const found = await fetchClientStrategy(supabase, client.value.id, month.value)
    if (!found) return toolError(NOT_READY)
    if (!found.strategy) return textResult(`${client.value.name} ainda não tem a estratégia de ${label}. Para começar, use salvar_estrategia.`)
    return textResult(describe(context, client.value.name, found.strategy, found.unlinked))
  },
}

/** O que veio nos argumentos, por cima do que já está salvo. */
function mergeFields(args: Args, strategy: Strategy): Parsed<StrategyFields> {
  const fields: StrategyFields = { ...strategy, week_ideas: monthWeeks(strategy.month).map((_, index) => strategy.week_ideas[index] ?? "") }
  for (const [arg, key] of [["objetivo", "objective"], ["publico", "audience"], ["medir", "measures"]] as const) {
    if (!(arg in args)) continue
    const text = readText(args, arg, TEXT_MAX)
    if (!text.ok) return text
    fields[key] = text.value
  }

  const weeks = readRows(args, "semanas")
  if (!weeks.ok) return weeks
  for (const row of weeks.value) {
    const index = Number(row.semana) - 1
    if (!(index in fields.week_ideas)) return { ok: false, error: `Semana inválida: ${monthName(strategy.month)} tem ${fields.week_ideas.length} semanas.` }
    const idea = readText(row, "ideia", IDEA_MAX)
    if (!idea.ok) return idea
    fields.week_ideas[index] = idea.value ?? ""
  }

  const stages = readRows(args, "etapas")
  if (!stages.ok) return stages
  for (const row of stages.value) {
    const stage = readStage(row.etapa, strategy)
    if (!stage.ok) return stage
    const name = readText(row, "nome", NAME_MAX)
    if (!name.ok) return name
    if (name.value) fields[`${stage.value}_name`] = name.value
    if ("mini_sucesso" in row) {
      const goal = readText(row, "mini_sucesso", GOAL_MAX)
      if (!goal.ok) return goal
      fields[`${stage.value}_goal`] = goal.value
    }
  }

  if ("modelos" in args) {
    const models = readList(args, "modelos")
    if (!models.ok) return models
    fields.models = models.value
  }
  return { ok: true, value: fields }
}

const saveStrategy: Tool<McpContext> = {
  name: "salvar_estrategia",
  title: "Salvar estratégia do mês",
  description:
    "Cria (se ainda não existe) ou edita a estratégia de um cliente no mês. Muda só o que vier. Não envia para o cliente: isso é na tela. Se ela já saiu do rascunho, o cliente vê a mudança na hora; se já foi aprovada, mudar objetivo, público ou ideia da semana volta para a aprovação dele.",
  inputSchema: {
    type: "object",
    properties: {
      cliente: CLIENT_ARG,
      mes: MONTH_ARG,
      objetivo: { type: "string", description: "O que o mês precisa conseguir." },
      publico: { type: "string", description: "Com quem a gente fala." },
      medir: { type: "string", description: "Como saber se deu certo." },
      semanas: {
        type: "array",
        description: "A ideia de cada semana, só das que mudam.",
        items: {
          type: "object",
          properties: { semana: { type: "integer", description: "Número da semana no mês, a partir de 1." }, ideia: { type: "string" } },
          required: ["semana", "ideia"],
        },
      },
      etapas: {
        type: "array",
        description: "Nome e mini sucesso (o sinal de que a etapa funcionou, ex.: 200 envios) das etapas que mudam.",
        items: {
          type: "object",
          properties: { etapa: STAGE_ARG, nome: { type: "string" }, mini_sucesso: { type: "string" } },
          required: ["etapa"],
        },
      },
      modelos: {
        type: "array",
        items: { type: "string" },
        description: `Os modelos do mês (React, Tela dividida, Podcast…), até ${MODELS_MAX}. Substitui a lista inteira.`,
      },
      confirmar: { type: "boolean", description: "Só para estratégia já aprovada: true aceita que ela volte para a aprovação do cliente." },
    },
    required: ["cliente"],
    additionalProperties: false,
  },
  annotations: EDIT,
  async run(args, context) {
    const { supabase, today } = context
    const month = readMonth(args, today)
    if (!month.ok) return toolError(month.error)
    const query = readRequiredText(args, "cliente", 120)
    if (!query.ok) return toolError(query.error)
    const client = findClient(await loadDirectory(supabase), query.value)
    if (!client.ok) return toolError(client.error)
    const load = () => fetchClientStrategy(supabase, client.value.id, month.value)

    let current = await load()
    if (!current) return toolError(NOT_READY)
    if (!current.strategy) {
      const created = await insertStrategy(supabase, client.value.id, month.value)
      if (!created.ok) return toolError(created.error)
      current = await load()
    }
    const strategy = current?.strategy
    if (!strategy) return toolError(NOT_READY)

    const fields = mergeFields(args, strategy)
    if (!fields.ok) return toolError(fields.error)
    if (strategy.status === "approved" && changesKeyParts(strategy, fields.value) && args.confirmar !== true) {
      return textResult(
        `Nada foi salvo. ${client.value.name} já aprovou esta estratégia: mudar objetivo, público ou ideia da semana manda ela de volta para a aprovação do cliente, com aviso. Confirme com a pessoa e, se ela quiser, chame de novo com confirmar: true.`
      )
    }
    const saved = await patchStrategy(supabase, strategy.id, fields.value)
    if (!saved.ok) return toolError(saved.error)
    const after = await load()
    return after?.strategy
      ? textResult(`Estratégia salva.\n\n${describe(context, client.value.name, after.strategy, after.unlinked)}`)
      : textResult(`Estratégia salva.\n${strategyLink(context, client.value.id, month.value)}`)
  },
}

const linkPost: Tool<McpContext> = {
  name: "post_na_estrategia",
  title: "Post na estratégia",
  description:
    "Põe um post que já existe na estratégia do mês do cliente dele (etapa, semana, modelo e por que ele existe), muda o que já está lá ou tira de lá. Para post novo, crie antes com criar_post. O motivo é o texto que o cliente mais lê: diga o papel do post no objetivo do mês.",
  inputSchema: {
    type: "object",
    properties: {
      post: POST_ARG,
      mes: { ...MONTH_ARG, description: "Mês da estratégia (aaaa-mm). Sem isso, o mês da data do post ou o atual." },
      etapa: STAGE_ARG,
      semana: { type: "integer", description: "Número da semana no mês, a partir de 1. Sem isso, a da data do post." },
      modelo: { type: "string", description: "React, Tela dividida, Podcast… Vazio tira o modelo." },
      motivo: { type: "string", description: "Por que este post existe." },
      tirar: { type: "boolean", description: "true tira o post da estratégia (o post continua existindo)." },
    },
    required: ["post"],
    additionalProperties: false,
  },
  annotations: EDIT,
  async run(args, context) {
    const { supabase, today } = context
    const query = readRequiredText(args, "post", 200)
    if (!query.ok) return toolError(query.error)
    const found = await findPost(context, query.value)
    if (!found.ok) return toolError(found.error)
    const post = found.value
    if (args.tirar === true) {
      const removed = await setPostLink(supabase, post.id, null)
      return removed.ok ? textResult(`"${post.title}" saiu da estratégia. O post continua existindo.`) : toolError(removed.error)
    }

    const month = readMonth(args, post.publish_on ?? today)
    if (!month.ok) return toolError(month.error)
    const label = monthName(month.value, today)
    const current = await fetchClientStrategy(supabase, post.client_id, month.value)
    if (!current) return toolError(NOT_READY)
    const { strategy } = current
    if (!strategy) return toolError(`O cliente deste post ainda não tem a estratégia de ${label}. Crie antes com salvar_estrategia.`)

    const linked = strategy.posts.find((item) => item.id === post.id)
    const stage: Parsed<StrategyStage> =
      "etapa" in args || !linked?.strategy_stage ? readStage(args.etapa, strategy) : { ok: true, value: linked.strategy_stage }
    if (!stage.ok) return toolError(stage.error)
    const week = "semana" in args ? Number(args.semana) : (linked?.strategy_week ?? weekOfDate(strategy.month, post.publish_on) ?? 0)
    if (!Number.isInteger(week) || week < 1 || week > monthWeeks(strategy.month).length) {
      return toolError(`Diga a semana: ${label} tem ${monthWeeks(strategy.month).length}.`)
    }
    const model = readText(args, "modelo", NAME_MAX)
    if (!model.ok) return toolError(model.error)
    const reason = readText(args, "motivo", REASON_MAX)
    if (!reason.ok) return toolError(reason.error)

    const link: PostLink = {
      strategy_id: strategy.id,
      strategy_stage: stage.value,
      strategy_week: week,
      strategy_model: "modelo" in args ? model.value : (linked?.strategy_model ?? null),
      strategy_reason: "motivo" in args ? reason.value : (linked?.strategy_reason ?? null),
    }
    const saved = await setPostLink(supabase, post.id, link)
    if (!saved.ok) return toolError(saved.error)
    return textResult(
      [
        `"${post.title}" está na estratégia de ${label}: ${[stageName(strategy, stage.value), `semana ${week}`, link.strategy_model].filter(Boolean).join(" · ")}.`,
        link.strategy_reason ? `Por quê: ${link.strategy_reason}` : "Falta dizer por que ele existe (motivo).",
        strategyLink(context, post.client_id, strategy.month),
      ].join("\n")
    )
  },
}

export const STRATEGY_TOOLS = [viewStrategy, saveStrategy, linkPost]
