"use client"

import { CheckCheck, ExternalLink, PencilLine, Plus, RotateCcw, Send, TriangleAlert, Unlink, Workflow } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useId, useState, useTransition, type ReactNode } from "react"
import { toast } from "sonner"

import { DatePicker } from "@/components/date-picker"
import { EmptyPanel } from "@/components/empty-panel"
import { PageBody, PageContainer, PageHeader, PageToolbar } from "@/components/layout/page"
import { SegmentedControl } from "@/components/segmented-control"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { publishLabel } from "@/features/content/logic"
import { ClientMark, StageDot } from "@/features/content/post-meta"
import { TITLE_MAX } from "@/features/content/validation"
import { MonthNav } from "@/features/finance/finance-ui"
import {
  closeStrategy,
  createLinkedPost,
  createStrategy,
  linkPost,
  reopenStrategy,
  saveStrategy,
  sendStrategy,
} from "@/features/strategy/actions"
import {
  bestStageFor,
  changesKeyParts,
  currentApproval,
  formatFits,
  GOAL_MAX,
  IDEA_MAX,
  missingToSend,
  MODEL_SUGGESTIONS,
  MODELS_MAX,
  monthName,
  monthWeeks,
  NAME_MAX,
  openComments,
  partLabel,
  pendingItems,
  REASON_MAX,
  STAGE_FORMATS,
  STAGE_ROLE,
  stageFormatLabel,
  stageName,
  STRATEGY_STAGES,
  strategyModels,
  TEXT_MAX,
  weekOfDate,
  type Pending,
  type PostLink,
  type Strategy,
  type StrategyFields,
  type StrategyFocus,
  type StrategyPart,
  type StrategyPost,
  type StrategyStage,
} from "@/features/strategy/logic"
import type { ClientStrategy, StrategySummary } from "@/features/strategy/queries"
import { showPart, StrategyBadge, StrategyCanvas } from "@/features/strategy/strategy-canvas"
import { useWorkspace } from "@/features/workspace/workspace-provider"
import { formatRange, formatShortDate, toDateKey } from "@/lib/dates"
import { CONTENT_FORMAT_LABEL, CONTENT_FORMATS, CONTENT_STAGE_LABEL } from "@/lib/labels"
import { foldText } from "@/lib/text"
import type { ActionResult, ContentFormat, DateKey } from "@/lib/types"
import { cn } from "@/lib/utils"

/*
 * Estratégia do mês (equipe): a visão geral dos clientes no mês ou, com um
 * cliente escolhido, o canvas dele. Tocar numa parte edita; tocar num post
 * muda a etapa, a semana e o motivo.
 */

const ALL = "all"

function strategyHref(clientId: string | null, month: DateKey): string {
  const mes = `mes=${month.slice(0, 7)}`
  return clientId ? `/estrategia?cliente=${clientId}&${mes}` : `/estrategia?${mes}`
}

export function StrategyView({
  month,
  today,
  clientId,
  summaries,
  detail,
}: {
  /** Primeiro dia do mês. */
  month: DateKey
  today: DateKey
  /** Sem cliente, a visão geral. */
  clientId: string | null
  summaries: StrategySummary[]
  detail: ClientStrategy | null
}) {
  const router = useRouter()
  const { clients } = useWorkspace()
  const options = clients.filter((client) => client.active || client.id === clientId)

  return (
    <PageContainer>
      <PageHeader
        title={
          <>
            Estratégia do <em>mês</em>
          </>
        }
        description="Do objetivo até cada post: o que o mês precisa conseguir e por quê"
      />
      <PageToolbar className="justify-between">
        <Select value={clientId ?? ALL} onValueChange={(value) => router.push(strategyHref(value === ALL ? null : value, month), { scroll: false })}>
          <SelectTrigger aria-label="Cliente" className="min-w-52 max-sm:w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os clientes</SelectItem>
            {options.map((client) => (
              <SelectItem key={client.id} value={client.id}>
                <ClientMark clientId={client.id} size="xs" />
                {client.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <MonthNav period={month} current={`${today.slice(0, 7)}-01`} basePath="/estrategia" hrefFor={(target) => strategyHref(clientId, target)} />
      </PageToolbar>
      <PageBody className="gap-5">
        {clientId === null ? (
          <Overview month={month} summaries={summaries} />
        ) : detail?.strategy ? (
          <Board key={detail.strategy.id} strategy={detail.strategy} unlinked={detail.unlinked} today={today} />
        ) : (
          <EmptyMonth clientId={clientId} month={month} today={today} />
        )}
      </PageBody>
    </PageContainer>
  )
}

/** Uma ação do servidor: espera, mostra o erro e chama `done` se deu certo. */
function useAction() {
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  function run<T>(action: () => Promise<ActionResult<T>>, done: (data: T) => void) {
    setError(null)
    start(async () => {
      const result = await action()
      if (result.ok) done(result.data)
      else setError(result.error)
    })
  }
  return { error, pending, run }
}

function ErrorText({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  ) : null
}

/* ------------------------------------------------------------------ */
/* Visão geral e mês sem estratégia                                    */
/* ------------------------------------------------------------------ */

function Overview({ month, summaries }: { month: DateKey; summaries: StrategySummary[] }) {
  const { clients } = useWorkspace()
  const byClient = new Map(summaries.map((item) => [item.client_id, item]))
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {clients
        .filter((client) => client.active || byClient.has(client.id))
        .map((client) => {
          const item = byClient.get(client.id)
          return (
            <li key={client.id}>
              <Link
                href={strategyHref(client.id, month)}
                className="flex h-full items-center gap-3 rounded-2xl border bg-card p-4 transition-colors outline-none hover:border-glow/60 focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <ClientMark clientId={client.id} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{client.name}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    {!item ? "Sem estratégia neste mês" : item.posts === 1 ? "1 post" : `${item.posts} posts`}
                    {item && item.emptyStages > 0 ? (
                      <span className="flex items-center gap-1 text-attention-ink">
                        <TriangleAlert aria-hidden="true" className="size-3" />
                        {item.emptyStages === 1 ? "1 etapa sem post" : `${item.emptyStages} etapas sem post`}
                      </span>
                    ) : null}
                  </span>
                </span>
                {item ? <StrategyBadge status={item.status} /> : <Plus aria-hidden="true" className="size-4 text-muted-foreground" />}
              </Link>
            </li>
          )
        })}
    </ul>
  )
}

function EmptyMonth({ clientId, month, today }: { clientId: string; month: DateKey; today: DateKey }) {
  const { clientById } = useWorkspace()
  const { error, pending, run } = useAction()
  return (
    <EmptyPanel
      icon={Workflow}
      title={`${clientById.get(clientId)?.name ?? "Este cliente"} ainda não tem a estratégia de ${monthName(month, today)}`}
      action={
        <Button disabled={pending} onClick={() => run(() => createStrategy(clientId, month), () => toast.success("Rascunho criado"))}>
          <Plus />
          {pending ? "Criando…" : "Criar estratégia"}
        </Button>
      }
    >
      Comece pelo objetivo, diga com quem o mês fala e dê uma ideia para cada semana. Depois, ligue os posts às etapas. O cliente só vê
      quando você enviar.
      <ErrorText>{error}</ErrorText>
    </EmptyPanel>
  )
}

/* ------------------------------------------------------------------ */
/* O canvas de um cliente                                              */
/* ------------------------------------------------------------------ */

type OpenDialog = { kind: "edit"; part: StrategyPart | "models" } | { kind: "post"; post: StrategyPost } | { kind: "add"; stage: StrategyStage }

function Board({ strategy, unlinked, today }: { strategy: Strategy; unlinked: StrategyPost[]; today: DateKey }) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [focus, setFocus] = useState<StrategyFocus | null>(null)
  const closed = strategy.status === "closed"
  const comments = openComments(strategy)
  // O que não tem cartão no quadro: o comentário geral e o de um post que saiu da estratégia.
  const loose = [...comments].filter(
    ([part]) => part === "general" || (part.startsWith("post_") && !strategy.posts.some((post) => `post_${post.id}` === part))
  )
  const close = () => setDialog(null)
  const dated = closed ? [] : unlinked.filter((post) => post.publish_on !== null)

  return (
    <>
      <StatusBar
        strategy={strategy}
        today={today}
        loose={loose}
        pending={closed ? [] : pendingItems(strategy, dated)}
        onShow={(part) => {
          // Com tudo aceso, a parte está na tela: só então dá para rolar até ela.
          setFocus(null)
          requestAnimationFrame(() => showPart(part))
        }}
        onEdit={closed ? undefined : () => setDialog({ kind: "edit", part: "objective" })}
      />
      <StrategyCanvas
        strategy={strategy}
        today={today}
        focus={focus}
        onFocus={setFocus}
        comments={comments}
        onPart={closed ? undefined : (part) => setDialog({ kind: "edit", part })}
        partAction="Editar"
        onPost={(post) => setDialog({ kind: "post", post })}
        postStatus={(post) => (
          <>
            <StageDot stage={post.stage} />
            {CONTENT_STAGE_LABEL[post.stage]}
          </>
        )}
        onAdd={closed ? undefined : (stage) => setDialog({ kind: "add", stage })}
        onModels={closed ? undefined : () => setDialog({ kind: "edit", part: "models" })}
        unlinked={dated}
      />
      <History strategy={strategy} today={today} />
      <Dialog open={dialog !== null} onOpenChange={(open) => (open ? null : close())}>
        {dialog?.kind === "edit" ? <EditDialog strategy={strategy} part={dialog.part} onDone={close} /> : null}
        {dialog?.kind === "post" ? <PostDialog strategy={strategy} post={dialog.post} unlinked={unlinked} today={today} onDone={close} /> : null}
        {dialog?.kind === "add" ? <PostDialog strategy={strategy} stage={dialog.stage} unlinked={unlinked} today={today} onDone={close} /> : null}
      </Dialog>
    </>
  )
}

function statusText(strategy: Strategy, today: DateKey): string {
  const approval = currentApproval(strategy)
  const approved = approval ? `Aprovada por ${approval.author_name} em ${formatShortDate(toDateKey(approval.created_at), today)}.` : ""
  switch (strategy.status) {
    case "draft":
      return "O cliente só vê depois que você enviar."
    case "awaiting_approval":
      return "O cliente foi avisado. A resposta dele chega nas suas notificações."
    case "changes_requested": {
      const review = strategy.reviews[0]
      return review
        ? `${review.author_name} pediu ajuste em ${formatShortDate(toDateKey(review.created_at), today)}. Os comentários estão em cada parte.`
        : "O cliente pediu ajuste."
    }
    case "approved":
      return `${approved} Mudar o objetivo, o público ou a ideia de uma semana volta para aprovação.`
    case "closed":
      return approved
  }
}

function StatusBar({
  strategy,
  today,
  loose,
  pending: missing,
  onShow,
  onEdit,
}: {
  strategy: Strategy
  today: DateKey
  loose: [StrategyPart, string[]][]
  pending: Pending[]
  onShow: (part: Pending["targets"][number]["part"]) => void
  onEdit?: () => void
}) {
  const { error, pending, run } = useAction()
  const [confirming, setConfirming] = useState(false)
  const howMany = missing.length === 1 ? "1 pendência" : `${missing.length} pendências`
  const act = (action: (id: string) => Promise<ActionResult>, done: string) => run(() => action(strategy.id), () => toast.success(done))
  const send = () => act(sendStrategy, "Estratégia enviada para o cliente")
  return (
    <section aria-label="Situação" className="rounded-2xl border bg-card p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <StrategyBadge status={strategy.status} />
        <p className="min-w-0 flex-1 text-[13.5px] leading-5 text-muted-foreground">
          {missing.length > 0 ? <strong className="font-semibold text-attention-ink">{howMany}. </strong> : null}
          {statusText(strategy, today)}
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          {onEdit ? (
            <Button variant="outline" size="sm" onClick={onEdit}>
              <PencilLine />
              Editar textos
            </Button>
          ) : null}
          {strategy.status === "draft" || strategy.status === "changes_requested" ? (
            <Button size="sm" disabled={pending} 
              // Com texto em branco nem adianta confirmar: a resposta diz o que falta preencher.
              onClick={() => (missing.length > 0 && !missingToSend(strategy) ? setConfirming(true) : send())}
            >
              <Send />
              {strategy.status === "draft" ? "Enviar para aprovação" : "Reenviar para aprovação"}
            </Button>
          ) : null}
          {strategy.status === "approved" ? (
            <Button variant="outline" size="sm" disabled={pending} onClick={() => act(closeStrategy, "Estratégia encerrada")}>
              <CheckCheck />
              Encerrar mês
            </Button>
          ) : null}
          {strategy.status === "closed" ? (
            <Button variant="outline" size="sm" disabled={pending} onClick={() => act(reopenStrategy, "Estratégia reaberta")}>
              <RotateCcw />
              Reabrir
            </Button>
          ) : null}
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      {missing.length > 0 ? (
        <ul aria-label="Pendências" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t pt-3 text-[13px]">
          {missing.map(({ label, targets }) => (
            <li key={label} className="flex max-w-full flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0 text-attention-ink" />
                {label}
              </span>
              {targets.map((target) => (
                <button
                  key={target.part}
                  type="button"
                  title="Mostrar no quadro"
                  onClick={() => onShow(target.part)}
                  className="max-w-60 cursor-pointer truncate rounded-full border border-attention-line/35 bg-attention-soft px-2.5 py-0.5 font-medium text-attention-ink outline-none transition-colors hover:border-attention-line focus-visible:ring-[3px] focus-visible:ring-ring/40 max-md:py-1.5"
                >
                  {target.label}
                </button>
              ))}
            </li>
          ))}
        </ul>
      ) : null}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Enviar com {howMany}?</AlertDialogTitle>
            <AlertDialogDescription>
              O cliente vai ver a estratégia assim: {missing.map((item) => `${item.label.toLocaleLowerCase("pt-BR")} (${item.targets.map((target) => target.label).join(", ")})`).join("; ")}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={send}>Enviar mesmo assim</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {loose.length > 0 ? (
        <ul className="mt-3 space-y-1.5 border-t pt-3 text-[13px] leading-5">
          {loose.map(([part, bodies]) => (
            <li key={part} className="whitespace-pre-line text-foreground">
              <span className="font-medium text-warning-ink">{partLabel(strategy, part)}:</span> {bodies.join("\n")}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

/** As respostas do cliente, da mais nova para a mais antiga: quem, quando e o que disse. */
function History({ strategy, today }: { strategy: Strategy; today: DateKey }) {
  if (strategy.reviews.length === 0) return null
  return (
    <details className="rounded-2xl border bg-card px-4 py-3 text-[13px]">
      <summary className="cursor-pointer font-medium text-foreground">Respostas do cliente ({strategy.reviews.length})</summary>
      <ol className="mt-3 space-y-3">
        {strategy.reviews.map((review) => (
          <li key={review.id} className="border-t pt-3">
            <p className="text-foreground">
              <span className="font-medium">{review.author_name}</span> {review.decision === "approved" ? "aprovou" : "pediu ajuste"} em{" "}
              <span className="tabular-nums">{formatShortDate(toDateKey(review.created_at), today)}</span>
            </p>
            {review.comments.map((comment, index) => (
              <p key={index} className="mt-1 leading-5 whitespace-pre-line text-muted-foreground">
                <span className="text-foreground">{partLabel(strategy, comment.part)}:</span> {comment.body}
              </p>
            ))}
          </li>
        ))}
      </ol>
    </details>
  )
}

/* ------------------------------------------------------------------ */
/* Diálogos                                                            */
/* ------------------------------------------------------------------ */

const DIALOG = "max-h-[90svh] overflow-y-auto sm:max-w-xl"

function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-xs font-medium text-foreground">
        {label}
        {hint ? <span className="font-normal text-muted-foreground tabular-nums">{hint}</span> : null}
      </label>
      {children(id)}
    </div>
  )
}

function EditDialog({ strategy, part, onDone }: { strategy: Strategy; part: StrategyPart | "models"; onDone: () => void }) {
  const { error, pending, run } = useAction()
  const weeks = monthWeeks(strategy.month)
  const [fields, setFields] = useState<StrategyFields>(() => ({
    objective: strategy.objective,
    audience: strategy.audience,
    measures: strategy.measures,
    week_ideas: weeks.map((_, index) => strategy.week_ideas[index] ?? ""),
    discover_name: strategy.discover_name,
    trust_name: strategy.trust_name,
    call_name: strategy.call_name,
    discover_goal: strategy.discover_goal,
    trust_goal: strategy.trust_goal,
    call_goal: strategy.call_goal,
    models: strategyModels(strategy),
  }))
  const set = (patch: Partial<StrategyFields>) => setFields((current) => ({ ...current, ...patch }))
  const before: StrategyFields = { ...strategy, week_ideas: weeks.map((_, index) => strategy.week_ideas[index] ?? "") }
  const asksAgain = strategy.status === "approved" && changesKeyParts(before, fields)

  const text = (key: "objective" | "audience" | "measures", label: string, placeholder: string) => (
    <Field label={label}>
      {(id) => (
        <Textarea
          id={id}
          rows={3}
          autoFocus={part === key}
          maxLength={TEXT_MAX}
          placeholder={placeholder}
          value={fields[key] ?? ""}
          onChange={(event) => set({ [key]: event.target.value })}
        />
      )}
    </Field>
  )

  return (
    <DialogContent className={DIALOG}>
      <DialogHeader>
        <DialogTitle>Editar estratégia</DialogTitle>
        <DialogDescription>Do objetivo aos modelos: o que o mês precisa conseguir e como.</DialogDescription>
      </DialogHeader>
      <form
        id="estrategia-textos"
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          run(
            () => saveStrategy(strategy.id, fields),
            (status) => {
              onDone()
              toast.success(
                strategy.status === "approved" && status === "awaiting_approval" ? "Salvo. A estratégia voltou para aprovação" : "Estratégia salva"
              )
            }
          )
        }}
      >
        {text("objective", "Objetivo", "Ex.: Fazer 40 pessoas novas agendarem a primeira visita.")}
        {text("audience", "Público", "Ex.: Quem mora no bairro e ainda toma café em casa.")}
        {text("measures", "O que vamos medir", "Ex.: Alcance fora da base, salvamentos e mensagens no direct.")}
        <fieldset className="space-y-3">
          <legend className="mb-2 eyebrow text-muted-foreground">Ideia de cada semana</legend>
          {weeks.map((week, index) => (
            <Field key={week.start} label={`Semana ${index + 1}`} hint={formatRange(week)}>
              {(id) => (
                <Textarea
                  id={id}
                  rows={2}
                  autoFocus={part === `week_${index + 1}`}
                  maxLength={IDEA_MAX}
                  value={fields.week_ideas[index] ?? ""}
                  onChange={(event) => set({ week_ideas: fields.week_ideas.map((idea, at) => (at === index ? event.target.value : idea)) })}
                />
              )}
            </Field>
          ))}
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-2 eyebrow text-muted-foreground">Etapas e mini sucessos</legend>
          {STRATEGY_STAGES.map((stage, index) => (
            <div key={stage} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <Field label={`Etapa ${index + 1}`}>
                {(id) => (
                  <Input
                    id={id}
                    maxLength={NAME_MAX}
                    title={STAGE_ROLE[stage]}
                    value={fields[`${stage}_name`]}
                    onChange={(event) => set({ [`${stage}_name`]: event.target.value })}
                  />
                )}
              </Field>
              <Field label="Mini sucesso">
                {(id) => (
                  <Input
                    id={id}
                    autoFocus={part === `stage_${stage}`}
                    maxLength={GOAL_MAX}
                    placeholder={GOAL_EXAMPLE[stage]}
                    value={fields[`${stage}_goal`] ?? ""}
                    onChange={(event) => set({ [`${stage}_goal`]: event.target.value })}
                  />
                )}
              </Field>
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend className="mb-2 eyebrow text-muted-foreground">Modelos do mês</legend>
          <ModelPicker value={fields.models} onChange={(models) => set({ models })} options={MODEL_SUGGESTIONS} autoFocus={part === "models"} />
        </fieldset>
        {asksAgain ? (
          <p className="flex gap-2 rounded-xl border border-attention-line/30 bg-attention-soft px-3 py-2 text-[13px] leading-5 text-attention-ink">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            O cliente já aprovou esta parte. Ao salvar, a estratégia volta para aprovação e ele é avisado.
          </p>
        ) : null}
        <ErrorText>{error}</ErrorText>
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" form="estrategia-textos" disabled={pending}>
          {pending ? "Salvando…" : asksAgain ? "Salvar e pedir aprovação" : "Salvar"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}

/** Exemplos de mini sucesso: o sinal que mostra que a etapa funcionou. */
const GOAL_EXAMPLE: Record<StrategyStage, string> = {
  discover: "Ex.: 200 envios nos Reels",
  trust: "Ex.: 80 salvamentos e 30 visitas ao perfil",
  call: "Ex.: 40 mensagens no direct",
}

/** Escolhe modelos pelas pílulas ou escreve outro. Com `single`, um só (tocar de novo tira). */
function ModelPicker({
  value,
  onChange,
  options,
  single = false,
  autoFocus,
}: {
  value: string[]
  onChange: (value: string[]) => void
  options: readonly string[]
  single?: boolean
  autoFocus?: boolean
}) {
  const [other, setOther] = useState("")
  const same = (a: string) => (b: string) => foldText(a) === foldText(b)
  const shown = [...options, ...value.filter((model) => !options.some(same(model)))]

  function toggle(model: string) {
    if (value.some(same(model))) onChange(value.filter((item) => !same(model)(item)))
    else if (single) onChange([model])
    else if (value.length < MODELS_MAX) onChange([...value, model])
  }

  function add() {
    const name = other.replace(/\s+/g, " ").trim()
    if (name && !value.some(same(name))) toggle(shown.find(same(name)) ?? name)
    setOther("")
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((model) => {
        const on = value.some(same(model))
        return (
          <button
            key={model}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(model)}
            className={cn(
              "inline-flex h-8 max-w-full cursor-pointer items-center rounded-full border px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
              on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="truncate">{model}</span>
          </button>
        )
      })}
      <Input
        aria-label="Outro modelo"
        placeholder="Outro modelo"
        maxLength={NAME_MAX}
        autoFocus={autoFocus}
        value={other}
        onChange={(event) => setOther(event.target.value)}
        // Sair do campo também guarda: ninguém perde o que escreveu por não ter apertado Enter.
        onBlur={add}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return
          event.preventDefault()
          add()
        }}
        className="h-8 w-36 text-[13px]"
      />
    </div>
  )
}

/** O formato combina com a etapa? É só um aviso: quem decide é a pessoa. */
function FormatNote({ strategy, stage, format }: { strategy: Strategy; stage: StrategyStage; format: ContentFormat }) {
  const best = bestStageFor(format)
  if (formatFits(format, stage) || !best) {
    return format === "text" ? null : <p className="text-xs leading-5 text-muted-foreground">{STAGE_FORMATS[stage].why}</p>
  }
  return (
    <p className="text-xs leading-5 text-attention-ink">
      {CONTENT_FORMAT_LABEL[format]} costuma render mais em {stageName(strategy, best)}. Para {stageName(strategy, stage)}, prefira{" "}
      {stageFormatLabel(stage)}.
    </p>
  )
}

/** Um post na estratégia: com `post`, muda onde ele está; sem, escolhe um que já existe ou cria. */
function PostDialog({
  strategy,
  post,
  stage: initialStage = "discover",
  unlinked,
  today,
  onDone,
}: {
  strategy: Strategy
  post?: StrategyPost
  stage?: StrategyStage
  unlinked: StrategyPost[]
  today: DateKey
  onDone: () => void
}) {
  const { error, pending, run } = useAction()
  const linked = post?.strategy_stage != null
  const locked = strategy.status === "closed"
  const [source, setSource] = useState<"existing" | "new">(unlinked.length > 0 ? "existing" : "new")
  const [existingId, setExistingId] = useState("")
  const [title, setTitle] = useState("")
  const [publishOn, setPublishOn] = useState<DateKey | null>(null)
  const [stage, setStage] = useState<StrategyStage>(post?.strategy_stage ?? initialStage)
  // Enquanto ninguém escolhe o formato, ele é o que mais rende na etapa.
  const [chosenFormat, setFormat] = useState<ContentFormat | null>(null)
  const format = chosenFormat ?? STAGE_FORMATS[stage].formats[0]!
  const [chosenWeek, setChosenWeek] = useState<number | null>(post?.strategy_week ?? null)
  const [reason, setReason] = useState(post?.strategy_reason ?? "")
  const [model, setModel] = useState(post?.strategy_model ?? null)
  const models = strategyModels(strategy)

  const target = post ?? (source === "existing" ? unlinked.find((item) => item.id === existingId) : undefined)
  // Enquanto ninguém escolhe a semana, ela segue a data do post.
  const week = chosenWeek ?? weekOfDate(strategy.month, target ? target.publish_on : publishOn) ?? 1

  function submit() {
    const link: PostLink = { strategy_id: strategy.id, strategy_stage: stage, strategy_week: week, strategy_reason: reason, strategy_model: model }
    run<unknown>(
      async () => {
        if (target) return linkPost(target.id, link)
        if (!post && source === "existing") return { ok: false, error: "Escolha o post." }
        return createLinkedPost({ client_id: strategy.client_id, title, format, publish_on: publishOn }, link)
      },
      () => {
        onDone()
        toast.success(linked ? "Post atualizado" : `Post em ${stageName(strategy, stage)}`)
      }
    )
  }

  return (
    <DialogContent className={DIALOG}>
      <DialogHeader>
        <DialogTitle className="pr-8 break-words">{post ? post.title : `Post em ${stageName(strategy, stage)}`}</DialogTitle>
        <DialogDescription>
          {post
            ? `${CONTENT_FORMAT_LABEL[post.format]} · ${publishLabel(post, today)} · ${CONTENT_STAGE_LABEL[post.stage]}`
            : "Use um post que já existe ou crie um novo."}
        </DialogDescription>
      </DialogHeader>
      <form
        id="estrategia-post"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <fieldset disabled={locked} className="space-y-4">
          {!post && unlinked.length > 0 ? (
            <SegmentedControl
              aria-label="De onde vem o post"
              value={source}
              onValueChange={setSource}
              options={[
                { value: "existing", label: "Já existe" },
                { value: "new", label: "Novo post" },
              ]}
            />
          ) : null}
          {post ? null : source === "existing" ? (
            <Field label="Post">
              {(id) => (
                <Select value={existingId} onValueChange={setExistingId}>
                  <SelectTrigger id={id} className="w-full">
                    <SelectValue placeholder="Escolha o post" />
                  </SelectTrigger>
                  <SelectContent>
                    {unlinked.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        <span className="truncate">{item.title}</span>
                        <span className="text-muted-foreground tabular-nums">{publishLabel(item, today)}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          ) : (
            <>
              <Field label="Título">
                {(id) => <Input id={id} autoFocus maxLength={TITLE_MAX} value={title} onChange={(event) => setTitle(event.target.value)} />}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Formato">
                  {(id) => (
                    <Select value={format} onValueChange={(value) => setFormat(value as ContentFormat)}>
                      <SelectTrigger id={id} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONTENT_FORMATS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {CONTENT_FORMAT_LABEL[option]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Field>
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-foreground">Data</span>
                  <DatePicker
                    value={publishOn}
                    onChange={setPublishOn}
                    today={today}
                    renderValue={(value) => formatShortDate(value, today)}
                    placeholder="Sem data"
                    clearLabel="Sem data"
                    aria-label="Data"
                    className="h-9 w-full justify-start border bg-card px-3"
                  />
                </div>
              </div>
            </>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Etapa">
              {(id) => (
                <Select value={stage} onValueChange={(value) => setStage(value as StrategyStage)}>
                  <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STRATEGY_STAGES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {stageName(strategy, option)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Semana">
              {(id) => (
                <Select value={String(week)} onValueChange={(value) => setChosenWeek(Number(value))}>
                  <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {monthWeeks(strategy.month).map((range, index) => (
                      <SelectItem key={range.start} value={String(index + 1)}>
                        Semana {index + 1}
                        <span className="text-muted-foreground tabular-nums">
                          {Number(range.start.slice(8))} a {Number(range.end.slice(8))}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          </div>
          {target || source === "new" ? <FormatNote strategy={strategy} stage={stage} format={target?.format ?? format} /> : null}
          <div role="group" aria-label="Modelo" className="space-y-1.5">
            <span className="block text-xs font-medium text-foreground">Modelo</span>
            <ModelPicker
              single
              value={model ? [model] : []}
              onChange={(value) => setModel(value[0] ?? null)}
              options={models.length > 0 ? models : MODEL_SUGGESTIONS}
            />
          </div>
          <Field label="Por que este post existe" hint="O cliente lê">
            {(id) => (
              <Textarea
                id={id}
                rows={3}
                maxLength={REASON_MAX}
                placeholder="Ex.: Mostra a torra para quem acha que café é tudo igual."
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </Field>
        </fieldset>
        <ErrorText>{error}</ErrorText>
      </form>
      <DialogFooter className="sm:justify-between">
        <div className="flex gap-2">
          {post ? (
            <Button variant="ghost" asChild>
              <Link href={`/conteudo?post=${post.id}`}>
                <ExternalLink />
                Abrir post
              </Link>
            </Button>
          ) : null}
          {post && linked && !locked ? (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() =>
                run(
                  () => linkPost(post.id, null),
                  () => {
                    onDone()
                    toast.success("Post fora da estratégia. Ele continua no Conteúdo")
                  }
                )
              }
            >
              <Unlink />
              Tirar daqui
            </Button>
          ) : null}
        </div>
        {locked ? null : (
          <Button type="submit" form="estrategia-post" disabled={pending}>
            {pending ? "Salvando…" : linked ? "Salvar" : "Pôr na estratégia"}
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}
