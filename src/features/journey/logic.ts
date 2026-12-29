import {
  isJourneyLine,
  isJourneyPhase,
  JOURNEY_LINES,
  phaseDef,
  type JourneyGroupDef,
  type JourneyLine,
  type JourneyPhase,
  type JourneyPlace,
  type JourneyStepDef,
} from "@/features/journey/catalog"
import { addBusinessDays, addDaysToKey, addMonthsToKey, daysBetween, isDateKey, monthRangeOf, toDateKey } from "@/lib/dates"
import type { DateKey, Timestamp } from "@/lib/types"

/*
 * Regras da jornada (funções puras): a rodada de cada fase, o prazo de cada
 * tarefa, o que está feito (à mão ou pelos dados do sistema), a tarefa atual,
 * o atraso, os passos do caminho e o que pede ação primeiro.
 *
 * O job dos avisos (`private.journey_pending_steps` na migration) faz a mesma
 * conta no banco; o teste `journey-sql.test.mjs` compara os dois lados.
 */

/** Feito, não se aplica ou reaberto (desfaz o feito, mesmo o automático). */
export type JourneyMarkState = "done" | "not_applicable" | "open"

export interface JourneyMark {
  step_key: string
  /** "aaaa-mm" no ongoing (o mês), "aaaa-mm-dd" nas outras fases (o começo da fase). */
  round: string
  state: JourneyMarkState
  note: string | null
  marked_by: string | null
  marked_at: Timestamp
}

/** O que os dados do sistema já dizem (ver `private.journey_facts`). */
export interface JourneyFacts {
  first_payment: DateKey | null
  portal_access: DateKey | null
  briefing_released: DateKey | null
  briefing_submitted: DateKey | null
  briefing_meeting: DateKey | null
  instagram_connected: DateKey | null
  first_post: DateKey | null
  /** Meses ("aaaa-mm") com a revisão mensal concluída. */
  monthly_reviews: string[]
  /** Meses com a estratégia já enviada ao cliente e com ela aprovada. */
  strategies_sent: string[]
  strategies_approved: string[]
  /** Fim do contrato pelas recorrências do Financeiro (todas com data de fim). */
  contract_ends_on: DateKey | null
}

export const EMPTY_FACTS: JourneyFacts = {
  first_payment: null,
  portal_access: null,
  briefing_released: null,
  briefing_submitted: null,
  briefing_meeting: null,
  instagram_connected: null,
  first_post: null,
  monthly_reviews: [],
  strategies_sent: [],
  strategies_approved: [],
  contract_ends_on: null,
}

export interface JourneyRecord {
  id: string
  client_id: string
  client_name: string
  client_active: boolean
  /** Responsável da Boop pelo cliente (quem recebe os avisos). */
  owner_id: string | null
  line: JourneyLine
  phase: JourneyPhase
  phase_started_on: DateKey
  started_on: DateKey
  /** Fim do contrato escrito pela equipe (vale mais que o do Financeiro). */
  contract_ends_on: DateKey | null
  /** A jornada terminou (saída concluída ou encerrada pela equipe). */
  ended_on: DateKey | null
  marks: JourneyMark[]
  facts: JourneyFacts
}

const DATE_FACTS = [
  "first_payment",
  "portal_access",
  "briefing_released",
  "briefing_submitted",
  "briefing_meeting",
  "instagram_connected",
  "first_post",
  "contract_ends_on",
] as const
const MONTH_FACTS = ["monthly_reviews", "strategies_sent", "strategies_approved"] as const

/** Lê o jsonb de `journey_facts` (o que faltar fica vazio). */
export function parseFacts(raw: unknown): JourneyFacts {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  const facts: JourneyFacts = { ...EMPTY_FACTS }
  for (const key of DATE_FACTS) {
    const value = source[key]
    facts[key] = isDateKey(value) ? value : null
  }
  for (const key of MONTH_FACTS) {
    const value = source[key]
    facts[key] = Array.isArray(value) ? value.filter((month): month is string => typeof month === "string" && /^\d{4}-\d{2}$/.test(month)) : []
  }
  return facts
}

const MARK_STATES = new Set(["done", "not_applicable", "open"])

/** Lê o jsonb de `team_journeys` (linhas fora do formato ficam de fora). */
export function parseJourneyRows(raw: unknown): JourneyRecord[] {
  if (!Array.isArray(raw)) return []
  const records: JourneyRecord[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const row = item as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.client_id !== "string") continue
    if (!isJourneyLine(row.line) || !isJourneyPhase(row.phase)) continue
    if (!isDateKey(row.phase_started_on) || !isDateKey(row.started_on)) continue
    const marks = Array.isArray(row.marks)
      ? row.marks.flatMap((mark): JourneyMark[] => {
          if (!mark || typeof mark !== "object") return []
          const value = mark as Record<string, unknown>
          if (typeof value.step_key !== "string" || typeof value.round !== "string" || !MARK_STATES.has(String(value.state))) return []
          return [
            {
              step_key: value.step_key,
              round: value.round,
              state: value.state as JourneyMarkState,
              note: typeof value.note === "string" ? value.note : null,
              marked_by: typeof value.marked_by === "string" ? value.marked_by : null,
              marked_at: typeof value.marked_at === "string" ? value.marked_at : new Date(0).toISOString(),
            },
          ]
        })
      : []
    records.push({
      id: row.id,
      client_id: row.client_id,
      client_name: typeof row.client_name === "string" ? row.client_name : "Cliente",
      client_active: row.client_active !== false,
      owner_id: typeof row.owner_id === "string" ? row.owner_id : null,
      line: row.line,
      phase: row.phase,
      phase_started_on: row.phase_started_on,
      started_on: row.started_on,
      contract_ends_on: isDateKey(row.contract_ends_on) ? row.contract_ends_on : null,
      ended_on: isDateKey(row.ended_on) ? row.ended_on : null,
      marks,
      facts: parseFacts(row.facts),
    })
  }
  return records
}

/* ------------------------------------------------------------------ */
/* Datas                                                               */
/* ------------------------------------------------------------------ */

export function monthOf(day: DateKey): string {
  return day.slice(0, 7)
}

/** O mês "aaaa-mm" `by` meses depois (negativo: antes). */
function shiftMonth(month: string, by: number): string {
  return monthOf(addMonthsToKey(`${month}-01`, by))
}

/** A rodada das marcações: o mês no ongoing; nas outras fases, o dia em que a fase começou. */
export function journeyRound(phase: JourneyPhase, phaseStartedOn: DateKey, today: DateKey): string {
  return phase === "ongoing" ? monthOf(today) : phaseStartedOn
}

/** O prazo-alvo da tarefa na rodada de hoje. */
export function stepDueOn({ target }: JourneyStepDef, phaseStartedOn: DateKey, today: DateKey): DateKey {
  if (target.kind === "business_days") return addBusinessDays(phaseStartedOn, target.day)
  const { start, end } = monthRangeOf(today)
  if (target.kind === "month_day") {
    const due = addDaysToKey(start, target.day - 1)
    return due < end ? due : end
  }
  // O enésimo dia útil do mês: contado a partir do último dia do mês anterior.
  return addBusinessDays(addDaysToKey(start, -1), target.day)
}

const QUARTER_MONTHS = new Set(["03", "06", "09", "12"])

/**
 * A tarefa vale nesta rodada? A trimestral só no último mês do trimestre; no
 * 1º mês do ongoing, o que venceria antes do começo da fase não conta.
 */
export function stepApplies(step: JourneyStepDef, phase: JourneyPhase, phaseStartedOn: DateKey, today: DateKey): boolean {
  if (step.quarterly && !QUARTER_MONTHS.has(today.slice(5, 7))) return false
  if (phase === "ongoing" && step.target.kind !== "business_days") {
    return stepDueOn(step, phaseStartedOn, today) >= phaseStartedOn
  }
  return true
}

/* ------------------------------------------------------------------ */
/* Tarefas                                                             */
/* ------------------------------------------------------------------ */

/** O dado que marca a tarefa sozinho: a data, `true` (sem data) ou nada. */
export function autoValue(step: JourneyStepDef, facts: JourneyFacts, round: string): DateKey | true | null {
  switch (step.auto) {
    case undefined:
      return null
    // O mês que se fecha é o anterior; o que se planeja é o seguinte.
    case "monthly_review":
      return facts.monthly_reviews.includes(shiftMonth(round, -1)) || null
    case "strategy_sent":
      return facts.strategies_sent.length > 0 || null
    case "strategy_approved":
      return facts.strategies_approved.length > 0 || null
    case "next_strategy_sent":
      return facts.strategies_sent.includes(shiftMonth(round, 1)) || null
    case "next_strategy_approved":
      return facts.strategies_approved.includes(shiftMonth(round, 1)) || null
    default:
      return facts[step.auto]
  }
}

export interface StepStatus {
  step: JourneyStepDef
  status: "done" | "not_applicable" | "pending"
  /** Quem marcou: a equipe (`manual`) ou os dados do sistema (`auto`). */
  source: "manual" | "auto" | null
  /** Quando ficou feita (ou "não se aplica"). */
  at: DateKey | null
  /** Quem da equipe marcou. */
  by: string | null
  note: string | null
  due: DateKey
  late: boolean
  /** Dias depois do prazo (0 se no prazo). */
  late_days: number
  /** Foi reaberta à mão (o automático não vale). */
  reopened: boolean
}

export function stepStatus(record: JourneyRecord, step: JourneyStepDef, round: string, today: DateKey): StepStatus {
  const due = stepDueOn(step, record.phase_started_on, today)
  const mark = record.marks.find((candidate) => candidate.step_key === step.key && candidate.round === round)
  const base = { step, due, by: null, note: null, reopened: false }
  let resolved: Pick<StepStatus, "status" | "source" | "at" | "by" | "note" | "reopened">
  if (mark && mark.state !== "open") {
    resolved = {
      status: mark.state,
      source: "manual",
      at: toDateKey(mark.marked_at),
      by: mark.marked_by,
      note: mark.note,
      reopened: false,
    }
  } else {
    const auto = mark ? null : autoValue(step, record.facts, round)
    resolved = auto
      ? { status: "done", source: "auto", at: auto === true ? null : auto, by: null, note: null, reopened: false }
      : { status: "pending", source: null, at: null, by: mark?.marked_by ?? null, note: mark?.note ?? null, reopened: Boolean(mark) }
  }
  const late = resolved.status === "pending" && due < today
  return { ...base, ...resolved, late, late_days: late ? daysBetween(due, today) : 0 }
}

/* ------------------------------------------------------------------ */
/* A jornada inteira                                                   */
/* ------------------------------------------------------------------ */

/** Pede ação primeiro: atraso, fase pronta para andar, renovação chegando; depois quem age. */
export type JourneyAttention = "late" | "ready" | "renewal" | "boop" | "client" | "idle"

const ATTENTION_ORDER: JourneyAttention[] = ["late", "ready", "renewal", "boop", "client", "idle"]

/** Antes do fim do contrato, quando a renovação começa (e o aviso sai). */
export const RENEWAL_NOTICE_DAYS = 30

/** Um passo do caminho que a tela desenha. */
export interface JourneyPathStep {
  name: string
  outcome: string
  state: "done" | "current" | "todo"
  tasks: JourneyStepDef[]
  /** As tarefas com situação e prazo; vazio nos passos de outra fase. */
  steps: StepStatus[]
}

export interface JourneyStatus {
  record: JourneyRecord
  round: string
  /** As tarefas da fase que valem nesta rodada, na ordem. */
  steps: StepStatus[]
  pending: StepStatus[]
  /** A primeira tarefa que falta. */
  current: StepStatus | null
  /** Os passos: Entrada e Onboarding são um caminho só. */
  path: JourneyPathStep[]
  /** Tudo feito ou pulado (os portões feitos). */
  complete: boolean
  contract_ends_on: DateKey | null
  /** Dias até o fim do contrato (negativo: já passou). */
  contract_days: number | null
  attention: JourneyAttention
}

export function evaluateJourney(record: JourneyRecord, today: DateKey): JourneyStatus {
  const { line, phase, phase_started_on } = record
  const def = phaseDef(line, phase)
  const round = journeyRound(phase, phase_started_on, today)
  const steps = def.steps.filter((step) => stepApplies(step, phase, phase_started_on, today)).map((step) => stepStatus(record, step, round, today))
  const pending = steps.filter((step) => step.status === "pending")
  const current = pending[0] ?? null
  const complete = pending.length === 0

  const other = (name: JourneyPhase, state: JourneyPathStep["state"]) =>
    phaseDef(line, name).groups.map((group): JourneyPathStep => ({ name: group.name, outcome: group.outcome, state, tasks: group.steps, steps: [] }))
  const own = def.groups.flatMap((group) => pathStep(group, steps, current))
  const path = phase === "entry" ? [...own, ...other("onboarding", "todo")] : phase === "onboarding" ? [...other("entry", "done"), ...own] : own

  const contractEndsOn = record.contract_ends_on ?? record.facts.contract_ends_on
  const contractDays = contractEndsOn ? daysBetween(today, contractEndsOn) : null

  let attention: JourneyAttention
  if (current?.late) attention = "late"
  else if (complete && phase !== "ongoing") attention = "ready"
  else if (phase === "ongoing" && contractDays !== null && contractDays <= RENEWAL_NOTICE_DAYS) attention = "renewal"
  else attention = current?.step.actor ?? "idle"

  return { record, round, steps, pending, current, path, complete, contract_ends_on: contractEndsOn, contract_days: contractDays, attention }
}

/** Um passo da fase atual; some se nenhuma tarefa dele vale nesta rodada. */
function pathStep(group: JourneyGroupDef, all: StepStatus[], current: StepStatus | null): JourneyPathStep[] {
  const steps = all.filter((item) => group.steps.includes(item.step))
  if (steps.length === 0) return []
  const state = steps.every((item) => item.status !== "pending") ? "done" : steps.some((item) => item === current) ? "current" : "todo"
  return [{ name: group.name, outcome: group.outcome, state, tasks: group.steps, steps }]
}

/** Pede ação primeiro; no mesmo grupo, o prazo mais antigo; no empate, o nome do cliente. */
export function sortByAttention(items: JourneyStatus[]): JourneyStatus[] {
  const order = (item: JourneyStatus) => ATTENTION_ORDER.indexOf(item.attention)
  return [...items].sort(
    (a, b) =>
      order(a) - order(b) ||
      (a.current?.due ?? "").localeCompare(b.current?.due ?? "") ||
      a.record.client_name.localeCompare(b.record.client_name, "pt-BR")
  )
}

/** Dá para pular? Portão não. */
export function canSkip(step: JourneyStepDef): boolean {
  return !step.gate
}

/** As linhas de um cliente que ainda não têm jornada. */
export function missingLines(records: Pick<JourneyRecord, "line">[]): JourneyLine[] {
  return JOURNEY_LINES.filter((line) => !records.some((record) => record.line === line))
}

export function lateLabel(count: number): string {
  return count === 1 ? "1 dia de atraso" : `${count} dias de atraso`
}

/* ------------------------------------------------------------------ */
/* Telas e links                                                       */
/* ------------------------------------------------------------------ */

/** A tela em que a jornada aparece: do contrato ao 1º post, ou todo mês (com a renovação e a saída). */
export type JourneyStage = "onboarding" | "ongoing"

export function stageOf(phase: JourneyPhase): JourneyStage {
  return phase === "entry" || phase === "onboarding" ? "onboarding" : "ongoing"
}

export function journeyHref(stage: JourneyStage, clientId: string | null): string {
  return clientId ? `/${stage}?cliente=${clientId}` : `/${stage}`
}

/** O endereço de onde a tarefa é feita, já no cliente (e no mês) certo. */
export function placeHref(place: JourneyPlace, { record, round }: Pick<JourneyStatus, "record" | "round">): string {
  const client = `/clientes/${record.client_id}`
  switch (place) {
    case "briefing":
      return `/briefing/${record.client_id}`
    case "strategy":
      return `/estrategia?cliente=${record.client_id}${record.phase === "ongoing" ? `&mes=${shiftMonth(round, 1)}` : ""}`
    case "content":
      return `/conteudo?cliente=${record.client_id}`
    case "portal":
      return `${client}?aba=conversas`
    case "documents":
      return `${client}?aba=documentos`
    case "finance":
      return `${client}?aba=financeiro`
    case "instagram":
      return `${client}?aba=conteudo`
    case "review":
      return `${client}?mes=${shiftMonth(round, -1)}`
  }
}
