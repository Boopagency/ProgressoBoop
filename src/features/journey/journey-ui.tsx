"use client"

import { ArrowUpRight, Check, ChevronRight, Hourglass, Minus, Zap } from "lucide-react"
import Link from "next/link"
import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ClientMark } from "@/features/content/post-meta"
import { markStep } from "@/features/journey/actions"
import { JOURNEY_LINE_LABEL, JOURNEY_PHASE_LABEL, type JourneyActor } from "@/features/journey/catalog"
import {
  canSkip,
  journeyHref,
  lateLabel,
  placeHref,
  stageOf,
  type JourneyMarkState,
  type JourneyPathStep,
  type JourneyStage,
  type JourneyStatus,
  type StepStatus,
} from "@/features/journey/logic"
import { firstName } from "@/features/tasks/logic"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatDayMonth } from "@/lib/dates"
import { cn } from "@/lib/utils"

/* Peças da jornada usadas nas telas Onboarding e Ongoing e na ficha do cliente. */

export const STAGE_NAME: Record<JourneyStage, string> = { onboarding: "Onboarding", ongoing: "Ongoing" }

/** Com quem está a tarefa: a Boop (azul) ou o cliente (neutro, com a ampulheta). */
export function ActorPill({ actor }: { actor: JourneyActor }) {
  const Icon = actor === "boop" ? Zap : Hourglass
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium",
        actor === "boop" ? "bg-brand-soft text-brand-ink" : "bg-muted text-muted-foreground"
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {actor === "boop" ? "Boop" : "Cliente"}
    </span>
  )
}

/** O prazo, ou o atraso em vermelho. */
export function DueLabel({ step }: { step: StepStatus }) {
  return (
    <span className={cn("text-xs whitespace-nowrap tabular-nums", step.late ? "font-medium text-overdue" : "text-muted-foreground")}>
      {step.late ? lateLabel(step.late_days) : `até ${formatDayMonth(step.due)}`}
    </span>
  )
}

/** Os passos em trilha: os feitos cheios, o atual com brilho. No celular, sem os nomes (não cabem). */
export function PathTrack({ path }: { path: JourneyPathStep[] }) {
  return (
    <ol aria-label="Passos" className="flex w-full items-start gap-1">
      {path.map((step) => (
        <li key={step.name} aria-current={step.state === "current" ? "step" : undefined} className="min-w-0 flex-1">
          <span
            aria-hidden="true"
            className={cn(
              "block h-1 rounded-full",
              step.state === "done" && "bg-brand",
              step.state === "current" && "bg-glow shadow-[0_0_10px_var(--glow)]",
              step.state === "todo" && "bg-foreground/10"
            )}
          />
          <span
            className={cn(
              "mt-1.5 block truncate text-xs max-sm:sr-only",
              step.state === "current" ? "font-semibold text-foreground" : "text-subtle-foreground"
            )}
          >
            {step.name}
            {step.state === "done" ? <span className="sr-only"> (feito)</span> : null}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** O que falta, em poucas palavras, quando não há tarefa pendente. */
export function restLabel({ record, complete }: Pick<JourneyStatus, "record" | "complete">): string {
  if (!complete) return ""
  if (record.phase === "ongoing") return "Mês em dia"
  if (record.phase === "entry") return "Entrada pronta: pode começar o onboarding"
  if (record.phase === "onboarding") return "Tudo pronto: falta passar para o ongoing"
  return `${JOURNEY_PHASE_LABEL[record.phase]} pronta para encerrar`
}

/** Uma jornada numa linha: o cliente (na ficha dele, a tela), a trilha de passos e a tarefa atual, com quem está e o prazo. Leva ao detalhe. */
export function JourneyRow({ status, showClient = true }: { status: JourneyStatus; showClient?: boolean }) {
  const { record, current, path } = status
  const stage = stageOf(record.phase)
  const step = path.find((item) => item.state === "current")
  const label = [
    record.line === "traffic" ? JOURNEY_LINE_LABEL.traffic : null,
    record.phase === "renewal" || record.phase === "offboarding" ? JOURNEY_PHASE_LABEL[record.phase] : null,
    status.attention === "renewal" ? "Contrato acabando" : null,
  ].filter(Boolean)
  return (
    <Link
      href={journeyHref(stage, record.client_id)}
      className={cn(
        "group grid items-center gap-x-6 gap-y-3 rounded-2xl border bg-card px-4 py-4 transition-colors outline-none hover:border-glow/60 focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:px-5",
        showClient ? "lg:grid-cols-[13rem_minmax(0,1.3fr)_minmax(0,1fr)_1rem]" : "lg:grid-cols-[7rem_minmax(0,1.3fr)_minmax(0,1fr)_1rem]"
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        {showClient ? <ClientMark clientId={record.client_id} size="md" /> : null}
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium text-foreground">{showClient ? record.client_name : STAGE_NAME[stage]}</span>
          {label.length > 0 ? <span className="block truncate text-xs text-muted-foreground">{label.join(" · ")}</span> : null}
        </span>
      </span>
      <PathTrack path={path} />
      <span className="min-w-0">
        {step ? <span className="block text-xs text-muted-foreground sm:hidden">{step.name}</span> : null}
        <span className="block truncate text-sm font-medium text-foreground">{current ? current.step.name : restLabel(status)}</span>
        {current ? (
          <span className="mt-1 flex items-center gap-2">
            <ActorPill actor={current.step.actor} />
            <DueLabel step={current} />
          </span>
        ) : null}
      </span>
      <ChevronRight aria-hidden="true" className="hidden size-4 text-subtle-foreground group-hover:text-foreground lg:block" />
    </Link>
  )
}

/** Feita (à mão, com quem e quando, ou pelos dados) ou pulada. */
function DoneMeta({ step }: { step: StepStatus }) {
  const { profileById } = useWorkspace()
  const who = step.by ? profileById.get(step.by) : null
  const day = step.at ? ` em ${formatDayMonth(step.at)}` : ""
  if (step.status === "not_applicable") return <>Pulada{who ? ` por ${firstName(who.full_name)}` : ""}</>
  if (step.source === "auto") return <>Marcada sozinha{day}</>
  return (
    <>
      Feita{who ? ` por ${firstName(who.full_name)}` : ""}
      {day}
    </>
  )
}

/** Uma tarefa: marcar, o que é, com quem está, o prazo e onde se faz. */
export function StepRow({ status, step }: { status: JourneyStatus; step: StepStatus }) {
  const [isPending, startTransition] = useTransition()
  const { step: def } = step
  const resolved = step.status !== "pending"
  const current = step === status.current
  // A resposta da renovação sai dos botões "Renovou" e "Não vai renovar".
  const decided = def.key === "renewal_decision"

  function mark(state: JourneyMarkState) {
    startTransition(async () => {
      const result = await markStep({ journey_id: status.record.id, step_key: def.key, state })
      if (!result.ok) toast.error(result.error)
      else if (result.data.advanced) toast.success(`Pronto: agora é ${JOURNEY_PHASE_LABEL[result.data.advanced]}`)
    })
  }

  return (
    <li className={cn("flex items-start gap-3 px-4 py-3 sm:px-5", current && "bg-brand-soft/50", isPending && "opacity-60")}>
      <button
        type="button"
        role="checkbox"
        aria-checked={resolved}
        aria-label={def.name}
        disabled={isPending || decided}
        onClick={() => mark(resolved ? "open" : "done")}
        className={cn(
          "relative mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border outline-none transition-colors after:absolute after:-inset-3 focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-default",
          step.status === "done" && "border-primary bg-primary text-primary-foreground",
          step.status === "not_applicable" && "border-foreground/20 text-subtle-foreground",
          !resolved && "border-foreground/35 hover:border-primary"
        )}
      >
        {step.status === "done" ? <Check className="size-3" strokeWidth={3} /> : step.status === "not_applicable" ? <Minus className="size-3" /> : null}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-2 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm leading-5 font-medium", resolved ? "text-muted-foreground" : "text-foreground")}>{def.name}</p>
          <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{resolved ? <DoneMeta step={step} /> : def.description}</p>
        </div>
        {resolved ? null : (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <ActorPill actor={def.actor} />
            <DueLabel step={step} />
            {canSkip(def) ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground"
                title="Não vale para este cliente"
                disabled={isPending}
                onClick={() => mark("not_applicable")}
              >
                Pular
              </Button>
            ) : null}
            {def.place ? (
              <Button asChild variant={current ? "default" : "outline"} size="sm" className="h-7 gap-1 px-3 text-xs shadow-none">
                <Link href={placeHref(def.place, status)}>
                  Abrir
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </li>
  )
}
