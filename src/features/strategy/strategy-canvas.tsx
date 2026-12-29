"use client"

import { Gauge, Maximize, MessageSquare, Minus, PencilLine, Plus, Target, TriangleAlert, Users, X, type LucideIcon } from "lucide-react"
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { publishLabel } from "@/features/content/logic"
import { FormatIcon } from "@/features/content/post-meta"
import {
  emptyStages,
  formatFits,
  inFocus,
  monthName,
  monthWeeks,
  STAGE_FORMATS,
  STAGE_ROLE,
  stageFormatLabel,
  stageGoal,
  stageModels,
  stageName,
  STRATEGY_STAGES,
  STRATEGY_STATUS_LABEL,
  strategyModels,
  type Strategy,
  type StrategyFocus,
  type StrategyPart,
  type StrategyPost,
  type StrategyStage,
  type StrategyStatus,
} from "@/features/strategy/logic"
import { formatRange } from "@/lib/dates"
import { CONTENT_FORMAT_LABEL } from "@/lib/labels"
import type { DateKey } from "@/lib/types"
import { cn } from "@/lib/utils"

/*
 * A estratégia inteira numa tela, a mesma para a equipe e para o cliente. Em
 * cima, a faixa das semanas e dos modelos: tocar numa acende só as peças dela.
 * Embaixo, o quadro em cascata: objetivo (com o público e o que medir) →
 * etapas, com o mini sucesso de cada uma → modelos → peças. Num espaço largo é
 * um quadro de largura fixa, que se arrasta e tem zoom (começa cabendo na
 * tela); num espaço estreito (celular) vira uma coluna. O tamanho vem do
 * próprio espaço (`@container`), não da janela.
 */

/** Largura do quadro e vão entre os cartões: as linhas são calculadas com eles. */
const BOARD = 1240
const GAP = 20
const ZOOM_MIN = 0.4
const ZOOM_MAX = 1.5
/** Abaixo disso o texto não se lê: o quadro passa da tela e se arrasta. */
const FIT_MIN = 0.7

/** Leva até uma parte do quadro (rola a página e o quadro) e pisca a borda dela. */
export function showPart(part: StrategyPart | StrategyFocus) {
  const element = [...document.querySelectorAll<HTMLElement>("[data-part]")].find((item) => item.dataset.part === part)
  if (!element) return
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  element.scrollIntoView({ block: "center", inline: "center", behavior: calm ? "auto" : "smooth" })
  element.animate(
    { outline: ["3px solid var(--attention-line)", "3px solid var(--attention-line)", "3px solid transparent"], outlineOffset: ["3px", "3px", "3px"] },
    { duration: 2200 }
  )
}

export interface StrategyCanvasProps {
  strategy: Strategy
  today: DateKey
  /** A semana ou o modelo aceso; `null`, tudo. */
  focus: StrategyFocus | null
  onFocus: (focus: StrategyFocus | null) => void
  /** Comentários por parte: do pedido de ajuste ou os que o cliente está escrevendo. */
  comments: ReadonlyMap<StrategyPart, readonly string[]>
  /** Tocar numa parte (editar ou comentar); sem ele, as partes são só leitura. */
  onPart?: (part: StrategyPart) => void
  /** O que tocar numa parte faz ("Editar" ou "Comentar"), para leitores de tela. */
  partAction?: "Editar" | "Comentar"
  onPost: (post: StrategyPost) => void
  /** Situação do post, nas palavras de quem vê, com o ponto de cor. */
  postStatus: (post: StrategyPost) => ReactNode
  /** Equipe: põe um post na etapa. Com ele, aparecem os avisos do que falta. */
  onAdd?: (stage: StrategyStage) => void
  /** Equipe: escolher os modelos do mês. */
  onModels?: () => void
  /** Equipe: posts com data no mês e sem etapa. */
  unlinked?: readonly StrategyPost[]
}

export function StrategyCanvas(props: StrategyCanvasProps) {
  const { strategy, today, focus, comments, onPart, partAction, onPost, postStatus, onAdd, unlinked = [] } = props
  const team = onAdd !== undefined
  const empty = emptyStages(strategy.posts)
  const usesModels = strategyModels(strategy).length > 0
  const columns = STRATEGY_STAGES.length + (unlinked.length > 0 ? 1 : 0)
  const part = (key: StrategyPart) => ({ part: key, comments: comments.get(key), onSelect: onPart && (() => onPart(key)), action: partAction })
  /** As etapas com alguma peça acesa (as linhas do objetivo até elas ficam fortes). */
  const lit = STRATEGY_STAGES.map((stage) => focus === null || strategy.posts.some((post) => post.strategy_stage === stage && inFocus(post, focus)))

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Band {...props} />
      <CanvasFrame label={`Fluxo da estratégia de ${monthName(strategy.month, today)}`}>
        <div className="grid gap-5 @4xl:grid-cols-[1fr_1.35fr_1fr] @4xl:items-end">
          <PartCard
            {...part("objective")}
            icon={Target}
            eyebrow="Objetivo"
            text={strategy.objective}
            placeholder="O que este mês precisa conseguir"
            className="border-glow/50 p-5 shadow-glow @4xl:order-2 [&_[data-text]]:font-display [&_[data-text]]:text-[19px] [&_[data-text]]:leading-7"
          />
          <PartCard {...part("audience")} icon={Users} eyebrow="Público" text={strategy.audience} placeholder="Com quem a gente fala" className="@4xl:order-1" />
          <PartCard {...part("measures")} icon={Gauge} eyebrow="O que vamos medir" text={strategy.measures} placeholder="Como saber se deu certo" className="@4xl:order-3" />
        </div>

        <Flow to={centers(columns).slice(0, STRATEGY_STAGES.length)} lit={lit} />
        <ol
          aria-label="Etapas, modelos e peças"
          className="grid gap-8 @4xl:items-start @4xl:gap-5"
          style={{ gridTemplateColumns: `var(--board-cols, repeat(${columns}, minmax(0, 1fr)))` }}
        >
          {STRATEGY_STAGES.map((stage, index) => (
            <li key={stage} className="min-w-0">
              <PartCard
                {...part(`stage_${stage}`)}
                eyebrow={`Etapa ${index + 1}`}
                title={stageName(strategy, stage)}
                text={STAGE_ROLE[stage]}
                className={cn("border-glow/30 bg-brand-soft", !lit[index] && "opacity-40")}
              >
                {stageGoal(strategy, stage) || team ? (
                  <span className="mt-3 block border-t border-glow/25 pt-2.5">
                    <span className="block eyebrow text-brand-ink">Mini sucesso</span>
                    <span
                      className={cn(
                        "mt-1 block text-[13.5px] leading-5 break-words whitespace-pre-line",
                        stageGoal(strategy, stage) ? "font-medium text-foreground" : "text-subtle-foreground"
                      )}
                    >
                      {stageGoal(strategy, stage) ?? "O sinal de que esta etapa funcionou"}
                    </span>
                  </span>
                ) : null}
              </PartCard>
              <div className="relative ml-4 flex flex-col gap-4 border-l border-glow/40 pt-4 pl-5">
                {team ? <FormatHint stage={stage} posts={strategy.posts.filter((post) => post.strategy_stage === stage)} /> : null}
                {stageModels(strategy, stage).map(({ model, posts }) => (
                  <section
                    key={model ?? ""}
                    aria-label={model ?? "Sem modelo"}
                    className={cn("flex flex-col gap-2", !posts.some((post) => inFocus(post, focus)) && "@max-4xl:hidden")}
                  >
                    {usesModels ? (
                      <h3
                        className={cn(
                          "relative text-[13px] font-semibold transition-opacity",
                          model ? "text-foreground" : "text-muted-foreground",
                          !posts.some((post) => inFocus(post, focus)) && "opacity-40"
                        )}
                      >
                        <span aria-hidden="true" className="absolute top-1/2 -left-[23.5px] size-1.5 -translate-y-1/2 rounded-full bg-glow" />
                        {model ?? (team ? "Sem modelo" : "Outros")}
                        <span className="ml-1.5 font-normal text-subtle-foreground tabular-nums">{posts.length}</span>
                      </h3>
                    ) : null}
                    {posts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        today={today}
                        status={postStatus(post)}
                        comments={comments.get(`post_${post.id}`)}
                        team={team}
                        dim={!inFocus(post, focus)}
                        onOpen={() => onPost(post)}
                      />
                    ))}
                  </section>
                ))}
                {empty.includes(stage) ? (
                  <Missing alert={team}>{team ? "Etapa sem nenhum post" : "Os posts desta etapa entram aqui"}</Missing>
                ) : !lit[index] ? (
                  <p className="text-[13px] text-muted-foreground @4xl:hidden">Nada desta seleção nesta etapa</p>
                ) : null}
                {onAdd ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => onAdd(stage)} className="self-start">
                    <Plus />
                    Post em {stageName(strategy, stage)}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
          {unlinked.length > 0 ? (
            <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-dashed border-attention-line p-3">
              <Missing alert>{unlinked.length === 1 ? "1 post do mês sem etapa" : `${unlinked.length} posts do mês sem etapa`}</Missing>
              {unlinked.map((post) => (
                <PostCard key={post.id} post={post} today={today} status={postStatus(post)} team={false} dim={focus !== null} onOpen={() => onPost(post)} />
              ))}
            </li>
          ) : null}
        </ol>
      </CanvasFrame>
    </div>
  )
}

/** Só para a equipe: o formato que costuma render na etapa e o número para olhar; avisa se nenhum post é dele. */
function FormatHint({ stage, posts }: { stage: StrategyStage; posts: StrategyPost[] }) {
  const { why, watch } = STAGE_FORMATS[stage]
  const missing = posts.length > 0 && !posts.some((post) => formatFits(post.format, stage))
  return (
    <div className="text-[13px] leading-5 text-muted-foreground">
      <p>
        <span className="font-medium text-foreground">{stageFormatLabel(stage)}</span> costuma render mais aqui. {why}
      </p>
      <p className="text-xs leading-5 text-subtle-foreground">De olho em: {watch}.</p>
      {missing ? (
        <div className="mt-1.5">
          <Missing alert>Nenhum post desta etapa é {stageFormatLabel(stage)}</Missing>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* A faixa: semanas e modelos                                          */
/* ------------------------------------------------------------------ */

function Band({ strategy, focus, onFocus, comments, onPart, partAction = "Editar", onAdd, onModels }: StrategyCanvasProps) {
  const team = onAdd !== undefined
  const weeks = monthWeeks(strategy.month)
  const models = strategyModels(strategy)
  const toggle = (next: StrategyFocus) => onFocus(focus === next ? null : next)
  const total = (key: StrategyFocus) => strategy.posts.filter((post) => inFocus(post, key)).length
  const ActionIcon = partAction === "Editar" ? PencilLine : MessageSquare

  return (
    <section aria-label="Semanas e modelos" className="@container flex flex-col gap-3">
      <ol
        aria-label="Semanas"
        className="grid gap-2 @max-4xl:-mx-1 @max-4xl:snap-x @max-4xl:auto-cols-[72%] @max-4xl:grid-flow-col @max-4xl:overflow-x-auto @max-4xl:p-1 @4xl:grid-cols-[repeat(var(--weeks),minmax(0,1fr))]"
        style={{ "--weeks": weeks.length } as CSSProperties}
      >
        {weeks.map((range, index) => {
          const key = `week_${index + 1}` as const
          const posts = total(key)
          const idea = strategy.week_ideas[index]
          return (
            <li
              key={range.start}
              data-part={key}
              className={cn(
                "relative flex min-w-0 snap-start flex-col rounded-2xl border bg-card transition-[border-color,box-shadow]",
                focus === key ? "border-glow shadow-glow" : "has-[[aria-pressed]:hover]:border-glow/60"
              )}
            >
              <button
                type="button"
                aria-pressed={focus === key}
                onClick={() => toggle(key)}
                className="flex flex-1 cursor-pointer flex-col rounded-2xl px-3.5 pt-3 pb-2.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <span className="flex items-center gap-2 eyebrow text-muted-foreground">
                  <span className="shrink-0">Semana {index + 1}</span>
                  {/* O mês já está no título da tela: aqui bastam os dias. */}
                  <span title={formatRange(range)} className="ml-auto shrink-0 font-sans text-[11.5px] tracking-normal text-subtle-foreground normal-case">
                    {Number(range.start.slice(8))} a {Number(range.end.slice(8))}
                  </span>
                </span>
                <span className={cn("mt-1 flex-1 text-[13px] leading-[1.4] break-words whitespace-pre-line", idea ? "text-foreground" : "text-subtle-foreground")}>
                  {idea || "A ideia da semana"}
                </span>
                <span className={cn("mt-2 text-xs tabular-nums", team && posts === 0 ? "font-medium text-attention-ink" : "text-subtle-foreground")}>
                  {posts === 0 ? "Nenhum post" : posts === 1 ? "1 post" : `${posts} posts`}
                </span>
                <Comments items={comments.get(key) ?? []} />
              </button>
              {onPart ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${partAction} a semana ${index + 1}`}
                  title={partAction}
                  onClick={() => onPart(key)}
                  className="absolute right-1.5 bottom-1.5 size-7 text-muted-foreground"
                >
                  <ActionIcon className="size-3.5" />
                </Button>
              ) : null}
            </li>
          )
        })}
      </ol>
      {models.length > 0 || onModels ? (
        <div role="group" aria-label="Modelos" className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 eyebrow text-muted-foreground">Modelos</span>
          {models.map((model) => {
            const key = `model_${model}` as const
            const posts = total(key)
            return (
              <button
                key={model}
                type="button"
                data-part={key}
                aria-pressed={focus === key}
                onClick={() => toggle(key)}
                className={cn(
                  "inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  focus === key ? "border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card text-foreground hover:border-glow/60"
                )}
              >
                <span className="truncate">{model}</span>
                <span className={cn("tabular-nums", focus === key ? "opacity-80" : team && posts === 0 ? "text-attention-ink" : "text-subtle-foreground")}>{posts}</span>
              </button>
            )
          })}
          {onModels ? (
            <Button type="button" variant="ghost" size="sm" onClick={onModels} className="text-muted-foreground">
              <Plus />
              {models.length > 0 ? "Modelos" : "Escolher os modelos do mês"}
            </Button>
          ) : null}
          {focus ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => onFocus(null)} className="ml-auto">
              <X />
              Mostrar tudo
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* O quadro: arrastar e zoom                                           */
/* ------------------------------------------------------------------ */

function CanvasFrame({ label, children }: { label: string; children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(BOARD)
  /** `null`: acompanha a largura do espaço. */
  const [chosen, setChosen] = useState<number | null>(null)
  const fit = Math.min(1, Math.max(FIT_MIN, Math.floor(((width - 64) / BOARD) * 100) / 100))
  const zoom = chosen ?? fit
  const zoomTo = (value: number) => setChosen(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value)))
  const change = (step: number) => zoomTo(Math.round((zoom + step) * 10) / 10)

  /** O quadro inteiro, do objetivo ao último post, sem rolar. */
  function showAll() {
    const element = viewport.current
    if (element) zoomTo(Math.min(fit, Math.floor(((zoom * element.clientHeight) / element.scrollHeight) * 100) / 100))
  }

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Pinça no trackpad ou Ctrl + rolagem: zoom no quadro, não na página (por isso o listener não passivo).
  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      setChosen(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom * Math.exp(-event.deltaY / 300))))
    }
    element.addEventListener("wheel", wheel, { passive: false })
    return () => element.removeEventListener("wheel", wheel)
  }, [zoom])

  // Arrastar o fundo com o mouse; no toque e no trackpad, a rolagem do próprio navegador.
  function pan(event: PointerEvent<HTMLDivElement>) {
    const element = event.currentTarget
    if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element).closest("button, a")) return
    const from = { x: event.clientX + element.scrollLeft, y: event.clientY + element.scrollTop }
    const move = (next: globalThis.PointerEvent) => element.scrollTo(from.x - next.clientX, from.y - next.clientY)
    const stop = () => {
      element.removeEventListener("pointermove", move)
      element.removeAttribute("data-panning")
    }
    event.preventDefault()
    element.setPointerCapture(event.pointerId)
    element.setAttribute("data-panning", "")
    element.addEventListener("pointermove", move)
    element.addEventListener("lostpointercapture", stop, { once: true })
  }

  return (
    <section aria-label={label} className="@container relative">
      <div
        ref={viewport}
        onPointerDown={pan}
        className="@4xl:h-[calc(100svh-15rem)] @4xl:min-h-[540px] @4xl:cursor-grab @4xl:overflow-auto @4xl:rounded-[1.75rem] @4xl:border @4xl:bg-card @4xl:dot-grid @4xl:data-panning:cursor-grabbing"
      >
        {/* Na coluna do celular, `--board-cols` deixa cada linha do quadro com um cartão só. */}
        <div
          className="[--board-cols:minmax(0,1fr)] @4xl:mx-auto @4xl:box-content @4xl:w-[1240px] @4xl:p-8 @4xl:pb-24 @4xl:[--board-cols:initial] @4xl:[zoom:var(--zoom)]"
          style={{ "--zoom": zoom } as CSSProperties}
        >
          {children}
        </div>
      </div>
      <div role="group" aria-label="Zoom" className="absolute right-4 bottom-4 hidden items-center rounded-full border border-glass-edge glass-surface p-1 @4xl:flex">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Diminuir" disabled={zoom <= ZOOM_MIN} onClick={() => change(-0.1)}>
          <Minus />
        </Button>
        <button
          type="button"
          onClick={() => setChosen(null)}
          title="Ajustar à largura"
          className="min-w-12 rounded-full px-1 text-center text-xs font-medium text-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {Math.round(zoom * 100)}%
        </button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Aumentar" disabled={zoom >= ZOOM_MAX} onClick={() => change(0.1)}>
          <Plus />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Ver tudo" title="Ver tudo" onClick={showAll}>
          <Maximize />
        </Button>
      </div>
    </section>
  )
}

/** O centro de cada uma das `count` colunas iguais do quadro. */
function centers(count: number): number[] {
  const column = (BOARD - GAP * (count - 1)) / count
  return Array.from({ length: count }, (_, index) => index * (column + GAP) + column / 2)
}

/** As linhas do objetivo até cada etapa; na coluna, um traço só. */
function Flow({ to, lit }: { to: number[]; lit: boolean[] }) {
  const height = 64
  return (
    <>
      <span aria-hidden="true" className="mx-auto block h-6 w-px bg-glow/50 @4xl:hidden" />
      <svg aria-hidden="true" width={BOARD} height={height} className="hidden overflow-visible fill-none stroke-glow stroke-[1.75] @4xl:block">
        {to.map((x, index) => (
          <path
            key={x}
            d={`M${BOARD / 2} 0C${BOARD / 2} ${height / 2} ${x} ${height / 2} ${x} ${height}`}
            className={cn("transition-opacity", lit[index] ? "opacity-80" : "opacity-20")}
          />
        ))}
      </svg>
    </>
  )
}

const STATUS_STYLE: Record<StrategyStatus, string> = {
  draft: "border-border text-muted-foreground",
  awaiting_approval: "border-warning/35 bg-warning/12 text-warning-ink",
  changes_requested: "border-warning/35 bg-warning/12 text-warning-ink",
  approved: "border-success/30 bg-success/12 text-success-ink",
  closed: "border-foreground/12 bg-muted text-muted-foreground",
}

export function StrategyBadge({ status }: { status: StrategyStatus }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center self-start rounded-full border px-2.5 text-xs font-medium whitespace-nowrap md:self-center", STATUS_STYLE[status])}>
      {STRATEGY_STATUS_LABEL[status]}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Cartões                                                             */
/* ------------------------------------------------------------------ */

const CARD = "w-full min-w-0 rounded-2xl border bg-card-solid text-left"
const CLICKABLE =
  "cursor-pointer outline-none transition-[border-color,box-shadow] hover:border-glow/60 hover:shadow-glow focus-visible:ring-[3px] focus-visible:ring-ring/40"

function PartCard({
  part,
  icon: Icon,
  eyebrow,
  title,
  text,
  placeholder,
  children,
  comments = [],
  onSelect,
  action,
  className,
}: {
  part: StrategyPart
  icon?: LucideIcon
  eyebrow: string
  title?: string
  text: string | null
  placeholder?: string
  children?: ReactNode
  comments?: readonly string[]
  onSelect?: () => void
  action?: string
  className?: string
}) {
  const content = (
    <>
      <span className="flex items-center gap-2 eyebrow text-muted-foreground">
        {Icon ? <Icon aria-hidden="true" className="size-3.5 text-brand-ink" /> : null}
        {eyebrow}
      </span>
      {title ? <span className="mt-1.5 block font-display text-lg font-medium tracking-tight text-foreground">{title}</span> : null}
      <span
        data-text=""
        className={cn("mt-1.5 block text-[13.5px] leading-5 break-words whitespace-pre-line", text ? (title ? "text-muted-foreground" : "text-foreground") : "text-subtle-foreground")}
      >
        {text || placeholder}
      </span>
      {children}
      <Comments items={comments} />
    </>
  )
  if (!onSelect) return <div data-part={part} className={cn(CARD, "p-4", className)}>{content}</div>
  return (
    <button type="button" data-part={part} onClick={onSelect} title={action} className={cn(CARD, CLICKABLE, "flex flex-col items-stretch p-4", className)}>
      <span className="sr-only">{action}: </span>
      {content}
    </button>
  )
}

/** Uma peça: o título, por que ela existe (inteiro, é o que mais importa) e, embaixo, o formato, a semana, a data e a situação. */
function PostCard({
  post,
  today,
  status,
  comments = [],
  team,
  dim,
  onOpen,
}: {
  post: StrategyPost
  today: DateKey
  status: ReactNode
  comments?: readonly string[]
  /** A equipe vê quando falta o motivo. */
  team: boolean
  /** Fora da semana ou do modelo aceso: apagada no quadro, some na coluna. */
  dim: boolean
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      data-part={`post_${post.id}`}
      onClick={onOpen}
      className={cn(CARD, CLICKABLE, "flex flex-col items-stretch px-3.5 py-3 transition-[border-color,box-shadow,opacity]", dim && "opacity-25 @max-4xl:hidden")}
    >
      <span className="text-sm leading-5 font-semibold break-words text-foreground">{post.title}</span>
      {post.strategy_reason ? (
        <span className="mt-1 text-[13.5px] leading-5 break-words whitespace-pre-line text-foreground/85">{post.strategy_reason}</span>
      ) : team ? (
        <span className="mt-1 text-[13px] text-attention-ink">Falta dizer por que ele existe</span>
      ) : null}
      <span className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <FormatIcon format={post.format} />
        <span aria-hidden="true">{CONTENT_FORMAT_LABEL[post.format]}</span>
        {post.strategy_week ? <span>· Semana {post.strategy_week}</span> : null}
        <span>· {publishLabel(post, today)}</span>
      </span>
      <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">{status}</span>
      <Comments items={comments} />
    </button>
  )
}

function Comments({ items }: { items: readonly string[] }) {
  return items.map((body, index) => (
    <span
      key={index}
      className="mt-2.5 flex gap-1.5 rounded-lg border border-warning/35 bg-warning/12 px-2.5 py-1.5 text-[12.5px] leading-[1.4] break-words whitespace-pre-line text-warning-ink"
    >
      <MessageSquare aria-label="Comentário" className="mt-0.5 size-3.5 shrink-0" />
      <span className="min-w-0">{body}</span>
    </span>
  ))
}

function Missing({ alert, children }: { alert: boolean; children: ReactNode }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-[13px]", alert ? "font-medium text-attention-ink" : "text-muted-foreground")}>
      {alert ? <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" /> : null}
      {children}
    </p>
  )
}
