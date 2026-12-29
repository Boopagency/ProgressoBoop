// Regras da estratégia do mês (logic.ts). Roda com:
//   node --test src/features/strategy/logic.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"

import { load } from "../finance/test-setup.mjs"

const logic = await load("@/features/strategy/logic")
const dates = await load("@/lib/dates")

const fields = {
  objective: "Encher a agenda",
  audience: "Quem mora perto",
  measures: "Mensagens",
  week_ideas: ["a", "b", "c", "d"],
  discover_name: "Descobrir",
  trust_name: "Confiar",
  call_name: "Chamar",
}
const post = (patch) => ({ id: "p", title: "Post", publish_on: null, publish_time: null, strategy_stage: "trust", strategy_week: 1, ...patch })

test("as semanas dividem o mês inteiro, em 4 ou 5, sem sobra", () => {
  assert.deepEqual(logic.monthWeeks("2027-01-01"), [
    { start: "2027-01-01", end: "2027-01-10" },
    { start: "2027-01-11", end: "2027-01-17" },
    { start: "2027-01-18", end: "2027-01-24" },
    { start: "2027-01-25", end: "2027-01-31" },
  ])
  for (let index = 0; index < 60; index += 1) {
    const month = dates.addMonthsToKey("2026-01-01", index)
    const weeks = logic.monthWeeks(month)
    const { start, end } = dates.monthRangeOf(month)
    assert.ok(weeks.length === 4 || weeks.length === 5, month)
    assert.deepEqual(weeks.flatMap((week) => dates.eachDayKey(week)), dates.eachDayKey({ start, end }), month)
  }
  assert.equal(logic.weekOfDate("2027-01-01", "2027-01-02"), 1)
  assert.equal(logic.weekOfDate("2027-01-01", "2027-02-02"), null)
})

test("o mês da URL", () => {
  assert.equal(logic.parseMonth("2027-02", "2026-12-29"), "2027-02-01")
  for (const bad of ["2027-13", "x", undefined, ["2027-02"]]) assert.equal(logic.parseMonth(bad, "2026-12-29"), "2026-12-01")
})

test("só envia completa, e só objetivo, público e semana pedem novo ok", () => {
  const month = "2027-01-01"
  assert.equal(logic.missingToSend({ ...fields, month }), null)
  assert.equal(
    logic.missingToSend({ ...fields, month, audience: " ", week_ideas: ["a", "", "c"] }),
    "Falta preencher o público, a ideia das semanas 2, 4."
  )
  assert.equal(logic.changesKeyParts(fields, { ...fields, measures: "x", call_name: "Agir" }), false)
  assert.equal(logic.changesKeyParts(fields, { ...fields, week_ideas: ["a", "b", "x", "d"] }), true)
  assert.equal(logic.changesKeyParts(fields, { ...fields, objective: "x" }), true)
})

test("os campos são aparados e as ideias seguem as semanas do mês", () => {
  const parsed = logic.parseStrategyFields({ ...fields, objective: "  ", week_ideas: [" a ", 3, "c", "d", "sobra"] }, "2027-01-01")
  assert.equal(parsed.value.objective, null)
  assert.deepEqual(parsed.value.week_ideas, ["a", "", "c", "d"])
  assert.equal(logic.parseStrategyFields({ ...fields, trust_name: " " }, "2027-01-01").ok, false)
})

test("a ligação do post pede etapa e semana", () => {
  const link = { strategy_id: "00000000-0000-4000-8000-000000000001", strategy_stage: "trust", strategy_week: 2, strategy_reason: " " }
  assert.deepEqual(logic.parsePostLink(link).value, { ...link, strategy_reason: null })
  for (const bad of [{ strategy_stage: "x" }, { strategy_week: 6 }, { strategy_week: "2" }, { strategy_id: "x" }]) {
    assert.equal(logic.parsePostLink({ ...link, ...bad }).ok, false)
  }
})

test("etapas vazias, posts por semana e comentários em aberto", () => {
  const posts = [
    post({ id: "b", strategy_week: 3 }),
    post({ id: "c", publish_on: "2027-01-09" }),
    post({ id: "a", publish_on: "2027-01-05" }),
  ]
  assert.deepEqual(logic.emptyStages(posts), ["discover", "call"])
  assert.deepEqual(logic.stageWeeks(posts, "trust").map(({ week, posts }) => [week, posts.map((item) => item.id)]), [[1, ["a", "c"]], [3, ["b"]]])

  const review = { id: "r", decision: "changes", author_name: "Marina", created_at: "", comments: [{ part: "week_2", body: "x" }, { part: "week_2", body: "y" }] }
  const strategy = { ...fields, posts, reviews: [review], status: "changes_requested" }
  assert.deepEqual([...logic.openComments(strategy)], [["week_2", ["x", "y"]]])
  assert.equal(logic.openComments({ ...strategy, status: "awaiting_approval" }).size, 0)
  assert.equal(logic.partLabel(strategy, "post_a"), "Post: Post")
  assert.equal(logic.partLabel(strategy, "stage_call"), "Etapa Chamar")
})
