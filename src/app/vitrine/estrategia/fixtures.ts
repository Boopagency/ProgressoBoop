import type { Strategy, StrategyPost, StrategyStage, StrategyStatus } from "@/features/strategy/logic"
import { addDaysToKey } from "@/lib/dates"
import type { ContentFormat, ContentStage, DateKey } from "@/lib/types"

import { art } from "../portal-telas/exemplos"

/* A estratégia do Café Aurora no mês de hoje, para a vitrine (só em desenvolvimento). */

export const AURORA = "00000000-0000-4000-8000-0000000000a1"

function post(
  n: number,
  title: string,
  format: ContentFormat,
  publish_on: DateKey | null,
  stage: ContentStage,
  link: [StrategyStage, number, string | null, string] | null,
  image = true
): StrategyPost {
  return {
    id: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`,
    title,
    format,
    publish_on,
    publish_time: null,
    stage,
    cover_path: image ? art(n) : null,
    slides: [],
    strategy_stage: link?.[0] ?? null,
    strategy_week: link?.[1] ?? null,
    strategy_reason: link?.[2] ?? null,
    strategy_model: link?.[3] ?? null,
    visible: stage !== "production" && stage !== "internal_review",
  }
}

export function vsStrategy(today: DateKey, status: StrategyStatus): Strategy {
  const month = `${today.slice(0, 7)}-01`
  const day = (n: number) => addDaysToKey(month, n - 1)
  const stamp = `${day(3)}T14:20:00.000Z`
  return {
    id: "00000000-0000-4000-8000-0000000000e1",
    client_id: AURORA,
    month,
    status,
    objective: "Fazer 40 pessoas que nunca vieram ao Aurora agendarem a primeira degustação.",
    audience: "Quem mora ou trabalha no Batel, gosta de café e ainda compra o do mercado.",
    measures: "Alcance fora da base, salvamentos e pedidos de degustação no direct.",
    week_ideas: [
      "O café que você toma foi torrado há quanto tempo?",
      "Quem faz o Aurora: da fazenda até o balcão.",
      "A degustação por dentro, sem frescura.",
      "Convite: a primeira xícara é por nossa conta.",
      "Últimas vagas do mês.",
    ],
    discover_name: "Descobrir",
    trust_name: "Confiar",
    call_name: "Chamar",
    discover_goal: "200 envios e metade do alcance fora da base",
    trust_goal: "80 salvamentos e 30 visitas ao perfil",
    call_goal: "40 pedidos de degustação no direct",
    models: ["React", "Tela dividida", "Podcast", "Carrossel didático"],
    updated_at: stamp,
    posts: [
      post(1, "Seu café tem data de torra?", "reels", day(3), "published", ["discover", 1, "Abre a conversa com quem nunca pensou nisso e compra no mercado.", "React"]),
      post(2, "3 sinais de café velho", "carousel", day(5), "approved", ["discover", 1, "Conteúdo para salvar: faz o perfil chegar em quem ainda não segue.", "Carrossel didático"]),
      post(3, "Seu Antônio, 40 anos de lavoura", "reels", day(10), "client_review", ["trust", 2, "Mostra de onde vem o grão e quem responde por ele.", "Podcast"]),
      post(4, "Bastidores da torra de quinta", "stories", day(12), "production", ["trust", 2, null, "Tela dividida"], false),
      post(9, "Provando o café do mercado às cegas", "reels", day(18), "production", ["discover", 3, "Mostra a diferença sem falar mal de ninguém: quem assiste tira a própria conclusão.", "React"]),
      post(5, "O que acontece numa degustação", "carousel", day(17), "client_review", ["trust", 3, "Tira o medo de quem acha que precisa entender de café.", "Carrossel didático"]),
      ...(status === "draft" ? [] : [post(6, "A primeira xícara é nossa", "static", day(24), "production", ["call", 4, "O convite direto, para quem já viu as três semanas anteriores.", "Tela dividida"], false)]),
    ],
    reviews:
      status === "changes_requested"
        ? [
            {
              id: "r1",
              decision: "changes",
              author_name: "Marina Prado",
              created_at: stamp,
              comments: [
                { part: "audience", body: "Dá para incluir quem trabalha no Centro também?" },
                { part: `post_00000000-0000-4000-8000-000000000105`, body: "Prefiro gravar em vez de carrossel." },
                { part: "general", body: "No geral amei a linha das semanas." },
              ],
            },
          ]
        : status === "approved" || status === "closed"
          ? [{ id: "r2", decision: "approved", author_name: "Marina Prado", created_at: stamp, comments: [] }]
          : [],
  }
}

export function vsUnlinked(today: DateKey): StrategyPost[] {
  const month = today.slice(0, 7)
  return [post(7, "Horário de fim de ano", "stories", `${month}-22`, "production", null, false), post(8, "Receita: cold brew", "reels", null, "production", null)]
}
