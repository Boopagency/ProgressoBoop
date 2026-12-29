"use client"

import { Gauge, Maximize, MessageSquare, Minus, Plus, Target, TriangleAlert, Users, type LucideIcon } from "lucide-react"
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { publishLabel } from "@/features/content/logic"
import { FormatIcon } from "@/features/content/post-meta"
import { postThumbnail } from "@/features/portal/content-logic"
import { PortalImage } from "@/features/portal/portal-image"
import {
  emptyStages,
  monthName,
  monthWeeks,
  STAGE_ROLE,
  stageName,
  stageWeeks,
  STRATEGY_STAGES,
  STRATEGY_STATUS_LABEL,
  type Strategy,
  type StrategyPart,
  type StrategyPost,
  type StrategyStage,
  type StrategyStatus,
} from "@/features/strategy/logic"
import { CONTENT_FORMAT_LABEL } from "@/lib/labels"
import { formatRange } from "@/lib/dates"
import type { DateKey } from "@/lib/types"
import { cn } from "@/lib/utils"

/*
 * O canvas da estratégia, em cascata: objetivo (com o público e o que medir)
 * → ideia de cada semana → etapas → posts. O mesmo para a equipe e para o
 * cliente. Num espaço largo é um quadro de largura fixa, que se arrasta e tem
 * zoom (começa cabendo na tela); num espaço estreito (celular) vira uma coluna.
 * O tamanho vem do próprio espaço (`@container`), não da janela.
 */

/** Largura do quadro e vão entre os cartões: as linhas são calculadas com eles. */
const BOARD = 1240
const GAP = 20
const ZOOM_MIN = 0.4
const ZOOM_MAX = 1.5
/** Abaixo disso o texto não se lê: o quadro passa da tela e se arrasta. */
const FIT_MIN = 0.7

export interface StrategyCanvasProps {
  strategy: Strategy
  today: DateKey
  /** Comentários por parte: do pedido de ajuste ou os que o cliente está escrevendo. */
  comments: ReadonlyMap<StrategyPart, readonly string[]>
  /** Tocar numa parte (editar ou comentar); sem ele, as partes são só leitura. */
  onPart?: (part: StrategyPart) => void
  /** O que tocar numa parte faz ("Editar" ou "Comentar"), para leitores de tela. */
  partAction?: string
  onPost: (post: StrategyPost) => void
  /** Situação do post, nas palavras de quem vê, com o ponto de cor. */
  postStatus: (post: StrategyPost) => ReactNode
  /** Equipe: põe um post na etapa. Com ele, aparecem os avisos do que falta. */
  onAdd?: (stage: StrategyStage) => void
  /** Equipe: posts com data no mês e sem etapa. */
  unlinked?: readonly StrategyPost[]
}

export function StrategyCanvas(props: StrategyCanvasProps) {
  const { strategy, today, comments, onPart, partAction, onPost, postStatus, onAdd, unlinked = [] } = props
  const weeks = monthWeeks(strategy.month)
  const team = onAdd !== undefined
  const empty = emptyStages(strategy.posts)
  const columns = STRATEGY_STAGES.length + (unlinked.length > 0 ? 1 : 0)
  const part = (key: StrategyPart) => ({ comments: comments.get(key), onSelect: onPart && (() => onPart(key)), action: partAction })

  return (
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

      <Flow from={[BOARD / 2]} to={centers(weeks.length)} />
      <ol aria-label="Ideia de cada semana" className="grid gap-3 @4xl:gap-5" style={{ gridTemplateColumns: `var(--board-cols, repeat(${weeks.length}, minmax(0, 1fr)))` }}>
        {weeks.map((week, index) => {
          const count = strategy.posts.filter((post) => post.strategy_week === index + 1).length
          return (
            <li key={week.start} className="flex min-w-0">
              <PartCard
                {...part(`week_${index + 1}`)}
                eyebrow={`Semana ${index + 1}`}
                meta={formatRange(week)}
                text={strategy.week_ideas[index] ?? null}
                placeholder="A ideia da semana"
                footer={count === 1 ? "1 post" : `${count} posts`}
              />
            </li>
          )
        })}
      </ol>

      <Flow from={centers(weeks.length)} to={centers(columns).slice(0, STRATEGY_STAGES.length)} />
      <ol aria-label="Etapas e posts" className="grid gap-8 @4xl:items-start @4xl:gap-5" style={{ gridTemplateColumns: `var(--board-cols, repeat(${columns}, minmax(0, 1fr)))` }}>
        {STRATEGY_STAGES.map((stage, index) => (
          <li key={stage} className="min-w-0">
            <PartCard
              {...part(`stage_${stage}`)}
              eyebrow={`Etapa ${index + 1}`}
              title={stageName(strategy, stage)}
              text={STAGE_ROLE[stage]}
              className="border-glow/30 bg-brand-soft"
            />
            <div className="relative ml-4 flex flex-col gap-3 border-l border-glow/40 pt-4 pl-5">
              {stageWeeks(strategy.posts, stage).map(({ week, posts }) => (
                <section key={week} aria-label={`Semana ${week}`} className="flex flex-col gap-2">
                  <h3 className="relative eyebrow text-brand-ink">
                    <span aria-hidden="true" className="absolute top-1/2 -left-[23.5px] size-1.5 -translate-y-1/2 rounded-full bg-glow" />
                    Semana {week}
                  </h3>
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      today={today}
                      status={postStatus(post)}
                      comments={comments.get(`post_${post.id}`)}
                      team={team}
                      onOpen={() => onPost(post)}
                    />
                  ))}
                </section>
              ))}
              {empty.includes(stage) ? (
                <Missing alert={team}>{team ? "Etapa sem nenhum post" : "Os posts desta etapa entram aqui"}</Missing>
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
            <Missing alert>
              {unlinked.length === 1 ? "1 post do mês sem etapa" : `${unlinked.length} posts do mês sem etapa`}
            </Missing>
            {unlinked.map((post) => (
              <PostCard key={post.id} post={post} today={today} status={postStatus(post)} team={false} onOpen={() => onPost(post)} />
            ))}
          </li>
        ) : null}
      </ol>
    </CanvasFrame>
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

/** As linhas de um nível para o outro, passando pelo meio; na coluna, um traço só. */
function Flow({ from, to }: { from: number[]; to: number[] }) {
  const middle = BOARD / 2
  const height = from.length > 1 ? 88 : 52
  const knot = from.length > 1 ? height / 2 : 0
  const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`
  return (
    <>
      <span aria-hidden="true" className="mx-auto block h-6 w-px bg-glow/50 @4xl:hidden" />
      <svg aria-hidden="true" width={BOARD} height={height} className="hidden overflow-visible fill-none stroke-glow/60 stroke-[1.5] @4xl:block">
        {knot > 0 ? from.map((x) => <path key={x} d={curve(x, 0, middle, knot)} />) : null}
        {to.map((x) => (
          <path key={x} d={curve(middle, knot, x, height)} />
        ))}
        {knot > 0 ? <circle cx={middle} cy={knot} r={3.5} className="fill-glow stroke-none" /> : null}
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
  icon: Icon,
  eyebrow,
  meta,
  title,
  text,
  placeholder,
  footer,
  comments = [],
  onSelect,
  action,
  className,
}: {
  icon?: LucideIcon
  eyebrow: string
  meta?: string
  title?: string
  text: string | null
  placeholder?: string
  footer?: string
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
        {meta ? <span className="ml-auto truncate font-sans text-[11.5px] tracking-normal text-subtle-foreground normal-case">{meta}</span> : null}
      </span>
      {title ? <span className="mt-1.5 block font-display text-lg font-medium tracking-tight text-foreground">{title}</span> : null}
      <span
        data-text=""
        className={cn("mt-1.5 block text-[13.5px] leading-5 break-words whitespace-pre-line", text ? (title ? "text-muted-foreground" : "text-foreground") : "text-subtle-foreground")}
      >
        {text || placeholder}
      </span>
      {footer ? <span className="mt-2 block text-xs text-subtle-foreground tabular-nums">{footer}</span> : null}
      <Comments items={comments} />
    </>
  )
  if (!onSelect) return <div className={cn(CARD, "p-4", className)}>{content}</div>
  return (
    <button type="button" onClick={onSelect} title={action} className={cn(CARD, CLICKABLE, "flex flex-col items-stretch p-4", className)}>
      <span className="sr-only">{action}: </span>
      {content}
    </button>
  )
}

function PostCard({
  post,
  today,
  status,
  comments = [],
  team,
  onOpen,
}: {
  post: StrategyPost
  today: DateKey
  status: ReactNode
  comments?: readonly string[]
  /** A equipe vê quando falta o motivo. */
  team: boolean
  onOpen: () => void
}) {
  const image = postThumbnail(post)
  const icon = (
    <span className="flex size-full items-center justify-center text-subtle-foreground">
      <FormatIcon format={post.format} className="size-4" />
    </span>
  )
  return (
    <button type="button" onClick={onOpen} className={cn(CARD, CLICKABLE, "flex gap-3 p-2.5")}>
      <span className="relative aspect-[3/4] w-14 shrink-0 self-start overflow-hidden rounded-lg bg-muted">
        {image ? <PortalImage path={image} fallback={icon} /> : icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13.5px] leading-[1.35] font-medium text-foreground">{post.title}</span>
        <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
          {CONTENT_FORMAT_LABEL[post.format]} · {publishLabel(post, today)}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">{status}</span>
        {post.strategy_reason ? (
          <span className="mt-1.5 line-clamp-2 text-xs leading-4 text-foreground/80">{post.strategy_reason}</span>
        ) : team ? (
          <span className="mt-1.5 block text-xs text-attention-ink">Falta dizer por que ele existe</span>
        ) : null}
        <Comments items={comments} />
      </span>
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
