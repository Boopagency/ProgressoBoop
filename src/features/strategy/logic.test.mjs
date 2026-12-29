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
  discover_goal: null,
  trust_goal: "80 salvamentos",
  call_goal: null,
  models: ["React", "Podcast"],
}
const post = (patch) => ({ id: "p", title: "Post", publish_on: null, publish_time: null, strategy_stage: "trust", strategy_week: 1, strategy_reason: "motivo", strategy_model: "React", ...patch })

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
  assert.equal(logic.changesKeyParts(fields, { ...fields, measures: "x", call_name: "Agir", call_goal: "x", models: [] }), false)
  assert.equal(logic.changesKeyParts(fields, { ...fields, week_ideas: ["a", "b", "x", "d"] }), true)
  assert.equal(logic.changesKeyParts(fields, { ...fields, objective: "x" }), true)
})

test("os campos são aparados e as ideias seguem as semanas do mês", () => {
  const parsed = logic.parseStrategyFields({ ...fields, objective: "  ", week_ideas: [" a ", 3, "c", "d", "sobra"] }, "2027-01-01")
  assert.equal(parsed.value.objective, null)
  assert.deepEqual(parsed.value.week_ideas, ["a", "", "c", "d"])
  assert.equal(logic.parseStrategyFields({ ...fields, trust_name: " " }, "2027-01-01").ok, false)
  // Modelos: sem vazio nem repetido (React = react), com limite.
  assert.deepEqual(logic.parseStrategyFields({ ...fields, models: [" React ", "", "react", "Tela  dividida"] }, "2027-01-01").value.models, ["React", "Tela dividida"])
  assert.equal(logic.parseStrategyFields({ ...fields, models: Array.from({ length: 11 }, (_, index) => `m${index}`) }, "2027-01-01").ok, false)
})

test("a ligação do post pede etapa e semana", () => {
  const link = { strategy_id: "00000000-0000-4000-8000-000000000001", strategy_stage: "trust", strategy_week: 2, strategy_reason: " ", strategy_model: " Podcast " }
  assert.deepEqual(logic.parsePostLink(link).value, { ...link, strategy_reason: null, strategy_model: "Podcast" })
  for (const bad of [{ strategy_stage: "x" }, { strategy_week: 6 }, { strategy_week: "2" }, { strategy_id: "x" }]) {
    assert.equal(logic.parsePostLink({ ...link, ...bad }).ok, false)
  }
})

test("etapas vazias, peças por modelo e comentários em aberto", () => {
  const posts = [
    post({ id: "b", strategy_model: null }),
    post({ id: "c", publish_on: "2027-01-09", strategy_model: "react" }),
    post({ id: "d", strategy_model: "Bastidor" }),
    post({ id: "a", publish_on: "2027-01-05" }),
  ]
  assert.deepEqual(logic.emptyStages(posts), ["discover", "call"])
  assert.deepEqual(logic.strategyModels({ ...fields, posts }), ["React", "Podcast", "Bastidor"])
  assert.deepEqual(
    logic.stageModels({ ...fields, posts }, "trust").map(({ model, posts }) => [model, posts.map((item) => item.id)]),
    [["React", ["a", "c"]], ["Bastidor", ["d"]], [null, ["b"]]]
  )
  assert.deepEqual(posts.filter((item) => logic.inFocus(item, "model_REACT")).map((item) => item.id), ["c", "a"])
  assert.equal(logic.inFocus(posts[0], "week_2"), false)

  const review = { id: "r", decision: "changes", author_name: "Marina", created_at: "", comments: [{ part: "week_2", body: "x" }, { part: "week_2", body: "y" }] }
  const strategy = { ...fields, posts, reviews: [review], status: "changes_requested" }
  assert.deepEqual([...logic.openComments(strategy)], [["week_2", ["x", "y"]]])
  assert.equal(logic.openComments({ ...strategy, status: "awaiting_approval" }).size, 0)
  assert.equal(logic.partLabel(strategy, "post_a"), "Post: Post")
  assert.equal(logic.partLabel(strategy, "stage_call"), "Etapa Chamar")
})

test("pendências: uma por tipo, com o lugar de cada uma", () => {
  const posts = [
    post({ id: "a", strategy_stage: "discover", strategy_week: 1 }),
    post({ id: "b", strategy_week: 2, strategy_reason: null, strategy_model: "Podcast" }),
    post({ id: "c", strategy_week: 3 }),
  ]
  const strategy = { ...fields, month: "2026-12-01", week_ideas: ["a", "b", "c", "d", "e"], posts }
  const list = (value, unlinked = []) => logic.pendingItems(value, unlinked).map(({ label, targets }) => [label, targets.map((target) => target.part)])
  assert.deepEqual(list(strategy, [post({ id: "x" })]), [
    ["Etapa sem post", ["stage_call"]],
    ["Post sem etapa", ["post_x"]],
    ["Post sem motivo", ["post_b"]],
    ["Semana sem post", ["week_4", "week_5"]],
  ])
  const full = { ...strategy, posts: [1, 2, 3, 4, 5].map((week) => post({ id: `${week}`, strategy_week: week, strategy_stage: ["discover", "trust", "call"][week % 3] })) }
  assert.deepEqual(list(full), [["Modelo sem peça", ["model_Podcast"]]])
  // Quem não usa modelos não é cobrado por eles.
  const plain = { ...full, models: [], posts: full.posts.map((item) => ({ ...item, strategy_model: null })) }
  assert.deepEqual(list(plain), [])
  assert.deepEqual(list({ ...plain, objective: " ", week_ideas: ["a", "b"] }), [["Texto em branco", ["objective", "week_3", "week_4", "week_5"]]])
})

test("cada formato tem a etapa em que rende mais: Reels descobre, carrossel dá confiança, Stories chama", () => {
  assert.deepEqual(["reels", "video", "carousel", "photo", "stories", "text"].map(logic.bestStageFor), [
    "discover",
    "discover",
    "trust",
    "trust",
    "call",
    null,
  ])
  assert.equal(logic.formatFits("carousel", "discover"), false)
  assert.equal(logic.formatFits("photo", "call"), true)
  assert.equal(logic.formatFits("text", "discover"), true)
  assert.equal(logic.stageFormatLabel("trust"), "Carrossel ou Estático")
})
