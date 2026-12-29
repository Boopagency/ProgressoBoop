"use client"

import { Check, ExternalLink, MessageSquare, PencilLine, Workflow } from "lucide-react"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { EmptyPanel } from "@/components/empty-panel"
import { PageBody, PageContainer } from "@/components/layout/page"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { publishLabel } from "@/features/content/logic"
import { PORTAL_STATUS_LABEL, portalStatus, postThumbnail } from "@/features/portal/content-logic"
import { PortalImage } from "@/features/portal/portal-image"
import { PortalHeader } from "@/features/portal/portal-ui"
import { StatusDot } from "@/features/portal/post-meta"
import { reviewStrategy } from "@/features/strategy/actions"
import {
  COMMENT_MAX,
  currentApproval,
  monthName,
  openComments,
  partLabel,
  stageName,
  type Strategy,
  type StrategyFocus,
  type StrategyPart,
  type StrategyPost,
} from "@/features/strategy/logic"
import { StrategyBadge, StrategyCanvas } from "@/features/strategy/strategy-canvas"
import { formatShortDate, toDateKey } from "@/lib/dates"
import { CONTENT_FORMAT_LABEL } from "@/lib/labels"
import type { DateKey } from "@/lib/types"
import { cn } from "@/lib/utils"

/*
 * Estratégia do mês no portal: o cliente vê o mesmo canvas da equipe, sem os
 * avisos internos. Enquanto ela espera resposta, tocar numa parte comenta; os
 * comentários ficam na tela e vão todos juntos no "Pedir ajuste".
 */

export interface PortalStrategyViewProps {
  clientName: string
  /** A aberta; null quando o cliente ainda não tem nenhuma. */
  strategy: Strategy | null
  /** Todas as do cliente, da mais nova para a mais antiga. */
  months: { month: DateKey; href: string }[]
  today: DateKey
  /** Endereço de cada post que já chegou ao cliente, pelo id. */
  postHrefs: Record<string, string>
}

export function PortalStrategyView({ clientName, strategy, months, today, postHrefs }: PortalStrategyViewProps) {
  if (!strategy) {
    return (
      <PageContainer>
        <PortalHeader client={clientName} title={<>Estratégia do <em>mês</em></>} />
        <PageBody>
          <EmptyPanel icon={Workflow} title="A estratégia aparece aqui">
            Quando a equipe terminar o plano do mês, você vê o objetivo, as etapas e o porquê de cada post, e aprova por aqui.
          </EmptyPanel>
        </PageBody>
      </PageContainer>
    )
  }
  return (
    <PageContainer>
      <PortalHeader
        client={clientName}
        title={
          <>
            Estratégia de <em>{monthName(strategy.month)}</em>
          </>
        }
        description="Do objetivo do mês até cada post, e por que ele existe. Toque numa semana ou num modelo para ver só as peças dele."
        actions={
          months.length > 1 ? (
            <nav aria-label="Meses" className="flex max-w-full gap-1.5 overflow-x-auto pb-1">
              {months.map(({ month, href }) => (
                <Button key={month} asChild size="sm" variant={month === strategy.month ? "default" : "outline"} className="capitalize">
                  <Link href={href} scroll={false} aria-current={month === strategy.month ? "page" : undefined}>
                    {monthName(month, today)}
                  </Link>
                </Button>
              ))}
            </nav>
          ) : null
        }
      />
      <PageBody className="gap-5">
        {/* Outra versão da estratégia: os comentários da anterior não valem mais. */}
        <Review key={`${strategy.id}:${strategy.updated_at}`} strategy={strategy} today={today} postHrefs={postHrefs} />
      </PageBody>
    </PageContainer>
  )
}

type OpenDialog = { kind: "part"; part: StrategyPart } | { kind: "post"; post: StrategyPost } | { kind: "approve" } | { kind: "changes" }

function Review({ strategy, today, postHrefs }: { strategy: Strategy; today: DateKey; postHrefs: Record<string, string> }) {
  const awaiting = strategy.status === "awaiting_approval"
  const [drafts, setDrafts] = useState<ReadonlyMap<StrategyPart, string>>(new Map())
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [focus, setFocus] = useState<StrategyFocus | null>(null)
  const close = () => setDialog(null)
  const count = drafts.size

  function comment(part: StrategyPart, body: string) {
    const next = new Map(drafts)
    if (body.trim()) next.set(part, body.trim())
    else next.delete(part)
    setDrafts(next)
  }

  return (
    <>
      <section
        aria-label="Situação da estratégia"
        // No celular, sem desfoque nem overflow escondido: os dois prenderiam a barra fixa dos botões dentro do painel.
        className={cn("rounded-[1.75rem] border bg-card px-5 py-4 sm:px-6", awaiting && "md:glass-panel")}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
          <StrategyBadge status={strategy.status} />
          <p className="min-w-0 flex-1 text-[13.5px] leading-5 text-muted-foreground">{statusText(strategy, today)}</p>
          {awaiting ? (
            <div className="flex shrink-0 gap-2 max-md:fixed max-md:inset-x-0 max-md:bottom-[var(--app-bottom-bar,0px)] max-md:z-30 max-md:border-t max-md:border-glass-edge max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:glass-surface">
              <Button variant="outline" onClick={() => setDialog({ kind: "changes" })} className="flex-1 max-md:h-11 md:h-10 md:flex-none md:px-5">
                <PencilLine />
                Pedir ajuste{count > 0 ? ` (${count})` : ""}
              </Button>
              <Button onClick={() => setDialog({ kind: "approve" })} className="flex-1 max-md:h-11 md:h-10 md:flex-none md:px-6">
                <Check />
                Aprovar
              </Button>
            </div>
          ) : null}
        </div>
      </section>
      <div className={cn(awaiting && "max-md:pb-20")}>
        <StrategyCanvas
          strategy={strategy}
          today={today}
          focus={focus}
          onFocus={setFocus}
          comments={awaiting ? new Map([...drafts].map(([part, body]) => [part, [body]])) : openComments(strategy)}
          onPart={awaiting ? (part) => setDialog({ kind: "part", part }) : undefined}
          partAction="Comentar"
          onPost={(post) => setDialog({ kind: "post", post })}
          postStatus={(post) => <PostStatus post={post} />}
        />
      </div>
      <Dialog open={dialog !== null} onOpenChange={(open) => (open ? null : close())}>
        {dialog?.kind === "part" ? (
          <PartDialog
            title={partLabel(strategy, dialog.part)}
            value={drafts.get(dialog.part) ?? ""}
            onSave={(body) => {
              comment(dialog.part, body)
              close()
            }}
          />
        ) : null}
        {dialog?.kind === "post" ? (
          <PostDialog
            strategy={strategy}
            post={dialog.post}
            today={today}
            href={dialog.post.visible ? postHrefs[dialog.post.id] : undefined}
            value={drafts.get(`post_${dialog.post.id}`) ?? ""}
            onSave={
              awaiting
                ? (body) => {
                    comment(`post_${dialog.post.id}`, body)
                    close()
                  }
                : undefined
            }
          />
        ) : null}
        {dialog?.kind === "approve" || dialog?.kind === "changes" ? (
          <AnswerDialog strategy={strategy} decision={dialog.kind} drafts={drafts} onCancel={close} />
        ) : null}
      </Dialog>
    </>
  )
}

function statusText(strategy: Strategy, today: DateKey): string {
  const approval = currentApproval(strategy)
  const review = strategy.reviews[0]
  if (strategy.status === "awaiting_approval") return "Toque em qualquer parte para comentar. Depois, aprove ou envie tudo num pedido de ajuste."
  if (strategy.status === "changes_requested" && review) {
    return `${review.author_name} pediu ajuste em ${formatShortDate(toDateKey(review.created_at), today)}. A equipe está ajustando e avisa quando voltar.`
  }
  return approval ? `Aprovada por ${approval.author_name} em ${formatShortDate(toDateKey(approval.created_at), today)}.` : ""
}

/** A situação do post para o cliente; antes de chegar a ele, "Em produção". */
function PostStatus({ post }: { post: StrategyPost }) {
  if (post.visible) {
    return (
      <>
        <StatusDot stage={post.stage} />
        {PORTAL_STATUS_LABEL[portalStatus(post.stage)]}
      </>
    )
  }
  return (
    <>
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full border-2 border-muted-foreground/45" />
      Em produção
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Diálogos                                                            */
/* ------------------------------------------------------------------ */

function CommentForm({ value, onSave }: { value: string; onSave: (body: string) => void }) {
  const [body, setBody] = useState(value)
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(body)
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="estrategia-comentario">Seu comentário</Label>
        <Textarea
          id="estrategia-comentario"
          rows={4}
          maxLength={COMMENT_MAX}
          placeholder="Conte o que mudaria aqui."
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </div>
      <div className="flex justify-end gap-2">
        {value ? (
          <Button type="button" variant="ghost" onClick={() => onSave("")}>
            Apagar
          </Button>
        ) : null}
        <Button type="submit" disabled={!body.trim()}>
          <MessageSquare />
          Guardar comentário
        </Button>
      </div>
    </form>
  )
}

const PENDING_HINT = "O comentário só chega à equipe quando você enviar sua resposta."

function PartDialog({ title, value, onSave }: { title: string; value: string; onSave: (body: string) => void }) {
  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{PENDING_HINT}</DialogDescription>
      </DialogHeader>
      <CommentForm value={value} onSave={onSave} />
    </DialogContent>
  )
}

function PostDialog({
  strategy,
  post,
  today,
  href,
  value,
  onSave,
}: {
  strategy: Strategy
  post: StrategyPost
  today: DateKey
  href?: string
  value: string
  onSave?: (body: string) => void
}) {
  const image = postThumbnail(post)
  return (
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="pr-8 break-words">{post.title}</DialogTitle>
        <DialogDescription>
          {post.strategy_stage ? `Etapa ${stageName(strategy, post.strategy_stage)} · Semana ${post.strategy_week}` : null}
        </DialogDescription>
      </DialogHeader>
      <div className="flex gap-4">
        {image ? (
          <div className="relative aspect-[3/4] w-28 shrink-0 self-start overflow-hidden rounded-xl bg-muted">
            <PortalImage path={image} />
          </div>
        ) : null}
        <dl className="min-w-0 flex-1 space-y-3 text-sm [&_dd]:mt-1 [&_dd]:text-foreground [&_dt]:eyebrow [&_dt]:text-muted-foreground">
          <div>
            <dt>Por que este post existe</dt>
            <dd className="leading-6 break-words whitespace-pre-line">{post.strategy_reason ?? "A equipe ainda vai escrever o motivo."}</dd>
          </div>
          <div>
            <dt>Data</dt>
            <dd className="tabular-nums">
              {publishLabel(post, today)} · {CONTENT_FORMAT_LABEL[post.format]}
            </dd>
          </div>
          {post.strategy_model ? (
            <div>
              <dt>Modelo</dt>
              <dd>{post.strategy_model}</dd>
            </div>
          ) : null}
          <div>
            <dt>Situação</dt>
            <dd className="flex items-center gap-1.5">
              <PostStatus post={post} />
            </dd>
          </div>
        </dl>
      </div>
      {href ? (
        <Button variant="outline" asChild>
          {/* Com a resposta em aberto, em outra aba: os comentários desta tela não se perdem. */}
          <Link href={href} target={onSave ? "_blank" : undefined}>
            <ExternalLink />
            Abrir post
          </Link>
        </Button>
      ) : null}
      {onSave ? <CommentForm value={value} onSave={onSave} /> : null}
    </DialogContent>
  )
}

function AnswerDialog({
  strategy,
  decision,
  drafts,
  onCancel,
}: {
  strategy: Strategy
  decision: "approve" | "changes"
  drafts: ReadonlyMap<StrategyPart, string>
  onCancel: () => void
}) {
  const [general, setGeneral] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const approve = decision === "approve"
  const comments = [...drafts].map(([part, body]) => ({ part, body }))
  if (general.trim()) comments.push({ part: "general", body: general.trim() })

  function submit() {
    setError(null)
    start(async () => {
      const result = await reviewStrategy(strategy.id, { decision, seen: strategy.updated_at, comments })
      if (!result.ok) {
        setError(result.error)
        return
      }
      onCancel()
      toast.success(approve ? "Estratégia aprovada. Obrigado!" : "Pedido enviado para a equipe.")
    })
  }

  return (
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{approve ? "Aprovar a estratégia?" : "Pedir ajuste"}</DialogTitle>
        <DialogDescription>
          {approve
            ? "A equipe segue com este plano. Os posts não são aprovados junto: cada um ainda chega para você."
            : "A equipe recebe seus comentários e a estratégia volta para você depois do ajuste."}
        </DialogDescription>
      </DialogHeader>
      {drafts.size > 0 ? (
        <ul aria-label="Seus comentários" className="space-y-2 rounded-2xl border bg-card p-3 text-[13px] leading-5">
          {[...drafts].map(([part, body]) => (
            <li key={part} className="break-words whitespace-pre-line text-muted-foreground">
              <span className="font-medium text-foreground">{partLabel(strategy, part)}:</span> {body}
            </li>
          ))}
        </ul>
      ) : null}
      <form
        id="estrategia-resposta"
        className="space-y-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Label htmlFor="estrategia-geral">{approve || drafts.size > 0 ? "Comentário geral (opcional)" : "O que mudar"}</Label>
        <Textarea id="estrategia-geral" rows={3} maxLength={COMMENT_MAX} value={general} onChange={(event) => setGeneral(event.target.value)} />
        {!approve && comments.length === 0 ? (
          <p className="text-xs text-muted-foreground">Para comentar um ponto exato, feche e toque na parte do quadro.</p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" form="estrategia-resposta" disabled={pending || (!approve && comments.length === 0)}>
          {pending ? "Enviando…" : approve ? "Aprovar" : "Enviar pedido"}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
