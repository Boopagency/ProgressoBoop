"use client"

import {
  AudioLines,
  Check,
  ChevronDown,
  Clapperboard,
  CloudUpload,
  Download,
  Film,
  ImagePlus,
  Loader2,
  Minus,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from "lucide-react"
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { toast } from "sonner"

import { EmptyPanel } from "@/components/empty-panel"
import { PageBody, PageContainer, PageHeader, SectionTitle } from "@/components/layout/page"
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  createStudioUpload,
  deleteStudioGeneration,
  estimateStudio,
  generateStudio,
  refreshStudio,
  retryStudioDrive,
} from "@/features/studio/actions"
import {
  BATCH_MAX,
  EFFECTS,
  EMPTY_DRAFT,
  MODELS,
  PROMPT_MAX,
  REF_TYPES,
  STATUS_LABELS,
  draftError,
  draftSpec,
  fitDraft,
  generationTitle,
  isOpenStatus,
  modelSpec,
  refLimits,
  refToken,
  usesAspect,
  usesDuration,
  type ModelId,
  type RefKind,
  type StudioDraft,
  type StudioGeneration,
  type StudioRef,
} from "@/features/studio/logic"
import { cn } from "@/lib/utils"

/*
 * Studio criativo: à esquerda, o painel de gerar (Criar, Editar e Efeitos,
 * como no app da Higgsfield); à direita, a galeria. Enquanto houver vídeo na
 * fila (ou indo para o Drive), a tela pede `refreshStudio` a cada 6 s; a
 * action revalida a página e a galeria chega atualizada.
 */

type Tab = "create" | "edit" | "effect"
type LocalRef = StudioRef & { key: string; preview: string | null; uploading: boolean }
type Role = NonNullable<StudioRef["role"]>

const POLL_MS = 6000
const usdFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" })

async function uploadRef(file: File, clientId: string | null): Promise<string> {
  const ticket = await createStudioUpload(file.type, file.size, clientId)
  if (!ticket.ok) throw new Error(ticket.error)
  const body = new FormData()
  body.append("cacheControl", "3600")
  body.append("", file)
  const response = await fetch(ticket.data.uploadUrl, {
    method: "PUT",
    body,
    headers: { "x-upsert": "false", apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" },
  })
  if (!response.ok) throw new Error("Não foi possível enviar o arquivo. Tente de novo.")
  return ticket.data.path
}

function toDraftRefs(refs: LocalRef[]): StudioRef[] {
  return refs.filter((ref) => !ref.uploading).map(({ kind, src, role }) => (role ? { kind, src, role } : { kind, src }))
}

export function StudioView({
  generations,
  clients,
  ready,
}: {
  generations: StudioGeneration[]
  clients: { id: string; name: string }[]
  ready: { higgsfield: boolean; drive: boolean }
}) {
  const [tab, setTab] = useState<Tab>("create")
  const [editKind, setEditKind] = useState<"edit" | "extend">("edit")
  const [clientId, setClientId] = useState<string | null>(null)
  const [settings, setSettings] = useState<StudioDraft>(EMPTY_DRAFT)
  const [prompts, setPrompts] = useState<Record<Tab, string>>({ create: "", edit: "", effect: "" })
  const [refs, setRefs] = useState<Record<Tab, LocalRef[]>>({ create: [], edit: [], effect: [] })
  const [source, setSource] = useState<LocalRef | null>(null)
  const [estimate, setEstimate] = useState<{ key: string; usd: number | null } | null>(null)
  const [isGenerating, startGenerate] = useTransition()

  const draft = fitDraft({
    ...settings,
    mode: tab === "edit" ? editKind : tab,
    preset: tab === "effect" ? (settings.preset ?? EFFECTS[0]!.id) : null,
    prompt: prompts[tab],
    refs: toDraftRefs(refs[tab]),
    source: tab === "edit" && source && !source.uploading ? source.src : null,
  })
  const spec = draftSpec(draft)
  const uploading = refs[tab].some((ref) => ref.uploading) || (tab === "edit" && !!source?.uploading)
  const problem = uploading ? "Aguarde o envio dos arquivos." : draftError(draft)

  // Custo estimado (por vídeo), pedido à Higgsfield quando o rascunho muda.
  const estimateKey = problem || !ready.higgsfield ? null : JSON.stringify({ ...draft, batch: 1 })
  useEffect(() => {
    if (!estimateKey) return
    let alive = true
    const timer = setTimeout(async () => {
      const result = await estimateStudio(JSON.parse(estimateKey))
      if (alive) setEstimate({ key: estimateKey, usd: result.ok ? result.data.usd : null })
    }, 700)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [estimateKey])
  const usd = estimate && estimate.key === estimateKey ? estimate.usd : null

  // Atualiza a galeria enquanto houver vídeo na fila ou indo para o Drive.
  const pending = generations.some(
    (item) =>
      isOpenStatus(item.status) ||
      (ready.drive && item.status === "completed" && !!item.output_url && (item.drive_status === null || item.drive_status === "uploading"))
  )
  useEffect(() => {
    if (!pending) return
    let running = false
    const timer = setInterval(async () => {
      if (running) return
      running = true
      try {
        await refreshStudio()
      } finally {
        running = false
      }
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [pending])

  function patch(next: Partial<StudioDraft>) {
    setSettings((current) => fitDraft({ ...current, ...next }))
  }

  async function addFiles(files: FileList | File[], target: Tab, role?: Role) {
    for (const file of Array.from(files)) {
      const kind = REF_TYPES[file.type]
      if (!kind) {
        toast.error(`${file.name}: use imagem (PNG, JPG, WebP), vídeo MP4 ou áudio WAV.`)
        continue
      }
      const key = crypto.randomUUID()
      const local: LocalRef = { key, kind, src: "", preview: URL.createObjectURL(file), uploading: true, ...(role ? { role } : {}) }
      setRefs((current) => {
        // Personagem e Local têm uma foto só: a nova substitui.
        const kept = role === "character" || role === "location" ? current[target].filter((ref) => ref.role !== role) : current[target]
        return { ...current, [target]: [...kept, local] }
      })
      try {
        const path = await uploadRef(file, clientId)
        setRefs((current) => ({ ...current, [target]: current[target].map((ref) => (ref.key === key ? { ...ref, src: path, uploading: false } : ref)) }))
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Não foi possível enviar o arquivo.")
        setRefs((current) => ({ ...current, [target]: current[target].filter((ref) => ref.key !== key) }))
      }
    }
  }

  async function setSourceFile(file: File) {
    if (file.type !== "video/mp4") {
      toast.error("O vídeo de origem precisa ser MP4.")
      return
    }
    const key = crypto.randomUUID()
    setSource({ key, kind: "video", src: "", preview: URL.createObjectURL(file), uploading: true })
    try {
      const path = await uploadRef(file, clientId)
      setSource((current) => (current?.key === key ? { ...current, src: path, uploading: false } : current))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar o vídeo.")
      setSource((current) => (current?.key === key ? null : current))
    }
  }

  function removeRef(target: Tab, key: string) {
    setRefs((current) => ({ ...current, [target]: current[target].filter((ref) => ref.key !== key) }))
  }

  function mention(token: string) {
    setPrompts((current) => ({ ...current, [tab]: `${current[tab].trimEnd()} ${token} `.trimStart() }))
  }

  function generate() {
    if (problem) return
    startGenerate(async () => {
      const result = await generateStudio(draft, clientId, usd)
      if (!result.ok) toast.error(result.error)
      else toast.success(result.data.queued === 1 ? "Vídeo na fila" : `${result.data.queued} vídeos na fila`)
    })
  }

  /** Volta ao painel com o que gerou o vídeo. */
  function again(item: StudioGeneration) {
    const params = item.params
    const nextTab: Tab = item.mode === "extend" ? "edit" : item.mode
    setTab(nextTab)
    if (item.mode === "edit" || item.mode === "extend") setEditKind(item.mode)
    setClientId(item.client_id)
    patch({
      model: (params.model ?? settings.model) as ModelId,
      preset: params.preset ?? null,
      duration: params.duration ?? settings.duration,
      aspect: params.aspect ?? settings.aspect,
      resolution: params.resolution ?? settings.resolution,
      audio: params.audio ?? settings.audio,
    })
    setPrompts((current) => ({ ...current, [nextTab]: params.prompt ?? item.prompt }))
    setRefs((current) => ({
      ...current,
      [nextTab]: (params.refs ?? []).map((ref) => ({ ...ref, key: crypto.randomUUID(), preview: ref.src.startsWith("https://") ? ref.src : null, uploading: false })),
    }))
    if (params.source) setSource({ key: crypto.randomUUID(), kind: "video", src: params.source, preview: params.source.startsWith("https://") ? params.source : null, uploading: false })
  }

  function sourceFrom(item: StudioGeneration, kind: "edit" | "extend") {
    if (!item.output_url) return
    setTab("edit")
    setEditKind(kind)
    setSource({ key: crypto.randomUUID(), kind: "video", src: item.output_url, preview: item.output_url, uploading: false })
  }

  const clientName = new Map(clients.map((client) => [client.id, client.name]))
  const limits = refLimits(draft)
  const accept = Object.entries(REF_TYPES)
    .filter(([, kind]) => limits[kind] > 0)
    .map(([type]) => type)
    .join(",")
  const cost = usd === null ? null : usdFormat.format(usd * draft.batch)

  return (
    <PageContainer>
      <PageHeader
        title={
          <>
            Studio <em>criativo</em>
          </>
        }
        description="Gere vídeos dos clientes com a Higgsfield: crie do zero, edite, estenda ou aplique um efeito. Os prontos vão para o Drive."
      />

      {!ready.higgsfield ? (
        <p className="mt-6 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning-ink">
          A geração ainda não está configurada: falta a chave da Higgsfield (HIGGSFIELD_API_KEY_ID e HIGGSFIELD_API_KEY_SECRET) na Vercel.
        </p>
      ) : null}

      <PageBody className="lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* Painel de gerar */}
        <section aria-label="Gerar vídeo" className="glass-panel flex flex-col gap-5 rounded-[1.75rem] p-4 sm:p-5">
          <SegmentedControl
            aria-label="Tipo de geração"
            className="self-start"
            value={tab}
            onValueChange={setTab}
            options={[
              { value: "create", label: "Criar vídeo" },
              { value: "edit", label: "Editar" },
              { value: "effect", label: "Efeitos" },
            ]}
          />

          <Field label="Cliente" hint="Pasta no Drive">
            <Select value={clientId ?? "none"} onValueChange={(value) => setClientId(value === "none" ? null : value)}>
              <SelectTrigger className="w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Geral (sem cliente)</SelectItem>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {tab === "create" ? (
            <>
              <ModelPicker value={draft.model} onChange={(model) => patch({ model })} />
              <Field label="Referências" hint={referenceHint(limits)}>
                <RefList refs={refs.create} onRemove={(key) => removeRef("create", key)} />
                <DropZone accept={accept} multiple onFiles={(files) => addFiles(files, "create")} disabled={limits.total === 0}>
                  {draft.model === "kling-3.0" ? "1ª imagem: quadro inicial · 2ª: quadro final" : kindsLabel(limits)}
                </DropZone>
              </Field>
            </>
          ) : null}

          {tab === "edit" ? (
            <>
              <SegmentedControl
                aria-label="Editar ou estender"
                className="self-start"
                value={editKind}
                onValueChange={setEditKind}
                options={[
                  { value: "edit", label: "Editar vídeo" },
                  { value: "extend", label: "Estender vídeo" },
                ]}
              />
              <Field label="Vídeo de origem" hint="MP4 ou um vídeo da galeria">
                {source ? (
                  <div className="relative overflow-hidden rounded-2xl border bg-card-solid">
                    {source.preview ? <video src={source.preview} className="max-h-52 w-full object-contain" muted playsInline controls /> : <div className="p-4 text-sm text-muted-foreground">Vídeo escolhido</div>}
                    {source.uploading ? <Uploading /> : null}
                    <RemoveButton onClick={() => setSource(null)} label="Tirar o vídeo de origem" />
                  </div>
                ) : (
                  <DropZone accept="video/mp4" onFiles={(files) => files[0] && setSourceFile(files[0])}>
                    Envie um MP4 ou use “Editar” num vídeo da galeria
                  </DropZone>
                )}
              </Field>
              <Field label="Referências extras" hint="Opcional">
                <RefList refs={refs.edit} onRemove={(key) => removeRef("edit", key)} />
                <DropZone accept={accept} multiple compact onFiles={(files) => addFiles(files, "edit")}>
                  {kindsLabel(limits)}
                </DropZone>
              </Field>
            </>
          ) : null}

          {tab === "effect" ? (
            <>
              <Field label="Efeito" hint="Seedance 2.5">
                <div role="radiogroup" aria-label="Efeito" className="grid grid-cols-2 gap-2">
                  {EFFECTS.map((preset) => {
                    const active = draft.preset === preset.id
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => patch({ preset: preset.id })}
                        className={cn(
                          "flex flex-col items-start gap-0.5 rounded-2xl border bg-card px-3 py-2.5 text-left transition-colors hover:border-foreground/30",
                          active && "border-primary ring-2 ring-primary/30"
                        )}
                      >
                        <span className="text-[13px] font-semibold">{preset.label}</span>
                        <span className="text-xs leading-4 text-muted-foreground">{preset.blurb}</span>
                      </button>
                    )
                  })}
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Slot label="Personagem" hint="Obrigatório" refs={refs.effect.filter((ref) => ref.role === "character")} onFiles={(files) => addFiles([files[0]!], "effect", "character")} onRemove={(key) => removeRef("effect", key)} />
                <Slot label="Local" hint="Opcional" refs={refs.effect.filter((ref) => ref.role === "location")} onFiles={(files) => addFiles([files[0]!], "effect", "location")} onRemove={(key) => removeRef("effect", key)} />
              </div>
              <Slot
                label="Produtos"
                hint="Opcional · até 3"
                refs={refs.effect.filter((ref) => ref.role === "product")}
                multiple
                full={refs.effect.filter((ref) => ref.role === "product").length >= 3}
                onFiles={(files) => addFiles(Array.from(files).slice(0, 3 - refs.effect.filter((ref) => ref.role === "product").length), "effect", "product")}
                onRemove={(key) => removeRef("effect", key)}
              />
            </>
          ) : null}

          <Field
            label={tab === "effect" ? "Instruções extras" : "Prompt"}
            hint={tab === "effect" ? "Opcional" : `${prompts[tab].length}/${PROMPT_MAX}`}
          >
            <Textarea
              value={prompts[tab]}
              maxLength={PROMPT_MAX}
              onChange={(event) => setPrompts((current) => ({ ...current, [tab]: event.target.value }))}
              placeholder={
                tab === "effect"
                  ? "Ex.: luz de fim de tarde, roupa azul"
                  : tab === "edit"
                    ? editKind === "edit"
                      ? "O que muda no vídeo? Ex.: troca o fundo por uma praia"
                      : "Como o vídeo continua?"
                    : "Descreva a cena. Mencione as referências com @ (ex.: @img1 segura o produto)"
              }
              className="min-h-28 rounded-2xl"
            />
            {tab !== "effect" && refs[tab].length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {refs[tab].map((ref, index) => (
                  <button
                    key={ref.key}
                    type="button"
                    onClick={() => mention(refToken(refs[tab], index))}
                    className="rounded-full border bg-card px-2 py-0.5 font-mono text-[11px] text-brand-ink hover:border-primary"
                  >
                    {refToken(refs[tab], index)}
                  </button>
                ))}
              </div>
            ) : null}
          </Field>

          <div className="flex flex-wrap gap-2">
            {usesDuration(draft) ? (
              <ChipSelect label="Duração" value={String(draft.duration)} options={spec.durations.map((value) => ({ value: String(value), label: `${value}s` }))} onChange={(value) => patch({ duration: Number(value) })} />
            ) : null}
            {usesAspect(draft) ? (
              <ChipSelect label="Formato" value={draft.aspect} options={spec.aspects.map((value) => ({ value, label: value }))} onChange={(aspect) => patch({ aspect })} />
            ) : null}
            {spec.resolutions.length > 0 ? (
              <ChipSelect label="Resolução" value={draft.resolution} options={spec.resolutions.map((value) => ({ value, label: value }))} onChange={(resolution) => patch({ resolution })} />
            ) : null}
            {spec.audio ? (
              <button
                type="button"
                aria-pressed={draft.audio}
                onClick={() => patch({ audio: !draft.audio })}
                className={cn("flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium", draft.audio ? "text-foreground" : "text-muted-foreground")}
              >
                {draft.audio ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                {draft.audio ? "Com som" : "Sem som"}
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 items-center rounded-full border bg-card px-1" aria-label="Quantidade">
              <Button variant="ghost" size="icon" className="size-9 rounded-full" aria-label="Menos" disabled={draft.batch <= 1} onClick={() => patch({ batch: draft.batch - 1 })}>
                <Minus />
              </Button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">
                {draft.batch}/{BATCH_MAX}
              </span>
              <Button variant="ghost" size="icon" className="size-9 rounded-full" aria-label="Mais" disabled={draft.batch >= BATCH_MAX} onClick={() => patch({ batch: draft.batch + 1 })}>
                <Plus />
              </Button>
            </div>
            <Button className="h-11 flex-1 gap-2 rounded-full text-[15px] shadow-glow" disabled={!!problem || isGenerating || !ready.higgsfield} onClick={generate}>
              {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Gerar
              {cost ? <span className="font-normal opacity-80">· {cost}</span> : null}
            </Button>
          </div>
          {problem && !uploading ? <p className="-mt-2 text-xs text-muted-foreground">{problem}</p> : null}
        </section>

        {/* Galeria */}
        <section aria-label="Galeria" className="mt-8 flex min-w-0 flex-col gap-4 lg:mt-0">
          <SectionTitle count={generations.length}>Galeria</SectionTitle>
          {generations.length === 0 ? (
            <EmptyPanel icon={Clapperboard} title="Nenhum vídeo ainda">
              Os vídeos gerados aparecem aqui e vão para a pasta do cliente no Drive.
            </EmptyPanel>
          ) : (
            <div className="grid grid-cols-2 items-start gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
              {generations.map((item) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  client={item.client_id ? (clientName.get(item.client_id) ?? null) : null}
                  driveReady={ready.drive}
                  onAgain={() => again(item)}
                  onSource={(kind) => sourceFrom(item, kind)}
                />
              ))}
            </div>
          )}
        </section>
      </PageBody>
    </PageContainer>
  )
}

function referenceHint(limits: ReturnType<typeof refLimits>): string {
  return limits.total === 0 ? "Este modelo não usa referências" : `Até ${limits.total}`
}

function kindsLabel(limits: ReturnType<typeof refLimits>): string {
  const kinds = [limits.image > 0 && "Imagem", limits.video > 0 && "Vídeo", limits.audio > 0 && "Áudio"].filter(Boolean)
  return kinds.join(" · ")
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="eyebrow">{label}</span>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
    </div>
  )
}

function ModelPicker({ value, onChange }: { value: ModelId; onChange: (model: ModelId) => void }) {
  const [open, setOpen] = useState(false)
  const current = modelSpec(value)
  return (
    <Field label="Modelo">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="flex items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-colors hover:border-foreground/30">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-navy text-primary-foreground">
              <Film className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{current.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{current.blurb}</span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="glass-surface w-[var(--radix-popover-trigger-width)] rounded-2xl p-1.5">
          {MODELS.map((model) => (
            <button
              key={model.id}
              type="button"
              onClick={() => {
                onChange(model.id)
                setOpen(false)
              }}
              className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left hover:bg-accent"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{model.label}</span>
                <span className="block text-xs text-muted-foreground">{model.blurb}</span>
              </span>
              {model.id === value ? <Check className="mt-0.5 size-4 text-primary" /> : null}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </Field>
  )
}

function DropZone({
  accept,
  multiple = false,
  compact = false,
  disabled = false,
  onFiles,
  children,
}: {
  accept: string
  multiple?: boolean
  compact?: boolean
  disabled?: boolean
  onFiles: (files: FileList) => void
  children: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => input.current?.click()}
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        if (!disabled && event.dataTransfer.files.length > 0) onFiles(event.dataTransfer.files)
      }}
      className={cn(
        "flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-foreground/20 bg-card/60 text-center text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
        compact ? "py-3" : "py-6",
        over && "border-primary bg-primary/5 text-foreground"
      )}
    >
      <ImagePlus className="size-5" />
      <span>{children}</span>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          if (event.target.files?.length) onFiles(event.target.files)
          event.target.value = ""
        }}
      />
    </button>
  )
}

function RefList({ refs, onRemove }: { refs: LocalRef[]; onRemove: (key: string) => void }) {
  if (refs.length === 0) return null
  return (
    <ul className="grid grid-cols-4 gap-2">
      {refs.map((ref, index) => (
        <li key={ref.key}>
          <RefThumb ref_={ref} token={refToken(refs, index)} onRemove={() => onRemove(ref.key)} />
        </li>
      ))}
    </ul>
  )
}

function RefThumb({ ref_, token, wide = false, onRemove }: { ref_: LocalRef; token?: string; wide?: boolean; onRemove: () => void }) {
  return (
    <div className={cn("relative overflow-hidden rounded-xl border bg-card-solid", wide ? "aspect-[4/3]" : "aspect-square")}>
      <RefPreview kind={ref_.kind} preview={ref_.preview} />
      {token ? <span className="absolute bottom-1 left-1 rounded-full bg-background/85 px-1.5 font-mono text-[10px] text-brand-ink">{token}</span> : null}
      {ref_.uploading ? <Uploading /> : null}
      <RemoveButton onClick={onRemove} label="Tirar a referência" />
    </div>
  )
}

function RefPreview({ kind, preview }: { kind: RefKind; preview: string | null }) {
  if (preview && kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) do arquivo escolhido
    return <img src={preview} alt="" className="size-full object-cover" />
  }
  if (preview && kind === "video") return <video src={preview} className="size-full object-cover" muted playsInline />
  const Icon = kind === "audio" ? AudioLines : kind === "video" ? Film : ImagePlus
  return (
    <span className="flex size-full items-center justify-center text-muted-foreground">
      <Icon className="size-5" />
    </span>
  )
}

function Uploading() {
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-background/60">
      <Loader2 className="size-4 animate-spin" aria-label="Enviando" />
    </span>
  )
}

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-background/85 text-foreground hover:bg-background">
      <X className="size-3.5" />
    </button>
  )
}

function Slot({
  label,
  hint,
  refs,
  multiple = false,
  full = false,
  onFiles,
  onRemove,
}: {
  label: string
  hint: string
  refs: LocalRef[]
  multiple?: boolean
  full?: boolean
  onFiles: (files: FileList) => void
  onRemove: (key: string) => void
}) {
  return (
    <Field label={label} hint={hint}>
      <div className={cn("grid gap-2", multiple ? "grid-cols-4" : "grid-cols-1")}>
        {refs.map((ref) => (
          <RefThumb key={ref.key} ref_={ref} wide={!multiple} onRemove={() => onRemove(ref.key)} />
        ))}
        {(multiple ? !full : refs.length === 0) ? (
          <div className={cn(multiple ? "aspect-square" : "aspect-[4/3]", "[&>button]:h-full")}>
            <DropZone accept="image/png,image/jpeg,image/webp" multiple={multiple} compact onFiles={onFiles}>
              {multiple ? "" : "Foto"}
            </DropZone>
          </div>
        ) : null}
      </div>
    </Field>
  )
}

function ChipSelect({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger size="sm" aria-label={label} className="h-8 rounded-full bg-card px-3 text-xs font-medium">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function GalleryCard({
  item,
  client,
  driveReady,
  onAgain,
  onSource,
}: {
  item: StudioGeneration
  client: string | null
  driveReady: boolean
  onAgain: () => void
  onSource: (kind: "edit" | "extend") => void
}) {
  const [confirm, setConfirm] = useState(false)
  const [busy, startBusy] = useTransition()
  const aspect = (item.params.aspect ?? "9:16").replace(":", " / ")
  const [openedAt] = useState(() => Date.now())
  const expired = item.output_expires_at ? new Date(item.output_expires_at).getTime() < openedAt : false
  const playable = item.status === "completed" && item.output_url && !expired
  const meta = [modelSpec(item.model).label, item.params.duration && item.mode !== "edit" ? `${item.params.duration}s` : null, item.params.aspect, item.params.resolution].filter(Boolean)

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border bg-card">
      <div className="relative bg-card-solid" style={{ aspectRatio: aspect }}>
        {playable ? (
          <video src={item.output_url!} className="size-full object-cover" controls playsInline preload="metadata" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground">
            {isOpenStatus(item.status) ? <Loader2 className="size-6 animate-spin text-primary" /> : <Wand2 className="size-6" />}
            <span className={cn(item.status === "failed" || item.status === "nsfw" ? "text-overdue" : undefined)}>
              {expired && item.status === "completed" ? "O link da Higgsfield expirou" : STATUS_LABELS[item.status]}
            </span>
            {item.error ? <span className="line-clamp-3 text-xs">{item.error}</span> : null}
          </div>
        )}
        {playable ? <span className="absolute top-2 left-2 rounded-full bg-background/85 px-2 py-0.5 text-[11px] font-medium">{STATUS_LABELS[item.status]}</span> : null}
      </div>
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold" title={item.prompt}>
              {generationTitle(item)}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {client ?? "Geral"} · {meta.join(" · ")}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 rounded-full" aria-label="Ações do vídeo" disabled={busy}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onAgain}>
                <RotateCcw />
                Gerar de novo
              </DropdownMenuItem>
              {playable ? (
                <>
                  <DropdownMenuItem onSelect={() => onSource("edit")}>
                    <Wand2 />
                    Editar este vídeo
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onSource("extend")}>
                    <Film />
                    Estender este vídeo
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={item.output_url!} target="_blank" rel="noreferrer" download>
                      <Download />
                      Baixar
                    </a>
                  </DropdownMenuItem>
                </>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
                <Trash2 />
                Apagar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {driveReady && item.status === "completed" ? (
          <DriveChip
            item={item}
            busy={busy}
            onRetry={() =>
              startBusy(async () => {
                const result = await retryStudioDrive(item.id)
                if (!result.ok) toast.error(result.error)
              })
            }
          />
        ) : null}
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar este vídeo da galeria?</AlertDialogTitle>
            <AlertDialogDescription>O arquivo que já está no Drive continua lá.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                startBusy(async () => {
                  const result = await deleteStudioGeneration(item.id)
                  if (!result.ok) toast.error(result.error)
                })
              }
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}

function DriveChip({ item, busy, onRetry }: { item: StudioGeneration; busy: boolean; onRetry: () => void }) {
  if (item.drive_status === "done" && item.drive_url) {
    return (
      <a href={item.drive_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs font-medium text-success-ink hover:border-success">
        <Check className="size-3.5" />
        Salvo no Drive
      </a>
    )
  }
  if (item.drive_status === "failed") {
    return (
      <button type="button" disabled={busy} onClick={onRetry} className="flex items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs font-medium text-overdue hover:border-overdue">
        <RotateCcw className="size-3.5" />
        Drive falhou · tentar de novo
      </button>
    )
  }
  return (
    <span className="flex items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
      <CloudUpload className="size-3.5" />
      Indo para o Drive…
    </span>
  )
}
