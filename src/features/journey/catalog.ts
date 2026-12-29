/*
 * Catálogo da jornada do cliente: as fases, os passos de cada fase e as
 * tarefas de cada passo, na ordem, por linha de serviço. É a versão enxuta do
 * processo da Boop (SOCIAL 00 a 07, nos Processos): uma entrega por passo e só
 * duas aprovações do cliente, a estratégia e os posts. Moodboard, KV e
 * impulsionamento só existem quando contratados, então viram tarefa comum.
 * Nada daqui é configurável pela tela.
 *
 * O banco tem uma cópia mínima (chave, nome, ordem, quem age, prazo, portão e
 * regra automática) em `private.journey_steps`, só para os avisos do job
 * diário. O teste `journey-sql.test.mjs` confere que as duas são iguais:
 * mudou aqui, muda numa migration nova também.
 *
 * Sem `enum` nem nada que o Node não rode direto (os testes importam o .ts).
 */

/** Linha de serviço. Site é projeto (Projetos), fora da jornada. */
export type JourneyLine = "social" | "traffic"
/** Entrada, Onboarding, Ongoing, Renovação e Saída. */
export type JourneyPhase = "entry" | "onboarding" | "ongoing" | "renewal" | "offboarding"
/** Quem precisa agir para a tarefa andar. */
export type JourneyActor = "boop" | "client"

/**
 * Dados do sistema que marcam uma tarefa sozinhos (ver `journey_facts` nas
 * migrations): 1ª fatura paga, acesso ao portal, briefing liberado, enviado e
 * conversado, Instagram conectado, estratégia enviada e aprovada (qualquer
 * uma, ou a do mês seguinte), 1º post publicado e a revisão do mês anterior.
 */
export type JourneyFact =
  | "first_payment"
  | "portal_access"
  | "briefing_released"
  | "briefing_submitted"
  | "briefing_meeting"
  | "instagram_connected"
  | "strategy_sent"
  | "strategy_approved"
  | "next_strategy_sent"
  | "next_strategy_approved"
  | "first_post"
  | "monthly_review"

/**
 * Prazo-alvo da tarefa:
 * - `business_days`: dias úteis depois do começo da fase;
 * - `month_day`: dia do mês (ongoing; nos meses curtos, o último dia);
 * - `month_business_day`: o enésimo dia útil do mês (ongoing).
 */
export type JourneyTarget = { kind: "business_days" | "month_day" | "month_business_day"; day: number }

/** Onde a tarefa é feita (o botão "Abrir"; o endereço sai de `placeHref`, em logic.ts). */
export type JourneyPlace = "briefing" | "strategy" | "content" | "portal" | "documents" | "finance" | "instagram" | "review"

export interface JourneyStepDef {
  /** Nome estável (vai para o banco nas marcações). Único dentro da linha. */
  key: string
  /** O que fazer, no imperativo. */
  name: string
  /** Como fazer, numa linha. */
  description: string
  actor: JourneyActor
  target: JourneyTarget
  /** Portão: sem isto a fase não anda. Não dá para pular. */
  gate?: boolean
  /** Dado que marca a tarefa sozinho. A equipe ainda pode marcar à mão. */
  auto?: JourneyFact
  place?: JourneyPlace
  /** Só no último mês de cada trimestre (março, junho, setembro e dezembro). */
  quarterly?: boolean
}

/** Um passo da fase: o nome, a entrega e as tarefas. */
export interface JourneyGroupDef {
  name: string
  /** O que fica pronto no fim do passo. */
  outcome: string
  steps: JourneyStepDef[]
}

export interface JourneyPhaseDef {
  phase: JourneyPhase
  groups: JourneyGroupDef[]
  /** As tarefas de todos os passos, na ordem. */
  steps: JourneyStepDef[]
}

export const JOURNEY_LINES: readonly JourneyLine[] = ["social", "traffic"]
export const JOURNEY_PHASES: readonly JourneyPhase[] = ["entry", "onboarding", "ongoing", "renewal", "offboarding"]

export const JOURNEY_LINE_LABEL: Record<JourneyLine, string> = {
  social: "Social media",
  traffic: "Tráfego pago",
}

export const JOURNEY_PHASE_LABEL: Record<JourneyPhase, string> = {
  entry: "Entrada",
  onboarding: "Onboarding",
  ongoing: "Ongoing",
  renewal: "Renovação",
  offboarding: "Saída",
}

const days = (day: number): JourneyTarget => ({ kind: "business_days", day })
const monthDay = (day: number): JourneyTarget => ({ kind: "month_day", day })

const phase = (name: JourneyPhase, groups: JourneyGroupDef[]): JourneyPhaseDef => ({
  phase: name,
  groups,
  steps: groups.flatMap((group) => group.steps),
})

/* ------------------------------------------------------------------ */
/* Fases comuns às duas linhas                                          */
/* ------------------------------------------------------------------ */

const ENTRY = phase("entry", [
  {
    name: "Entrada",
    outcome: "Contrato assinado, 1ª fatura paga e portal liberado",
    steps: [
      {
        key: "contract_signed",
        name: "Assinar o contrato",
        description: "Mande para assinatura e guarde o arquivo nos documentos do cliente.",
        actor: "client",
        target: days(2),
        gate: true,
        place: "documents",
      },
      {
        key: "first_payment",
        name: "Pagar a 1ª fatura",
        description: "Quando ela é marcada como paga no Financeiro, esta tarefa se marca sozinha.",
        actor: "client",
        target: days(3),
        gate: true,
        auto: "first_payment",
        place: "finance",
      },
      {
        key: "portal_access",
        name: "Liberar o portal e dar boas-vindas",
        description: "Crie o acesso do cliente e mande a mensagem de boas-vindas no canal dele.",
        actor: "boop",
        target: days(3),
        auto: "portal_access",
        place: "portal",
      },
    ],
  },
])

/** Acessos e materiais: não trava o resto do onboarding, mas tem aviso próprio no job. */
const MATERIALS: JourneyStepDef = {
  key: "access_materials",
  name: "Mandar acessos e materiais",
  description: "Logo, fotos e os acessos das contas. Peça tudo numa mensagem só.",
  actor: "client",
  target: days(3),
}

/** 30 dias antes do fim do contrato. */
const RENEWAL = phase("renewal", [
  {
    name: "Renovação",
    outcome: "O cliente renova ou encerra",
    steps: [
      {
        key: "renewal_report",
        name: "Montar o relatório do período",
        description: "O que foi feito e o que deu resultado desde o começo do contrato.",
        actor: "boop",
        target: days(5),
      },
      {
        key: "renewal_proposal",
        name: "Apresentar a proposta",
        description: "Renovação ou mudança de plano.",
        actor: "boop",
        target: days(10),
      },
      {
        key: "renewal_decision",
        name: "Decidir se renova",
        description: "Registre a resposta em Renovou ou Não vai renovar.",
        actor: "client",
        target: days(20),
        gate: true,
      },
    ],
  },
])

const OFFBOARDING = phase("offboarding", [
  {
    name: "Saída",
    outcome: "Tudo entregue e acessos encerrados",
    steps: [
      {
        key: "final_report",
        name: "Entregar o relatório final",
        description: "O resumo do trabalho e dos números.",
        actor: "boop",
        target: days(5),
      },
      {
        key: "materials_delivered",
        name: "Entregar os materiais",
        description: "Artes, arquivos e documentos do cliente.",
        actor: "boop",
        target: days(5),
      },
      {
        key: "access_revoked",
        name: "Encerrar os acessos",
        description: "Saia das contas do cliente e encerre o acesso dele ao portal.",
        actor: "boop",
        target: days(10),
        gate: true,
        place: "portal",
      },
    ],
  },
])

/* ------------------------------------------------------------------ */
/* Social media                                                        */
/* ------------------------------------------------------------------ */

const SOCIAL_ONBOARDING = phase("onboarding", [
  {
    name: "Briefing",
    outcome: "O cliente contado por ele mesmo, em áudio",
    steps: [
      {
        key: "briefing_released",
        name: "Liberar o briefing",
        description: "O cliente recebe o aviso no portal e responde por áudio ou texto.",
        actor: "boop",
        target: days(1),
        auto: "briefing_released",
        place: "briefing",
      },
      {
        key: "briefing_submitted",
        name: "Responder o briefing",
        description: "Quando o cliente envia, esta tarefa se marca sozinha.",
        actor: "client",
        target: days(3),
        auto: "briefing_submitted",
        place: "briefing",
      },
      MATERIALS,
      {
        key: "instagram_connected",
        name: "Conectar o Instagram",
        description: "Sem isso, o Boop Admin não publica nem mostra os números.",
        actor: "client",
        target: days(3),
        auto: "instagram_connected",
        place: "instagram",
      },
      {
        key: "briefing_meeting",
        name: "Conversar 1 hora com o cliente",
        description: "Só as dúvidas que sobraram do briefing. Registre a conversa nele.",
        actor: "boop",
        target: days(4),
        auto: "briefing_meeting",
        place: "briefing",
      },
    ],
  },
  {
    name: "Persona e voz",
    outcome: "Com quem a marca fala, como ela fala e a skill no Claude",
    steps: [
      {
        key: "analysis",
        name: "Fazer o estudo 360",
        description: "Mercado, concorrentes, presença e números do cliente, numa página, com o Claude.",
        actor: "boop",
        target: days(5),
      },
      {
        key: "persona",
        name: "Definir a persona",
        description: "Quem compra, o que essa pessoa quer e o que trava a decisão.",
        actor: "boop",
        target: days(6),
        place: "documents",
      },
      {
        key: "voice_skill",
        name: "Definir a voz e criar a skill no Claude",
        description: "Palavras que usa, palavras que evita e exemplos. A skill escreve com isso.",
        actor: "boop",
        target: days(6),
      },
      {
        key: "quick_wins",
        name: "Arrumar bio, link e destaques",
        description: "O perfil pronto para receber quem chegar pelos posts.",
        actor: "boop",
        target: days(6),
      },
    ],
  },
  {
    name: "Estratégia",
    outcome: "O primeiro mês aprovado pelo cliente",
    steps: [
      {
        key: "content_strategy",
        name: "Montar a estratégia do 1º mês",
        description: "Objetivo, etapas, formatos e a ideia de cada semana. Ao enviar, marca sozinha.",
        actor: "boop",
        target: days(7),
        auto: "strategy_sent",
        place: "strategy",
      },
      {
        key: "strategy_approved",
        name: "Aprovar a estratégia",
        description: "O cliente aprova pelo portal e esta tarefa se marca sozinha.",
        actor: "client",
        target: days(9),
        gate: true,
        auto: "strategy_approved",
        place: "strategy",
      },
    ],
  },
  {
    name: "Primeiro mês",
    outcome: "Posts programados e o primeiro no ar",
    steps: [
      {
        key: "production",
        name: "Produzir os posts",
        description: "Texto, arte e vídeo do 1º mês, com os 3 posts fixados.",
        actor: "boop",
        target: days(12),
        place: "content",
      },
      {
        key: "pieces_approved",
        name: "Aprovar os posts",
        description: "O cliente aprova ou pede ajuste em cada post, pelo portal.",
        actor: "client",
        target: days(14),
        place: "content",
      },
      {
        key: "first_post",
        name: "Programar tudo e publicar o primeiro",
        description: "O 1º post no ar encerra o onboarding.",
        actor: "boop",
        target: days(15),
        gate: true,
        auto: "first_post",
        place: "content",
      },
    ],
  },
])

/** Todo mês: fecha o anterior e deixa o seguinte agendado até o dia 18. */
const SOCIAL_ONGOING = phase("ongoing", [
  {
    name: "Fechar o mês",
    outcome: "O que funcionou no mês anterior, numa página",
    steps: [
      {
        key: "monthly_report",
        name: "Fechar o mês anterior",
        description: "Números, o que funcionou e o que muda. Concluir a revisão do mês marca sozinho.",
        actor: "boop",
        target: monthDay(3),
        auto: "monthly_review",
        place: "review",
      },
    ],
  },
  {
    name: "Estratégia",
    outcome: "O mês seguinte aprovado pelo cliente",
    steps: [
      {
        key: "next_themes",
        name: "Montar a estratégia do mês seguinte",
        description: "Objetivo, etapas, formatos e semanas, com base no que o fechamento mostrou.",
        actor: "boop",
        target: monthDay(4),
        auto: "next_strategy_sent",
        place: "strategy",
      },
      {
        key: "themes_approval",
        name: "Aprovar a estratégia",
        description: "O cliente aprova pelo portal e esta tarefa se marca sozinha.",
        actor: "client",
        target: monthDay(7),
        auto: "next_strategy_approved",
        place: "strategy",
      },
    ],
  },
  {
    name: "Produção",
    outcome: "Todos os posts aprovados",
    steps: [
      {
        key: "month_production",
        name: "Produzir os posts",
        description: "Todos os posts do mês seguinte, enviados para aprovação.",
        actor: "boop",
        target: monthDay(12),
        place: "content",
      },
      {
        key: "pieces_approval",
        name: "Aprovar os posts",
        description: "O cliente aprova ou pede ajuste em cada post, pelo portal.",
        actor: "client",
        target: monthDay(15),
        place: "content",
      },
    ],
  },
  {
    name: "Programar",
    outcome: "O mês seguinte inteiro agendado",
    steps: [
      {
        key: "all_scheduled",
        name: "Programar o mês seguinte",
        description: "Todos os posts aprovados com dia e hora.",
        actor: "boop",
        target: monthDay(18),
        gate: true,
        place: "content",
      },
    ],
  },
  {
    name: "Rever persona e voz",
    outcome: "A persona, a voz e a skill em dia com o trimestre",
    steps: [
      {
        key: "quarterly_meeting",
        name: "Rever persona e voz com o cliente",
        description: "Uma conversa por trimestre: o que mudou no negócio e no público.",
        actor: "boop",
        target: monthDay(28),
        quarterly: true,
      },
    ],
  },
])

/* ------------------------------------------------------------------ */
/* Tráfego pago                                                        */
/* ------------------------------------------------------------------ */

const TRAFFIC_ONBOARDING = phase("onboarding", [
  {
    name: "Preparar",
    outcome: "Contas, rastreamento e estratégia prontos",
    steps: [
      {
        key: "ads_access",
        name: "Dar acesso ao Meta e ao Google",
        description: "As contas de anúncio, com a Boop como parceira.",
        actor: "client",
        target: days(2),
      },
      MATERIALS,
      {
        key: "tracking_checked",
        name: "Conferir pixel, eventos e UTM",
        description: "Cada lead precisa chegar com a origem certa.",
        actor: "boop",
        target: days(4),
      },
      {
        key: "ads_strategy",
        name: "Montar a estratégia",
        description: "Objetivo, verba, projeção, público e quem atende o lead.",
        actor: "boop",
        target: days(6),
      },
    ],
  },
  {
    name: "Criativos",
    outcome: "Anúncios aprovados e conferidos",
    steps: [
      {
        key: "creatives_approved",
        name: "Aprovar os criativos",
        description: "O cliente aprova os anúncios antes de subir.",
        actor: "client",
        target: days(8),
        gate: true,
      },
      {
        key: "prelaunch_checklist",
        name: "Fazer o checklist pré-subida",
        description: "Links, textos, verba e datas.",
        actor: "boop",
        target: days(9),
      },
    ],
  },
  {
    name: "No ar",
    outcome: "Campanhas rodando e com aprendizado",
    steps: [
      { key: "launch", name: "Subir as campanhas", description: "As campanhas no ar.", actor: "boop", target: days(10), gate: true },
      {
        key: "learning",
        name: "Acompanhar o aprendizado",
        description: "De 2 a 4 semanas antes de otimizar.",
        actor: "boop",
        target: days(30),
      },
    ],
  },
])

const TRAFFIC_ONGOING = phase("ongoing", [
  {
    name: "Fechar o mês",
    outcome: "O custo por lead do mês anterior",
    steps: [
      {
        key: "monthly_report",
        name: "Enviar o relatório do mês",
        description: "Custo por lead e por lead qualificado.",
        actor: "boop",
        target: { kind: "month_business_day", day: 10 },
      },
    ],
  },
  {
    name: "Verba",
    outcome: "A verba do mês seguinte aprovada",
    steps: [
      {
        key: "next_budget",
        name: "Aprovar a verba do mês seguinte",
        description: "O cliente confirma o valor até o dia 25.",
        actor: "client",
        target: monthDay(25),
        gate: true,
      },
    ],
  },
  {
    name: "Otimizar",
    outcome: "Uma otimização por semana",
    steps: [
      {
        key: "weekly_optimization",
        name: "Otimizar toda semana",
        description: "Marque quando as semanas do mês estiverem feitas.",
        actor: "boop",
        target: monthDay(28),
      },
    ],
  },
])

export const JOURNEY_CATALOG: Record<JourneyLine, JourneyPhaseDef[]> = {
  social: [ENTRY, SOCIAL_ONBOARDING, SOCIAL_ONGOING, RENEWAL, OFFBOARDING],
  traffic: [ENTRY, TRAFFIC_ONBOARDING, TRAFFIC_ONGOING, RENEWAL, OFFBOARDING],
}

export function phaseDef(line: JourneyLine, name: JourneyPhase): JourneyPhaseDef {
  const def = JOURNEY_CATALOG[line].find((candidate) => candidate.phase === name)
  if (!def) throw new Error(`Fase ${name} sem catálogo na linha ${line}`)
  return def
}

/** A tarefa de uma linha pela chave (com a fase dela). */
export function findStep(line: JourneyLine, key: string): { phase: JourneyPhase; step: JourneyStepDef } | null {
  for (const def of JOURNEY_CATALOG[line]) {
    const step = def.steps.find((candidate) => candidate.key === key)
    if (step) return { phase: def.phase, step }
  }
  return null
}

export function isJourneyLine(value: unknown): value is JourneyLine {
  return typeof value === "string" && (JOURNEY_LINES as readonly string[]).includes(value)
}

export function isJourneyPhase(value: unknown): value is JourneyPhase {
  return typeof value === "string" && (JOURNEY_PHASES as readonly string[]).includes(value)
}

/**
 * A linha da jornada que um serviço vendido no Comercial começa ("Tráfego
 * pago" → tráfego; "Site" → nenhuma, é projeto; o resto → social).
 */
export function lineForService(service: string | null): JourneyLine | null {
  const text = (service ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  if (/trafego|ads|anuncio/.test(text)) return "traffic"
  if (/\bsite\b|landing/.test(text)) return null
  return "social"
}
