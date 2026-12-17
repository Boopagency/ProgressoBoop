/*
 * Studio criativo: os modelos de vídeo da Higgsfield que o app usa, os efeitos
 * da Boop e a montagem do pedido. Puro (sem rede): a tela usa para mostrar só
 * os controles que o modelo aceita e o servidor usa para validar e montar o
 * corpo que vai para a API. Os limites seguem a documentação de cada modelo em
 * docs.higgsfield.ai (a API recusa campo a mais).
 */

export type StudioMode = "create" | "edit" | "extend" | "effect"
export type RefKind = "image" | "video" | "audio"
export type StudioStatus = "queued" | "in_progress" | "completed" | "failed" | "nsfw" | "canceled"

/** Uma referência: caminho no bucket `studio` ou link https (um vídeo da galeria, por exemplo). */
export interface StudioRef {
  kind: RefKind
  src: string
  /** Só nos efeitos: o papel da imagem. */
  role?: "character" | "location" | "product"
}

export interface StudioDraft {
  mode: StudioMode
  model: ModelId
  preset: string | null
  prompt: string
  refs: StudioRef[]
  /** Vídeo de origem de editar e estender. */
  source: string | null
  duration: number
  aspect: string
  resolution: string
  audio: boolean
  batch: number
}

export interface ModelSpec {
  id: ModelId
  label: string
  blurb: string
  /** Quantas referências de cada tipo (e no total). */
  limits: Record<RefKind, number> & { total: number }
  /** Pelo menos uma referência (os modelos "reference-to-video" sem texto puro). */
  needsRef: boolean
  durations: number[]
  aspects: string[]
  resolutions: string[]
  /** Liga ou desliga o som gerado. */
  audio: boolean
}

export type ModelId = "seedance-2.5" | "seedance-2.0" | "kling-3.0" | "wan-2.7"

const SEEDANCE_DURATIONS = [4, 5, 6, 8, 10, 12, 15, 20, 25, 30]
const ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"]

export const MODELS: ModelSpec[] = [
  {
    id: "seedance-2.5",
    label: "Seedance 2.5",
    blurb: "Vídeos cinematográficos de até 30 s, com imagem, vídeo e áudio de referência",
    limits: { image: 30, video: 10, audio: 10, total: 50 },
    needsRef: false,
    durations: SEEDANCE_DURATIONS,
    aspects: ASPECTS,
    resolutions: ["480p", "720p", "1080p"],
    audio: true,
  },
  {
    id: "seedance-2.0",
    label: "Seedance 2.0",
    blurb: "Até 15 s em 4K, guiado por referências",
    limits: { image: 9, video: 3, audio: 3, total: 15 },
    needsRef: true,
    durations: [4, 5, 6, 8, 10, 12, 15],
    aspects: ASPECTS,
    resolutions: ["480p", "720p", "1080p", "4k"],
    audio: true,
  },
  {
    id: "kling-3.0",
    label: "Kling 3.0 Pro",
    blurb: "Movimento realista; a 1ª imagem é o quadro inicial e a 2ª, o final",
    limits: { image: 2, video: 0, audio: 0, total: 2 },
    needsRef: false,
    durations: [3, 5, 8, 10, 12, 15],
    aspects: ["16:9", "9:16", "1:1"],
    resolutions: [],
    audio: true,
  },
  {
    id: "wan-2.7",
    label: "Wan 2.7",
    blurb: "Até 10 s, mantém o personagem das referências",
    limits: { image: 5, video: 5, audio: 0, total: 5 },
    needsRef: true,
    durations: [2, 4, 5, 6, 8, 10],
    aspects: ["16:9", "9:16"],
    resolutions: ["720p", "1080p"],
    audio: false,
  },
]

/** Editar e estender usam o Seedance 2.5 (os únicos com edição na API). */
const EDIT_LIMITS = { image: 9, video: 3, audio: 3, total: 15 }

export interface EffectPreset {
  id: string
  label: string
  blurb: string
  /** O texto do efeito, com as imagens já como "[Image N]" (null quando falta). */
  prompt: (parts: { character: string; location: string | null; products: string | null }) => string
}

/*
 * Efeitos da Boop: um movimento pronto em cima do Seedance 2.5 com as fotos
 * do cliente (a API não tem os efeitos do app da Higgsfield).
 */
export const EFFECTS: EffectPreset[] = [
  {
    id: "floating-fall",
    label: "Queda flutuante",
    blurb: "Cai de costas em câmera lenta, roupa e cabelo flutuando",
    prompt: ({ character, location, products }) =>
      `${character} falls slowly backwards through the air in slow motion, hair and clothes floating weightlessly${location ? `, above ${location}` : ", above a dreamy sky"}${products ? `, holding ${products}` : ""}. The camera follows the fall from above, soft cinematic light, shallow depth of field.`,
  },
  {
    id: "orbit",
    label: "Órbita 360°",
    blurb: "A câmera gira em volta da pessoa",
    prompt: ({ character, location, products }) =>
      `Smooth 360-degree camera orbit around ${character} standing confidently${location ? ` in ${location}` : ""}${products ? ` with ${products}` : ""}. Steady gimbal movement, natural light, cinematic look, the face stays consistent.`,
  },
  {
    id: "product-hero",
    label: "Produto em destaque",
    blurb: "Apresenta o produto para a câmera, com closes",
    prompt: ({ character, location, products }) =>
      `${character} presents ${products ?? "the product"} to the camera with a confident smile${location ? ` in ${location}` : ""}. Macro close-ups of ${products ?? "the product"}, slow push-in, premium commercial lighting.`,
  },
  {
    id: "power-walk",
    label: "Entrada de impacto",
    blurb: "Caminha em direção à câmera, em câmera lenta",
    prompt: ({ character, location, products }) =>
      `${character} walks toward the camera in slow motion with confident steps${location ? ` through ${location}` : ""}${products ? `, carrying ${products}` : ""}. Wind in the hair, low-angle tracking shot, cinematic contrast.`,
  },
  {
    id: "dolly-zoom",
    label: "Dolly zoom",
    blurb: "O fundo estica e a pessoa fica parada (efeito vertigem)",
    prompt: ({ character, location, products }) =>
      `Dolly zoom (vertigo effect) on ${character}${products ? ` holding ${products}` : ""}: the subject stays the same size while the background${location ? `, ${location},` : ""} stretches away. Dramatic, cinematic, sharp focus on the face.`,
  },
]

export const BATCH_MAX = 4
export const PROMPT_MAX = 2500

export const STATUS_LABELS: Record<StudioStatus, string> = {
  queued: "Na fila",
  in_progress: "Gerando",
  completed: "Pronto",
  failed: "Falhou",
  nsfw: "Bloqueado",
  canceled: "Cancelado",
}

export function isOpenStatus(status: StudioStatus): boolean {
  return status === "queued" || status === "in_progress"
}

export function modelSpec(id: string): ModelSpec {
  return MODELS.find((model) => model.id === id) ?? MODELS[0]!
}

export function effectPreset(id: string | null): EffectPreset | null {
  return EFFECTS.find((preset) => preset.id === id) ?? null
}

/** Os controles que valem no modo (editar e estender usam o Seedance 2.5). */
export function draftSpec(draft: Pick<StudioDraft, "mode" | "model">): ModelSpec {
  return draft.mode === "create" ? modelSpec(draft.model) : modelSpec("seedance-2.5")
}

export function refLimits(draft: Pick<StudioDraft, "mode" | "model">): ModelSpec["limits"] {
  if (draft.mode === "edit" || draft.mode === "extend") return EDIT_LIMITS
  if (draft.mode === "effect") return { image: 5, video: 0, audio: 0, total: 5 }
  return draftSpec(draft).limits
}

/** O Kling com imagem segue o formato da imagem; a edição segue o do vídeo de origem. */
export function usesAspect(draft: Pick<StudioDraft, "mode" | "model" | "refs">): boolean {
  if (draft.mode === "edit" || draft.mode === "extend") return false
  if (draft.mode === "create" && draft.model === "kling-3.0") return !draft.refs.some((ref) => ref.kind === "image")
  return true
}

export function usesDuration(draft: Pick<StudioDraft, "mode">): boolean {
  return draft.mode !== "edit"
}

/** Como a referência aparece na tela e no prompt: @img1, @vid2, @aud1. */
export function refToken(refs: StudioRef[], index: number): string {
  const ref = refs[index]!
  const n = refs.slice(0, index + 1).filter((other) => other.kind === ref.kind).length
  return `@${ref.kind === "image" ? "img" : ref.kind === "video" ? "vid" : "aud"}${n}`
}

/**
 * O prompt como vai para o modelo: @img1 vira [Image 1] (a posição na lista
 * de imagens enviada). ponytail: a Higgsfield não documenta a sintaxe de
 * menção na API; se o modelo ignorar, trocar só aqui.
 */
export function modelPrompt(prompt: string): string {
  const names = { img: "Image", vid: "Video", aud: "Audio" } as const
  return prompt.replace(/@(img|vid|aud)(\d+)\b/g, (_, kind: keyof typeof names, n: string) => `[${names[kind]} ${n}]`)
}

/** O que impede gerar, ou null. A tela desliga o botão e o servidor recusa com a mesma mensagem. */
export function draftError(draft: StudioDraft): string | null {
  const spec = draftSpec(draft)
  const limits = refLimits(draft)
  const prompt = draft.prompt.trim()
  if (prompt.length > PROMPT_MAX) return `O prompt passa de ${PROMPT_MAX} caracteres.`
  if (!Number.isInteger(draft.batch) || draft.batch < 1 || draft.batch > BATCH_MAX) return `Gere de 1 a ${BATCH_MAX} de uma vez.`
  for (const kind of ["image", "video", "audio"] as const) {
    const count = draft.refs.filter((ref) => ref.kind === kind).length
    if (count > limits[kind]) {
      if (limits[kind] === 0) return `Esse modo não aceita ${kind === "image" ? "imagem" : kind === "video" ? "vídeo" : "áudio"} de referência.`
      return `No máximo ${limits[kind]} ${kind === "image" ? "imagens" : kind === "video" ? "vídeos" : "áudios"} de referência.`
    }
  }
  if (draft.refs.length > limits.total) return `No máximo ${limits.total} referências.`
  if (usesDuration(draft) && !spec.durations.includes(draft.duration)) return "Escolha uma duração da lista."
  if (usesAspect(draft) && !spec.aspects.includes(draft.aspect)) return "Escolha um formato da lista."
  if (spec.resolutions.length > 0 && !spec.resolutions.includes(draft.resolution)) return "Escolha uma resolução da lista."

  if (draft.mode === "effect") {
    if (!effectPreset(draft.preset)) return "Escolha um efeito."
    if (!draft.refs.some((ref) => ref.role === "character")) return "Envie a foto da pessoa (Personagem)."
    return null
  }
  if (draft.mode === "edit" || draft.mode === "extend") {
    if (!draft.source) return draft.mode === "edit" ? "Escolha o vídeo que vai ser editado." : "Escolha o vídeo que vai ser estendido."
    if (!prompt) return draft.mode === "edit" ? "Descreva o que muda no vídeo." : "Descreva como o vídeo continua."
    return null
  }
  if (spec.needsRef && draft.refs.length === 0) return `O ${spec.label} precisa de pelo menos uma referência.`
  if (!prompt) return "Escreva o prompt."
  return null
}

/** Em qual endereço da Higgsfield o pedido vai. */
export function draftEndpoint(draft: StudioDraft): string {
  if (draft.mode === "edit") return "/bytedance/seedance-2.5/video-edit"
  if (draft.mode === "extend") return "/bytedance/seedance-2.5/video-extend"
  if (draft.mode === "effect") return "/bytedance/seedance-2.5/reference-to-video"
  switch (draft.model) {
    case "seedance-2.5":
      return draft.refs.length > 0 ? "/bytedance/seedance-2.5/reference-to-video" : "/bytedance/seedance-2.5/text-to-video"
    case "seedance-2.0":
      return "/bytedance/seedance-2.0/reference-to-video"
    case "kling-3.0":
      return draft.refs.length > 0 ? "/kling-video/v3.0/pro/image-to-video" : "/kling-video/v3.0/pro/text-to-video"
    case "wan-2.7":
      return "/wan/v2.7/reference-to-video"
  }
}

/** As referências na ordem do efeito: pessoa, lugar e produtos. */
function effectRefs(refs: StudioRef[]): StudioRef[] {
  const order = { character: 0, location: 1, product: 2 }
  return [...refs.filter((ref) => ref.role)].sort((a, b) => order[a.role!] - order[b.role!])
}

/**
 * O corpo do pedido, com os links já assinados (`url(src)`). Supõe o rascunho
 * válido (`draftError` null).
 */
export function draftBody(draft: StudioDraft, url: (src: string) => string): Record<string, unknown> {
  const refs = draft.mode === "effect" ? effectRefs(draft.refs) : draft.refs
  const urls = (kind: RefKind) => refs.filter((ref) => ref.kind === kind).map((ref) => url(ref.src))
  const media = () => {
    const out: Record<string, string[]> = {}
    for (const [kind, key] of [["image", "image_urls"], ["video", "video_urls"], ["audio", "audio_urls"]] as const) {
      const list = urls(kind)
      if (list.length > 0) out[key] = list
    }
    return out
  }
  const prompt = modelPrompt(draft.prompt.trim())

  if (draft.mode === "effect") {
    const preset = effectPreset(draft.preset)!
    const tag = (role: StudioRef["role"]) =>
      refs.flatMap((ref, index) => (ref.role === role ? [`[Image ${index + 1}]`] : [])).join(" and ") || null
    const text = preset.prompt({ character: tag("character") ?? "[Image 1]", location: tag("location"), products: tag("product") })
    return {
      prompt: prompt ? `${text} ${prompt}` : text,
      ...media(),
      duration: draft.duration,
      resolution: draft.resolution,
      aspect_ratio: draft.aspect,
      generate_audio: draft.audio,
    }
  }
  if (draft.mode === "edit" || draft.mode === "extend") {
    return {
      prompt,
      video_url: url(draft.source!),
      ...media(),
      ...(draft.mode === "extend" ? { duration: draft.duration } : {}),
      resolution: draft.resolution,
      generate_audio: draft.audio,
    }
  }
  switch (draft.model) {
    case "seedance-2.5":
    case "seedance-2.0":
      return {
        prompt,
        ...media(),
        duration: draft.duration,
        resolution: draft.resolution,
        aspect_ratio: draft.aspect,
        generate_audio: draft.audio,
      }
    case "kling-3.0": {
      const [first, last] = urls("image")
      return {
        prompt,
        ...(first ? { image_url: first } : { aspect_ratio: draft.aspect }),
        ...(last ? { last_image_url: last } : {}),
        duration: draft.duration,
        sound: draft.audio ? "on" : "off",
      }
    }
    case "wan-2.7":
      return {
        prompt,
        ...media(),
        duration: draft.duration,
        resolution: draft.resolution,
        aspect_ratio: draft.aspect,
      }
  }
}

/** Mantém os controles válidos quando o modo ou o modelo muda (ex.: 30 s no Wan vira 10 s). */
export function fitDraft(draft: StudioDraft): StudioDraft {
  const spec = draftSpec(draft)
  const nearest = (options: number[], value: number) =>
    options.reduce((best, option) => (Math.abs(option - value) < Math.abs(best - value) ? option : best), options[0]!)
  return {
    ...draft,
    duration: nearest(spec.durations, draft.duration),
    aspect: spec.aspects.includes(draft.aspect) ? draft.aspect : spec.aspects[0]!,
    resolution: spec.resolutions.length === 0 || spec.resolutions.includes(draft.resolution) ? draft.resolution : spec.resolutions.at(-1)!,
  }
}

export const EMPTY_DRAFT: StudioDraft = {
  mode: "create",
  model: "seedance-2.5",
  preset: null,
  prompt: "",
  refs: [],
  source: null,
  duration: 5,
  aspect: "9:16",
  resolution: "1080p",
  audio: true,
  batch: 1,
}

/** Lê o rascunho que veio do navegador (o servidor não confia no formato). */
export function parseDraft(raw: unknown): StudioDraft | null {
  if (!raw || typeof raw !== "object") return null
  const value = raw as Record<string, unknown>
  const modes: StudioMode[] = ["create", "edit", "extend", "effect"]
  if (!modes.includes(value.mode as StudioMode)) return null
  if (!MODELS.some((model) => model.id === value.model)) return null
  if (!Array.isArray(value.refs)) return null
  const refs: StudioRef[] = []
  for (const item of value.refs) {
    const ref = item as Record<string, unknown>
    if (!["image", "video", "audio"].includes(ref?.kind as string) || typeof ref.src !== "string" || !isRefSource(ref.src)) return null
    if (ref.role !== undefined && !["character", "location", "product"].includes(ref.role as string)) return null
    refs.push({ kind: ref.kind as RefKind, src: ref.src, ...(ref.role ? { role: ref.role as StudioRef["role"] } : {}) })
  }
  const source = typeof value.source === "string" && isRefSource(value.source) ? value.source : null
  return {
    mode: value.mode as StudioMode,
    model: value.model as ModelId,
    preset: typeof value.preset === "string" ? value.preset : null,
    prompt: typeof value.prompt === "string" ? value.prompt : "",
    refs,
    source,
    duration: Number(value.duration),
    aspect: String(value.aspect ?? ""),
    resolution: String(value.resolution ?? ""),
    audio: value.audio === true,
    batch: Number(value.batch),
  }
}

/** Caminho no bucket (`<pasta>/<arquivo>`, sem "..") ou link https. */
export function isRefSource(src: string): boolean {
  if (src.startsWith("https://")) return src.length <= 4000
  return /^[\w-]+\/[\w.-]+$/.test(src) && !src.includes("..")
}

/** Tipos aceitos nas referências (os da Higgsfield). */
export const REF_TYPES: Record<string, RefKind> = {
  "image/png": "image",
  "image/jpeg": "image",
  "image/webp": "image",
  "video/mp4": "video",
  "audio/wav": "audio",
  "audio/x-wav": "audio",
}
export const REF_FILE_MAX = 50 * 1024 * 1024

/** Nome do arquivo no Drive: "2026-12-17 Alfa - Queda flutuante - a1b2c3.mp4". */
export function driveFileName(input: { date: string; client: string | null; title: string; id: string }): string {
  const title = input.title.replace(/[\\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60)
  return `${input.date} ${input.client ?? "Boop"} - ${title || "vídeo"} - ${input.id.slice(0, 6)}.mp4`
}

/** Um vídeo da galeria. */
export interface StudioGeneration {
  id: string
  client_id: string | null
  batch_id: string
  mode: StudioMode
  model: string
  preset: string | null
  prompt: string
  /** O rascunho que gerou o vídeo (para "gerar de novo"). */
  params: Partial<StudioDraft>
  status: StudioStatus
  error: string | null
  output_url: string | null
  output_expires_at: string | null
  cost_usd: number | null
  drive_status: "uploading" | "done" | "failed" | null
  drive_url: string | null
  created_at: string
}

/** Título curto do vídeo na galeria e no Drive. */
export function generationTitle(item: Pick<StudioGeneration, "mode" | "model" | "preset" | "prompt">): string {
  if (item.mode === "effect") return effectPreset(item.preset)?.label ?? "Efeito"
  const prompt = item.prompt.trim().replace(/@(img|vid|aud)\d+/g, "").replace(/\s+/g, " ").trim()
  if (prompt) return prompt.length > 48 ? `${prompt.slice(0, 47)}…` : prompt
  return item.mode === "edit" ? "Edição" : item.mode === "extend" ? "Continuação" : modelSpec(item.model).label
}
