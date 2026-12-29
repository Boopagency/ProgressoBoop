"use client"

import { ArrowRight, CalendarDays, Check, ChevronDown, MoreHorizontal } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { advancePhase, decideRenewal, endJourney, setContractEnd } from "@/features/journey/actions"
import { JOURNEY_LINE_LABEL } from "@/features/journey/catalog"
import { ActorPill, restLabel, StepRow } from "@/features/journey/journey-ui"
import { RENEWAL_NOTICE_DAYS, type JourneyPathStep, type JourneyStatus } from "@/features/journey/logic"
import { formatShortDate } from "@/lib/dates"
import type { ActionResult, DateKey } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Um cliente: os passos empilhados, com o atual aberto e as tarefas dele. */
export function JourneyDetail({ status, today }: { status: JourneyStatus; today: DateKey }) {
  const { record, path } = status
  const [dialog, setDialog] = useState<"contract" | "renewed" | null>(null)
  const [isPending, startTransition] = useTransition()
  const soon = status.contract_days !== null && status.contract_days <= RENEWAL_NOTICE_DAYS
  const at = path.findIndex((step) => step.state === "current")

  function run(task: () => Promise<ActionResult<unknown>>, success: string) {
    startTransition(async () => {
      const result = await task()
      if (result.ok) toast.success(success)
      else toast.error(result.error)
    })
  }
  const advance = (success: string) => run(() => advancePhase(record.id), success)

  return (
    <section aria-label={JOURNEY_LINE_LABEL[record.line]} className={cn("max-w-[1080px] space-y-3", isPending && "opacity-70")}>
      <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          {record.line === "traffic" ? `${JOURNEY_LINE_LABEL.traffic} · ` : ""}
          {at >= 0 ? (
            <>
              <span className="font-medium text-foreground">
                Passo {at + 1} de {path.length}
              </span>
              : {path[at]!.name}
            </>
          ) : (
            <span className="font-medium text-foreground">{restLabel(status)}</span>
          )}
          <ContractEnd status={status} soon={soon} today={today} />
        </p>
        {record.phase === "renewal" ? (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => run(() => decideRenewal({ journey_id: record.id, renewed: false }), "Saída iniciada")}
            >
              Não vai renovar
            </Button>
            <Button size="sm" disabled={isPending} onClick={() => setDialog("renewed")}>
              Renovou
            </Button>
          </>
        ) : record.phase === "ongoing" && soon ? (
          <Button size="sm" disabled={isPending} onClick={() => advance("Renovação iniciada")}>
            Iniciar renovação
            <ArrowRight />
          </Button>
        ) : status.complete && record.phase !== "ongoing" ? (
          <Button size="sm" disabled={isPending} onClick={() => advance("Pronto")}>
            {record.phase === "entry" ? "Começar o onboarding" : record.phase === "onboarding" ? "Passar para o ongoing" : "Encerrar"}
            <ArrowRight />
          </Button>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" aria-label="Mais ações">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={() => setDialog("contract")}>
              <CalendarDays />
              Fim do contrato…
            </DropdownMenuItem>
            {record.phase === "ongoing" && !soon ? (
              <DropdownMenuItem onSelect={() => advance("Renovação iniciada")}>
                <ArrowRight />
                Iniciar renovação
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            {/* Dá para recomeçar depois por "Começar com um cliente". */}
            <DropdownMenuItem variant="destructive" onSelect={() => run(() => endJourney(record.id), "Acompanhamento encerrado")}>
              Encerrar acompanhamento
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ol className="space-y-3">
        {path.map((step, index) => (
          <li key={step.name}>
            <PathStep step={step} number={index + 1} status={status} />
          </li>
        ))}
      </ol>

      <Dialog open={dialog !== null} onOpenChange={(open) => (open ? null : setDialog(null))}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{dialog === "renewed" ? "Renovou" : "Fim do contrato"}</DialogTitle>
            <DialogDescription>
              {dialog === "renewed"
                ? "O cliente volta para o ongoing. Informe o novo fim do contrato, se houver."
                : "Sem data aqui, vale o fim das recorrências do Financeiro. O aviso sai 30 dias antes."}
            </DialogDescription>
          </DialogHeader>
          {dialog ? (
            <DateForm
              initial={dialog === "renewed" ? null : record.contract_ends_on}
              today={today}
              onSave={(value) => {
                setDialog(null)
                if (dialog === "renewed") {
                  run(() => decideRenewal({ journey_id: record.id, renewed: true, contract_ends_on: value }), "Renovado: de volta ao ongoing")
                } else {
                  run(() => setContractEnd({ journey_id: record.id, contract_ends_on: value }), "Fim do contrato salvo")
                }
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}

function ContractEnd({ status, soon, today }: { status: JourneyStatus; soon: boolean; today: DateKey }) {
  const { contract_ends_on: end, contract_days: left } = status
  if (!end || left === null) return null
  return (
    <span className={cn("whitespace-nowrap", soon && "font-medium text-warning-ink")}>
      {" · "}
      {left < 0 ? "Contrato acabou em" : "Contrato até"} {formatShortDate(end, today)}
      {soon && left >= 0 ? ` (${left === 1 ? "falta 1 dia" : `faltam ${left} dias`})` : ""}
    </span>
  )
}

/** Um passo: abre com as tarefas. O atual já vem aberto; ao terminar, fecha e abre o próximo. */
function PathStep({ step, number, status }: { step: JourneyPathStep; number: number; status: JourneyStatus }) {
  const done = step.state === "done"
  const count = step.steps.filter((item) => item.status !== "pending").length
  return (
    <details open={step.state === "current"} className={cn("group overflow-hidden rounded-2xl border bg-card", step.state === "current" && "border-glow/50")}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset sm:px-5 [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-medium",
            done && "bg-brand-soft text-brand-ink",
            step.state === "current" && "bg-primary text-primary-foreground shadow-glow",
            step.state === "todo" && "bg-muted text-muted-foreground"
          )}
        >
          {done ? <Check className="size-4" /> : number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[17px] leading-6 font-medium text-foreground">{step.name}</span>
          <span className="block text-[13px] leading-5 text-muted-foreground">{step.outcome}</span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{done ? "Feito" : `${count} de ${step.steps.length || step.tasks.length}`}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-subtle-foreground transition-transform group-open:rotate-180" />
      </summary>
      <ul className="divide-y border-t">
        {step.steps.length > 0
          ? step.steps.map((item) => <StepRow key={item.step.key} status={status} step={item} />)
          : step.tasks.map((task) => (
              <li key={task.key} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                <span className="min-w-0 flex-1 text-sm text-muted-foreground">{task.name}</span>
                {done ? null : <ActorPill actor={task.actor} />}
              </li>
            ))}
      </ul>
      {step.steps.length === 0 && !done ? (
        <p className="border-t px-4 py-2.5 text-[13px] text-muted-foreground sm:px-5">Os prazos e as marcações abrem quando a Entrada terminar.</p>
      ) : null}
    </details>
  )
}

function DateForm({ initial, today, onSave }: { initial: DateKey | null; today: DateKey; onSave: (value: DateKey | null) => void }) {
  const [value, setValue] = useState<DateKey | null>(initial)
  return (
    <>
      <DatePicker
        value={value}
        onChange={setValue}
        today={today}
        placeholder="Sem data"
        clearLabel="Sem data"
        aria-label="Fim do contrato"
        icon={<CalendarDays className="size-4 text-muted-foreground" />}
        renderValue={(date) => <span>{formatShortDate(date, today)}</span>}
        className="h-9 w-full justify-start border border-input px-3"
      />
      <DialogFooter>
        <Button onClick={() => onSave(value)}>Salvar</Button>
      </DialogFooter>
    </>
  )
}
