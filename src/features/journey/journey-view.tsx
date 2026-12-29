"use client"

import { Plus, Route } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { EmptyPanel } from "@/components/empty-panel"
import { PageBody, PageContainer, PageHeader, PageToolbar, SectionTitle } from "@/components/layout/page"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ClientMark } from "@/features/content/post-meta"
import { JourneyDetail } from "@/features/journey/journey-detail"
import { JourneyRow, STAGE_NAME } from "@/features/journey/journey-ui"
import { evaluateJourney, journeyHref, monthOf, sortByAttention, stageOf, type JourneyRecord, type JourneyStage } from "@/features/journey/logic"
import { StartJourneyDialog } from "@/features/journey/start-journey-dialog"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatMonthYear } from "@/lib/dates"
import type { DateKey } from "@/lib/types"

/*
 * As telas Onboarding e Ongoing: a mesma, com o recorte de cada uma. Sem
 * cliente, uma linha por cliente (o que pede ação primeiro); com um cliente
 * escolhido, os passos dele e as tarefas de cada um.
 */

const ALL = "all"

export function JourneyView({
  stage,
  journeys,
  clientId,
  today,
}: {
  stage: JourneyStage
  journeys: JourneyRecord[]
  /** Sem cliente, a visão geral. */
  clientId: string | null
  today: DateKey
}) {
  const router = useRouter()
  const { clients } = useWorkspace()
  /** O diálogo "Começar": o cliente já escolhido, `null` para escolher, `undefined` fechado. */
  const [starting, setStarting] = useState<string | null>()

  const active = journeys.filter((journey) => !journey.ended_on && (journey.client_active || journey.client_id === clientId))
  const here = sortByAttention(active.filter((journey) => stageOf(journey.phase) === stage).map((journey) => evaluateJourney(journey, today)))
  const month = formatMonthYear(`${monthOf(today)}-01`).toLocaleLowerCase("pt-BR").split(" ")[0]
  const start = (
    <Button onClick={() => setStarting(null)}>
      <Plus />
      Começar com um cliente
    </Button>
  )

  return (
    <PageContainer>
      <PageHeader
        title={
          stage === "onboarding" ? (
            <>
              Onboarding do <em>cliente</em>
            </>
          ) : (
            <>
              Ongoing de <em>{month}</em>
            </>
          )
        }
        description={
          stage === "onboarding"
            ? "Do contrato ao primeiro post: em que passo cada cliente está e com quem"
            : "Todo mês: fechar o anterior e deixar o seguinte agendado até o dia 18"
        }
        actions={stage === "onboarding" && !clientId ? start : null}
      />
      <PageToolbar>
        <Select value={clientId ?? ALL} onValueChange={(value) => router.push(journeyHref(stage, value === ALL ? null : value), { scroll: false })}>
          <SelectTrigger aria-label="Cliente" className="min-w-52 max-sm:w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os clientes</SelectItem>
            {clients
              .filter((client) => client.active || client.id === clientId)
              .map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  <ClientMark clientId={client.id} size="xs" />
                  {client.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </PageToolbar>
      <PageBody className="gap-6">
        {clientId ? (
          <ClientStage stage={stage} clientId={clientId} active={active} today={today} onStart={() => setStarting(clientId)} />
        ) : (
          <>
            {here.length > 0 ? (
              <ul className="space-y-3">
                {here.map((status) => (
                  <li key={status.record.id}>
                    <JourneyRow status={status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyPanel icon={Route} title={stage === "onboarding" ? "Ninguém entrando agora" : "Nenhum cliente no ongoing"} action={start}>
                {stage === "onboarding"
                  ? "Cliente novo aparece aqui quando o negócio é ganho no Comercial, ou quando você começa por este botão."
                  : "O cliente chega aqui quando o primeiro post vai ao ar. Quem já posta com vocês entra por este botão."}
              </EmptyPanel>
            )}
            {stage === "onboarding" ? <NotStarted active={active} onStart={setStarting} /> : null}
          </>
        )}
      </PageBody>
      <StartJourneyDialog
        open={starting !== undefined}
        onOpenChange={(open) => (open ? null : setStarting(undefined))}
        clientId={starting ?? null}
        journeys={journeys}
        today={today}
      />
    </PageContainer>
  )
}

/** Um cliente nesta tela; se ele está na outra (ou em nenhuma), o caminho para lá. */
function ClientStage({
  stage,
  clientId,
  active,
  today,
  onStart,
}: {
  stage: JourneyStage
  clientId: string
  active: JourneyRecord[]
  today: DateKey
  onStart: () => void
}) {
  const { clientById } = useWorkspace()
  const name = clientById.get(clientId)?.name ?? "Este cliente"
  const own = active.filter((journey) => journey.client_id === clientId)
  const here = own.filter((journey) => stageOf(journey.phase) === stage)
  if (here.length > 0) return here.map((journey) => <JourneyDetail key={journey.id} status={evaluateJourney(journey, today)} today={today} />)
  const other: JourneyStage = stage === "onboarding" ? "ongoing" : "onboarding"
  return own.length > 0 ? (
    <EmptyPanel
      icon={Route}
      title={`${name} está no ${STAGE_NAME[other]}`}
      action={
        <Button asChild>
          <Link href={journeyHref(other, clientId)}>Ver no {STAGE_NAME[other]}</Link>
        </Button>
      }
    />
  ) : (
    <EmptyPanel
      icon={Route}
      title={`${name} ainda não começou`}
      action={
        <Button onClick={onStart}>
          <Plus />
          Começar
        </Button>
      }
    >
      Escolha se ele está entrando agora ou se já posta com vocês. Os passos e os prazos aparecem sozinhos.
    </EmptyPanel>
  )
}

/** Clientes ativos sem jornada nenhuma. */
function NotStarted({ active, onStart }: { active: JourneyRecord[]; onStart: (clientId: string) => void }) {
  const { clients } = useWorkspace()
  const outside = clients.filter((client) => client.active && !active.some((journey) => journey.client_id === client.id))
  if (outside.length === 0) return null
  return (
    <section aria-labelledby="ainda-nao-comecaram" className="space-y-3">
      <SectionTitle id="ainda-nao-comecaram" count={outside.length}>
        Ainda não começaram
      </SectionTitle>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {outside.map((client) => (
          <li key={client.id} className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3">
            <ClientMark clientId={client.id} />
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{client.name}</span>
            <Button variant="outline" size="sm" className="h-8 shadow-none" aria-label={`Começar com ${client.name}`} onClick={() => onStart(client.id)}>
              Começar
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
