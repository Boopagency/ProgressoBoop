// Regras da jornada (logic.ts e catalog.ts). Roda com:
//   node --test src/features/journey/logic.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"

import { load } from "../finance/test-setup.mjs"

const catalog = await load("@/features/journey/catalog")
const logic = await load("@/features/journey/logic")

const journey = (patch = {}) => ({
  id: "j1",
  client_id: "c1",
  client_name: "Alfa",
  client_active: true,
  owner_id: null,
  line: "social",
  phase: "entry",
  phase_started_on: "2026-11-02",
  started_on: "2026-11-02",
  contract_ends_on: null,
  ended_on: null,
  marks: [],
  facts: logic.parseFacts({}),
  ...patch,
})

const mark = (step_key, round, state = "done", marked_at = "2026-11-03T12:00:00Z") => ({
  step_key,
  round,
  state,
  note: null,
  marked_by: "p1",
  marked_at,
})

test("as chaves das etapas são únicas em cada linha e os portões não dá para pular", () => {
  for (const [line, phases] of Object.entries(catalog.JOURNEY_CATALOG)) {
    const keys = phases.flatMap((phase) => phase.steps.map((step) => step.key))
    assert.equal(new Set(keys).size, keys.length, line)
    for (const phase of phases) for (const step of phase.steps) assert.equal(logic.canSkip(step), !step.gate)
  }
  assert.equal(catalog.findStep("traffic", "instagram_connected"), null)
  assert.equal(catalog.findStep("social", "first_post").phase, "onboarding")
  // O processo é curto de propósito: 17 tarefas até o 1º post e 6 por mês (mais a do trimestre).
  const count = (phase) => catalog.phaseDef("social", phase).steps.length
  assert.deepEqual([count("entry") + count("onboarding"), count("ongoing")], [17, 7])
})

test("o serviço vendido escolhe a linha da jornada", () => {
  assert.equal(catalog.lineForService("Tráfego pago"), "traffic")
  assert.equal(catalog.lineForService("Social media"), "social")
  assert.equal(catalog.lineForService(null), "social")
  assert.equal(catalog.lineForService("Site"), null)
})

test("parseFacts lê só o que está no formato", () => {
  const facts = logic.parseFacts({ first_payment: "2026-11-02", monthly_reviews: ["2026-10", "x"], strategies_sent: "2026-10", first_post: 3 })
  assert.equal(facts.first_payment, "2026-11-02")
  assert.deepEqual(facts.monthly_reviews, ["2026-10"])
  assert.deepEqual(facts.strategies_sent, [])
  assert.equal(facts.first_post, null)
})

test("prazos: dias úteis desde a fase, dia do mês e enésimo dia útil", () => {
  const due = (key, start, today, line = "social") => logic.stepDueOn(catalog.findStep(line, key).step, start, today)
  assert.equal(due("contract_signed", "2026-11-06", "2026-11-09"), "2026-11-10")
  assert.equal(due("first_post", "2026-11-02", "2026-11-09"), "2026-11-23")
  assert.equal(due("all_scheduled", "2026-01-01", "2026-02-10"), "2026-02-18")
  assert.equal(due("weekly_optimization", "2026-01-01", "2026-02-10", "traffic"), "2026-02-28")
  // 10º dia útil de novembro de 2026.
  assert.equal(due("monthly_report", "2026-01-01", "2026-11-09", "traffic"), "2026-11-13")
})

test("o automático marca, a marcação à mão vale mais e 'reabrir' desliga o automático", () => {
  const facts = logic.parseFacts({ first_payment: "2026-11-02" })
  let status = logic.evaluateJourney(journey({ facts }), "2026-11-03")
  assert.equal(status.steps[1].source, "auto")
  assert.equal(status.current.step.key, "contract_signed")
  assert.equal(status.attention, "client")

  status = logic.evaluateJourney(journey({ facts, marks: [mark("contract_signed", "2026-11-02"), mark("first_payment", "2026-11-02", "open")] }), "2026-11-03")
  assert.equal(status.current.step.key, "first_payment")
  assert.equal(status.current.reopened, true)
  // Marcação de outra rodada não vale.
  status = logic.evaluateJourney(journey({ facts, marks: [mark("contract_signed", "2026-10-01")] }), "2026-11-03")
  assert.equal(status.current.step.key, "contract_signed")
})

test("o caminho junta a Entrada e o Onboarding em 5 passos, com um atual", () => {
  const states = (record, today) => logic.evaluateJourney(record, today).path.map((step) => `${step.name}: ${step.state}`)
  assert.deepEqual(states(journey(), "2026-11-03"), ["Entrada: current", "Briefing: todo", "Persona e voz: todo", "Estratégia: todo", "Primeiro mês: todo"])

  const round = "2026-11-02"
  const onboarding = journey({
    phase: "onboarding",
    facts: logic.parseFacts({ briefing_released: round, briefing_submitted: round, briefing_meeting: round, instagram_connected: round, strategies_sent: ["2026-12"] }),
    marks: [mark("access_materials", round, "not_applicable")],
  })
  // Estratégia já enviada antes da persona: continua por fazer, porque falta a aprovação.
  assert.deepEqual(states(onboarding, "2026-11-03"), ["Entrada: done", "Briefing: done", "Persona e voz: current", "Estratégia: todo", "Primeiro mês: todo"])
  const { path } = logic.evaluateJourney(onboarding, "2026-11-03")
  assert.deepEqual([path[0].steps.length, path[0].tasks.length, path[1].steps.length], [0, 3, 5])
})

test("atraso e o que pede ação primeiro", () => {
  const facts = logic.parseFacts({})
  const late = logic.evaluateJourney(journey({ facts, marks: [mark("contract_signed", "2026-11-02")] }), "2026-11-10")
  assert.equal(late.current.step.key, "first_payment")
  assert.equal(late.attention, "late")
  assert.equal(late.current.late_days, 5)

  const ready = logic.evaluateJourney(
    journey({ id: "j2", client_name: "Beta", marks: catalog.phaseDef("social", "entry").steps.map((step) => mark(step.key, "2026-11-02")) }),
    "2026-11-04"
  )
  assert.equal(ready.complete, true)
  assert.equal(ready.attention, "ready")

  const ongoing = logic.evaluateJourney(
    journey({ id: "j3", client_name: "Gama", phase: "ongoing", phase_started_on: "2026-09-01", contract_ends_on: "2026-11-30" }),
    "2026-11-02"
  )
  assert.equal(ongoing.attention, "renewal")
  assert.equal(ongoing.contract_days, 28)

  const order = logic.sortByAttention([ongoing, ready, logic.evaluateJourney(journey({ id: "j4", client_name: "Delta" }), "2026-11-02"), late])
  assert.deepEqual(order.map((status) => status.record.id), ["j1", "j2", "j3", "j4"])
})

test("ongoing: fecha o mês anterior, planeja o seguinte e só no fim do trimestre revê a persona", () => {
  const record = journey({ phase: "ongoing", phase_started_on: "2026-11-05" })
  const names = (today, facts = {}) => logic.evaluateJourney({ ...record, facts: logic.parseFacts(facts) }, today)
  // No 1º mês, o que venceria antes do começo da fase não conta (e o passo vazio some).
  assert.deepEqual(names("2026-11-09").path.map((step) => step.name), ["Estratégia", "Produção", "Programar"])
  const dec = names("2026-12-02", { monthly_reviews: ["2026-11"], strategies_sent: ["2026-12", "2027-01"], strategies_approved: ["2026-12"] })
  assert.equal(dec.round, "2026-12")
  assert.deepEqual(dec.path.map((step) => step.name), ["Fechar o mês", "Estratégia", "Produção", "Programar", "Rever persona e voz"])
  assert.deepEqual(dec.steps.filter((step) => step.source === "auto").map((step) => step.step.key), ["monthly_report", "next_themes"])
  assert.equal(dec.current.step.key, "themes_approval")
  assert.equal(logic.placeHref("strategy", dec), "/estrategia?cliente=c1&mes=2027-01")
  assert.equal(logic.placeHref("review", dec), "/clientes/c1?mes=2026-11")
})

test("parseJourneyRows ignora o que não é jornada", () => {
  const rows = logic.parseJourneyRows([
    { id: "a", client_id: "c", client_name: "Alfa", line: "social", phase: "ongoing", phase_started_on: "2026-11-01", started_on: "2026-10-01", marks: [{ step_key: "x", round: "2026-11", state: "done", marked_at: "2026-11-02T10:00:00Z" }, { step_key: "y", round: "2026-11", state: "talvez" }], facts: {} },
    { id: "b", client_id: "c", line: "site", phase: "entry", phase_started_on: "2026-11-01", started_on: "2026-11-01" },
    null,
  ])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].marks.length, 1)
})
