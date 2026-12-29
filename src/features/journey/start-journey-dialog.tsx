"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { SegmentedControl } from "@/components/segmented-control"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { startJourney } from "@/features/journey/actions"
import { JOURNEY_LINE_LABEL, type JourneyLine } from "@/features/journey/catalog"
import { journeyHref, missingLines, stageOf, type JourneyRecord } from "@/features/journey/logic"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import type { DateKey } from "@/lib/types"

type Start = "entry" | "ongoing"

const START_HINT: Record<Start, string> = {
  entry: "Entra no Onboarding, do contrato ao primeiro post.",
  ongoing: "Vai direto para o Ongoing, no mês de hoje.",
}

/** "Começar": o cliente, o serviço e se ele está entrando agora ou já posta. O resto o sistema calcula. */
export function StartJourneyDialog({
  open,
  onOpenChange,
  ...form
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Já escolhido (na ficha ou na lista); `null`, a pessoa escolhe. */
  clientId: string | null
  journeys: JourneyRecord[]
  today: DateKey
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        {open ? <StartForm key={form.clientId} {...form} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function StartForm({
  clientId: initialClient,
  journeys,
  today,
  onDone,
}: {
  clientId: string | null
  journeys: JourneyRecord[]
  today: DateKey
  onDone: () => void
}) {
  const router = useRouter()
  const { clients, clientById } = useWorkspace()
  const [clientId, setClientId] = useState(initialClient)
  const [chosenLine, setLine] = useState<JourneyLine>("social")
  const [phase, setPhase] = useState<Start>("entry")
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  /** Os serviços que o cliente ainda não tem em andamento. */
  const linesOf = (id: string | null) => missingLines(journeys.filter((journey) => journey.client_id === id && !journey.ended_on))
  const lines = linesOf(clientId)
  const line = lines.includes(chosenLine) ? chosenLine : lines[0]

  function submit() {
    if (!clientId || !line) return setError("Escolha o cliente.")
    setError(null)
    startTransition(async () => {
      const result = await startJourney({ client_id: clientId, line, phase, phase_started_on: today, contract_ends_on: null })
      if (!result.ok) return setError(result.error)
      onDone()
      router.push(journeyHref(stageOf(phase), clientId))
    })
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <DialogHeader>
        <DialogTitle>{initialClient ? `Começar com ${clientById.get(initialClient)?.name ?? "o cliente"}` : "Começar com um cliente"}</DialogTitle>
        <DialogDescription>Quem vem de um negócio ganho no Comercial entra sozinho.</DialogDescription>
      </DialogHeader>
      {initialClient ? null : (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">Cliente</p>
          <Select value={clientId ?? undefined} onValueChange={setClientId}>
            <SelectTrigger aria-label="Cliente" className="w-full">
              <SelectValue placeholder="Escolha o cliente" />
            </SelectTrigger>
            <SelectContent>
              {clients
                .filter((client) => client.active && linesOf(client.id).length > 0)
                .map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Não está na lista?{" "}
            <Link href="/clientes?novo=1" className="font-medium text-brand-ink underline-offset-4 hover:underline">
              Cadastre o cliente
            </Link>{" "}
            e volte aqui.
          </p>
        </div>
      )}
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-foreground">Onde ele está hoje</p>
        <SegmentedControl
          aria-label="Onde o cliente está hoje"
          value={phase}
          onValueChange={setPhase}
          options={[
            { value: "entry", label: "Entrando agora" },
            { value: "ongoing", label: "Já posta com a gente" },
          ]}
          className="w-fit max-w-full"
        />
        <p className="text-xs text-muted-foreground">{START_HINT[phase]}</p>
      </div>
      {lines.length > 1 ? (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">Serviço</p>
          <SegmentedControl
            aria-label="Serviço"
            value={line ?? "social"}
            onValueChange={setLine}
            options={lines.map((value) => ({ value, label: JOURNEY_LINE_LABEL[value] }))}
            className="w-fit max-w-full"
          />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Começando…" : "Começar"}
        </Button>
      </DialogFooter>
    </form>
  )
}
