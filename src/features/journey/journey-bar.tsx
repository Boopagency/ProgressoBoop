"use client"

import { Plus, Route } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { JourneyRow } from "@/features/journey/journey-ui"
import { evaluateJourney, type JourneyRecord } from "@/features/journey/logic"
import { StartJourneyDialog } from "@/features/journey/start-journey-dialog"
import type { DateKey } from "@/lib/types"

/** Resumo no topo da ficha do cliente: em que passo está e a tarefa atual. As tarefas ficam em Onboarding e Ongoing. */
export function JourneyBar({ clientId, journeys, today }: { clientId: string; journeys: JourneyRecord[]; today: DateKey }) {
  const [starting, setStarting] = useState(false)
  const active = journeys.filter((journey) => !journey.ended_on)
  return (
    <section aria-label="Onboarding e ongoing" className="space-y-3">
      {active.map((journey) => (
        <JourneyRow key={journey.id} status={evaluateJourney(journey, today)} showClient={false} />
      ))}
      {active.length === 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border bg-card px-5 py-4 sm:flex-row sm:items-center">
          <Route aria-hidden="true" className="size-5 shrink-0 text-brand-ink" />
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">O onboarding ainda não começou.</span> Comece para ver os passos e os prazos.
          </p>
          <Button size="sm" className="self-start sm:self-auto" onClick={() => setStarting(true)}>
            <Plus />
            Começar
          </Button>
        </div>
      ) : null}
      <StartJourneyDialog open={starting} onOpenChange={setStarting} clientId={clientId} journeys={journeys} today={today} />
    </section>
  )
}
