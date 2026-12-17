"use client"

import { ChevronRight, Diamond, Hourglass, RotateCcw, Zap } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { SegmentedControl } from "@/components/segmented-control"
import { ClientMark } from "@/features/content/post-meta"
import {
  JOURNEY_CATALOG,
  JOURNEY_MODE_HINT,
  JOURNEY_PHASE_LABEL,
  type JourneyLine,
  type JourneyMode,
  type JourneyPhase,
  type JourneyPhaseDef,
  phaseDef,
} from "@/features/journey/catalog"
import { mapSlots, targetLabel, type JourneyStatus, type MapSlot } from "@/features/journey/logic"
import { cn } from "@/lib/utils"

/** Onde cada linha fecha a entrada no ar (o marco que o mapa conta desde o contrato). */
const LAUNCH: Record<JourneyLine, { key: string; label: string }> = {
  social: { key: "first_post", label: "1º post publicado" },
  traffic: { key: "launch", label: "campanhas no ar" },
}

/**
 * Mapa do processo (visão "Mapa" da Jornada): o caminho do cliente do
 * contrato e do pagamento até o 1º post e o ciclo de todo mês, desenhado a
 * partir do catálogo (`catalog.ts`, que segue os Processos SOCIAL 00 a 07).
 * No alto, as fases em fluxo, com quantos clientes estão em cada uma; embaixo,
 * a fase escolhida como linha do tempo: cada etapa numa barra até o prazo,
 * em azul o que é da Boop e em cinza o que é do cliente, os portões (o que
 * precisa acontecer para a fase andar) e os clientes parados em cada etapa.
 */
export function JourneyMap({ statuses }: { statuses: JourneyStatus[] }) {
  const [line, setLine] = useState<JourneyLine>("social")
  const [mode, setMode] = useState<JourneyMode>("full")
  const [phase, setPhase] = useState<JourneyPhase>("entry")
  const catalog = JOURNEY_CATALOG[line]
  const phases = catalog.phases
  const selected = phaseDef(line, phase)
  const inLine = statuses.filter((status) => status.record.line === line)
  const effectiveMode: JourneyMode = catalog.modes ? mode : "full"

  // Do contrato ao marco de entrada no ar: a entrada inteira mais o onboarding até o marco.
  const entrySpan = mapSlots(phaseDef(line, "entry"), effectiveMode).span
  const launchSlot = mapSlots(phaseDef(line, "onboarding"), effectiveMode).slots.find((slot) => slot.step.key === LAUNCH[line].key)
  const toLaunch = entrySpan + (launchSlot?.end ?? 0)

  return (
    <section aria-label="Mapa do processo" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          aria-label="Linha de serviço do mapa"
          value={line}
          onValueChange={(next) => {
            setLine(next)
            setPhase("entry")
          }}
          options={[
            { value: "social", label: "Social media" },
            { value: "traffic", label: "Tráfego pago" },
          ]}
        />
        {catalog.modes ? (
          <SegmentedControl
            aria-label="Onboarding"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "full", label: "Completo" },
              { value: "compact", label: "Compacto" },
            ]}
          />
        ) : null}
        <p className="text-[13px] text-muted-foreground sm:ml-auto">
          Do contrato ao {LAUNCH[line].label}: até <strong className="font-semibold text-foreground">{toLaunch} dias úteis</strong> (~
          {Math.ceil(toLaunch / 5)} {Math.ceil(toLaunch / 5) === 1 ? "semana" : "semanas"})
        </p>
      </div>
      {catalog.modes ? <p className="-mt-3 text-xs text-subtle-foreground">{JOURNEY_MODE_HINT[effectiveMode]}</p> : null}

      <PhaseFlow phases={phases} selected={selected.phase} onSelect={setPhase} statuses={inLine} />

      <PhaseTimeline def={selected} mode={effectiveMode} statuses={inLine} index={phases.indexOf(selected)} />
    </section>
  )
}

/** As fases em fluxo, da esquerda para a direita; a Renovação volta ao Ongoing ou leva à Saída. */
function PhaseFlow({
  phases,
  selected,
  onSelect,
  statuses,
}: {
  phases: JourneyPhaseDef[]
  selected: JourneyPhase
  onSelect: (phase: JourneyPhase) => void
  statuses: JourneyStatus[]
}) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:items-stretch lg:gap-0">
      {phases.map((def, index) => {
        const count = statuses.filter((status) => status.record.phase === def.phase).length
        const active = def.phase === selected
        return (
          <li key={def.phase} className="flex min-w-0 items-stretch lg:flex-1">
            {index > 0 ? (
              <ChevronRight aria-hidden="true" className="mx-1 hidden size-4 shrink-0 self-center text-subtle-foreground lg:block" />
            ) : null}
            <button
              type="button"
              onClick={() => onSelect(def.phase)}
              aria-pressed={active}
              className={cn(
                "flex w-full min-w-0 flex-col gap-1 rounded-2xl border bg-card p-3.5 text-left outline-none transition-[border-color,box-shadow] hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring/50",
                active && "border-glow/60 shadow-glow"
              )}
            >
              <span className="flex items-center gap-2">
                <span className="eyebrow text-subtle-foreground">Fase {index + 1}</span>
                {count > 0 ? (
                  <span className="ml-auto rounded-full bg-brand-soft px-1.5 text-[11px] leading-5 font-semibold text-brand-ink tabular-nums">
                    {count} {count === 1 ? "cliente" : "clientes"}
                  </span>
                ) : null}
              </span>
              <span className="font-display text-[17px] font-medium tracking-tight text-foreground">{def.name}</span>
              <span className="line-clamp-2 text-xs leading-4 text-muted-foreground">{def.description}</span>
              {def.phase === "renewal" ? (
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-subtle-foreground">
                  <RotateCcw className="size-3" aria-hidden="true" />
                  Renova: volta ao Ongoing · não renova: Saída
                </span>
              ) : null}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** Marcas da régua: semanas (dias úteis) ou dias do mês. */
function ticks(span: number, unit: "business_day" | "month_day"): { at: number; label: string }[] {
  if (unit === "month_day") return [1, 5, 10, 15, 20, 25, 30].map((day) => ({ at: day, label: String(day) }))
  if (span <= 5) return Array.from({ length: span + 1 }, (_, day) => ({ at: day, label: day === 0 ? "Início" : `Dia ${day}` }))
  return Array.from({ length: Math.floor(span / 5) + 1 }, (_, week) => ({ at: week * 5, label: week === 0 ? "Início" : `Sem ${week}` }))
}

/** A fase escolhida como linha do tempo, agrupada pelas sprints quando houver. */
function PhaseTimeline({ def, mode, statuses, index }: { def: JourneyPhaseDef; mode: JourneyMode; statuses: JourneyStatus[]; index: number }) {
  const { slots, span, unit } = mapSlots(def, mode)
  // Posição na régua (0 a 100%): no mês, o dia 1 é o começo.
  const pos = (value: number) => (unit === "month_day" ? (Math.max(value, 1) - 1) / (span - 1) : value / span) * 100
  const groups: { name: string | null; slots: MapSlot[] }[] = []
  for (const slot of slots) {
    const name = slot.step.group ?? null
    const last = groups.at(-1)
    if (last && last.name === name) last.slots.push(slot)
    else groups.push({ name, slots: [slot] })
  }
  const here = statuses.filter((status) => status.record.phase === def.phase)
  const numberOf = new Map(slots.map((slot, position) => [slot.step.key, position + 1]))

  return (
    <div className="rounded-[1.6rem] border bg-card p-4 sm:p-6">
      <header className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-subtle-foreground">
            Fase {index + 1} · Processo {def.source}
          </p>
          <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-foreground">{JOURNEY_PHASE_LABEL[def.phase]}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{def.description}</p>
        </div>
        <ul aria-label="Legenda" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-5 rounded-full bg-primary" /> Boop
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-5 rounded-full bg-foreground/30" /> Cliente
          </li>
          <li className="flex items-center gap-1.5">
            <Diamond className="size-3 fill-glow text-glow" aria-hidden="true" /> Portão
          </li>
          <li className="flex items-center gap-1.5">
            <Zap className="size-3 text-brand-ink" aria-hidden="true" /> Marca sozinho
          </li>
        </ul>
      </header>

      {/* Régua: só a partir do sm; no celular, o prazo vai escrito em cada etapa. */}
      <div aria-hidden="true" className="mt-6 hidden grid-cols-[17rem_minmax(0,1fr)_5.5rem] gap-4 border-b pb-2 sm:grid">
        <span className="eyebrow text-subtle-foreground">{unit === "month_day" ? "Todo mês" : "Etapa"}</span>
        <div className="relative h-4">
          {ticks(span, unit).map((tick) => (
            <span
              key={tick.at}
              className="absolute -translate-x-1/2 font-mono text-[10.5px] whitespace-nowrap text-subtle-foreground first:translate-x-0 last:-translate-x-full"
              style={{ left: `${pos(tick.at)}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
        <span className="eyebrow text-right text-subtle-foreground">Agora</span>
      </div>

      <div className="mt-2 flex flex-col">
        {groups.map((group) => (
          <section key={group.name ?? "etapas"} aria-label={group.name ?? JOURNEY_PHASE_LABEL[def.phase]}>
            {group.name ? <h3 className="mt-4 mb-1 eyebrow text-brand-ink">{group.name}</h3> : null}
            <ol>
              {group.slots.map((slot) => {
                const { step } = slot
                const boop = step.actor === "boop"
                const atStep = here.filter((status) => status.current?.step.key === step.key)
                return (
                  <li key={step.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-border/60 py-2.5 last:border-b-0 sm:grid-cols-[17rem_minmax(0,1fr)_5.5rem]">
                    <div className="flex min-w-0 gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-medium",
                          boop ? "bg-primary text-primary-foreground" : "bg-foreground/10 text-foreground"
                        )}
                      >
                        {numberOf.get(step.key)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[13.5px] leading-5 font-medium text-foreground">
                          <span className="truncate">{step.name}</span>
                          {step.auto ? <Zap className="size-3 shrink-0 text-brand-ink" aria-label="Marca sozinho" /> : null}
                          {step.quarterly ? <span className="shrink-0 text-[11px] font-normal text-subtle-foreground">trimestral</span> : null}
                        </p>
                        <p className="text-xs leading-4 text-muted-foreground">
                          <span className="font-medium text-foreground/80">{targetLabel(step, mode)}</span>
                          {" · "}
                          {boop ? (
                            "Boop"
                          ) : (
                            <span className="inline-flex items-center gap-0.5">
                              <Hourglass className="size-3" aria-hidden="true" />
                              Cliente
                            </span>
                          )}
                          <span className="max-sm:hidden"> · {step.description}</span>
                        </p>
                        {step.gate ? (
                          <p className="mt-1 flex items-start gap-1 text-xs leading-4 text-brand-ink">
                            <Diamond className="mt-0.5 size-3 shrink-0 fill-glow text-glow" aria-hidden="true" />
                            {step.gate}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div aria-hidden="true" className="relative hidden h-5 sm:block">
                      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
                      {slot.end > slot.start ? (
                        <span
                          className={cn("absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full", boop ? "bg-primary shadow-glow" : "bg-foreground/30")}
                          style={{ left: `${pos(slot.start)}%`, width: `${Math.max(pos(slot.end) - pos(slot.start), 1.5)}%` }}
                        />
                      ) : null}
                      <span
                        className={cn(
                          "absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2",
                          step.gate ? "rotate-45 rounded-[2px] bg-glow shadow-glow" : cn("rounded-full ring-2 ring-card-solid", boop ? "bg-primary" : "bg-foreground/50")
                        )}
                        style={{ left: `${pos(slot.end)}%` }}
                      />
                    </div>

                    <ul aria-label={atStep.length > 0 ? `Nesta etapa: ${atStep.map((status) => status.record.client_name).join(", ")}` : undefined} className="flex justify-end -space-x-1.5">
                      {atStep.slice(0, 3).map((status) => (
                        <li key={status.record.id}>
                          <Link
                            href={`/clientes/${status.record.client_id}`}
                            title={`${status.record.client_name}${status.late ? " · atrasado" : ""}`}
                            className={cn("block rounded-full ring-2 ring-card-solid", status.late && "ring-overdue")}
                          >
                            <ClientMark clientId={status.record.client_id} />
                          </Link>
                        </li>
                      ))}
                      {atStep.length > 3 ? (
                        <li className="flex h-6 items-center pl-2.5 text-xs text-muted-foreground tabular-nums">+{atStep.length - 3}</li>
                      ) : null}
                    </ul>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
