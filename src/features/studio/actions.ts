"use server"

import { revalidatePath } from "next/cache"

import { requireUser } from "@/features/auth/session"
import { driveReady, saveVideoToDrive } from "@/features/studio/drive"
import { estimateVideo, submitVideo, videoStatus } from "@/features/studio/higgsfield"
import {
  REF_FILE_MAX,
  REF_TYPES,
  draftBody,
  draftEndpoint,
  draftError,
  driveFileName,
  generationTitle,
  parseDraft,
  type StudioDraft,
  type StudioGeneration,
} from "@/features/studio/logic"
import { todayKey } from "@/lib/dates"
import { dbFailure } from "@/lib/supabase/errors"
import { createClient, type SupabaseServerClient } from "@/lib/supabase/server"
import type { Json } from "@/lib/supabase/database.types"
import type { ActionResult } from "@/lib/types"
import { isUuid } from "@/lib/utils"

/*
 * Studio: as referências vão do navegador direto ao bucket `studio` (URL
 * assinada); o servidor monta o pedido, manda para a Higgsfield com links
 * assinados das referências e guarda cada vídeo na galeria. A tela chama
 * `refreshStudio` enquanto houver vídeo na fila: ele consulta a Higgsfield e
 * envia os prontos para o Drive.
 */

const BUCKET = "studio"
/** Os links das referências valem um dia (a fila da Higgsfield costuma levar minutos). */
const REF_LINK_SECONDS = 24 * 60 * 60
const DRIVE_STUCK_MS = 10 * 60 * 1000

function refreshApp() {
  revalidatePath("/studio")
}

/** URL assinada para o navegador enviar uma referência. */
export async function createStudioUpload(type: string, size: number, clientId: string | null): Promise<ActionResult<{ uploadUrl: string; path: string }>> {
  await requireUser()
  if (!REF_TYPES[type]) return { ok: false, error: "Use imagem (PNG, JPG, WebP), vídeo MP4 ou áudio WAV." }
  if (!Number.isFinite(size) || size <= 0 || size > REF_FILE_MAX) return { ok: false, error: "O arquivo passa de 50 MB." }
  const extension = type.split("/")[1]!.replace("x-", "").replace("jpeg", "jpg")
  const path = `${clientId && isUuid(clientId) ? clientId : "geral"}/${crypto.randomUUID()}.${extension}`
  const supabase = await createClient()
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path)
  if (error || !data) {
    console.error("[studio] envio:", error?.message)
    return { ok: false, error: "Não foi possível preparar o envio." }
  }
  return { ok: true, data: { uploadUrl: data.signedUrl, path } }
}

/** O rascunho validado e o corpo do pedido com os links assinados. */
async function prepare(supabase: SupabaseServerClient, raw: unknown): Promise<{ draft: StudioDraft; endpoint: string; body: Record<string, unknown> } | { error: string }> {
  const draft = parseDraft(raw)
  if (!draft) return { error: "Pedido inválido." }
  const problem = draftError(draft)
  if (problem) return { error: problem }

  const paths = [...draft.refs.map((ref) => ref.src), ...(draft.source ? [draft.source] : [])].filter((src) => !src.startsWith("https://"))
  const signed = new Map<string, string>()
  if (paths.length > 0) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, REF_LINK_SECONDS)
    if (error || !data) return { error: "Não foi possível ler as referências." }
    for (const item of data) {
      if (!item.signedUrl || !item.path) return { error: "Uma referência não existe mais. Envie de novo." }
      signed.set(item.path, item.signedUrl)
    }
  }
  const url = (src: string) => (src.startsWith("https://") ? src : signed.get(src)!)
  return { draft, endpoint: draftEndpoint(draft), body: draftBody(draft, url) }
}

/** Custo estimado de um vídeo, em dólares (null quando a Higgsfield não estima). */
export async function estimateStudio(raw: unknown): Promise<ActionResult<{ usd: number | null }>> {
  await requireUser()
  const supabase = await createClient()
  const prepared = await prepare(supabase, raw)
  if ("error" in prepared) return { ok: false, error: prepared.error }
  return { ok: true, data: { usd: await estimateVideo(prepared.endpoint, prepared.body) } }
}

/** Gera o lote: um pedido por vídeo, cada um com sua linha na galeria. */
export async function generateStudio(raw: unknown, clientId: string | null, usd: number | null): Promise<ActionResult<{ queued: number }>> {
  await requireUser()
  if (clientId !== null && !isUuid(clientId)) return { ok: false, error: "Cliente inválido." }
  const supabase = await createClient()
  const prepared = await prepare(supabase, raw)
  if ("error" in prepared) return { ok: false, error: prepared.error }
  const { draft, endpoint, body } = prepared

  const batchId = crypto.randomUUID()
  const rows = Array.from({ length: draft.batch }, () => ({
    client_id: clientId,
    batch_id: batchId,
    mode: draft.mode,
    model: draft.mode === "create" ? draft.model : "seedance-2.5",
    endpoint,
    preset: draft.mode === "effect" ? draft.preset : null,
    prompt: draft.prompt.trim(),
    params: JSON.parse(JSON.stringify({ ...draft, batch: 1 })) as NonNullable<Json>,
    reference_paths: draft.refs.map((ref) => ref.src),
    cost_usd: usd !== null && Number.isFinite(usd) && usd >= 0 ? usd : null,
  }))
  const { data: inserted, error } = await supabase.from("studio_generations").insert(rows).select("id")
  if (error) return dbFailure(error, "Não foi possível salvar o pedido.")

  // A linha existe antes do pedido: se a Higgsfield falhar, o erro fica na galeria.
  let queued = 0
  let lastError: string | null = null
  for (const row of inserted) {
    try {
      const requestId = await submitVideo(endpoint, body, row.id)
      await supabase.from("studio_generations").update({ request_id: requestId }).eq("id", row.id)
      queued += 1
    } catch (submitError) {
      lastError = submitError instanceof Error ? submitError.message : "A Higgsfield não respondeu."
      await supabase.from("studio_generations").update({ status: "failed", error: lastError }).eq("id", row.id)
    }
  }
  refreshApp()
  if (queued === 0) return { ok: false, error: lastError ?? "Nenhum vídeo entrou na fila." }
  return { ok: true, data: { queued } }
}

/**
 * Atualiza a galeria: consulta a Higgsfield pelos vídeos na fila e envia
 * para o Drive um pronto por vez (cada envio pode levar um tempo).
 */
export async function refreshStudio(): Promise<ActionResult> {
  await requireUser()
  const supabase = await createClient()
  const { data: open, error } = await supabase
    .from("studio_generations")
    .select("id, request_id")
    .in("status", ["queued", "in_progress"])
    .not("request_id", "is", null)
    .limit(20)
  if (error) return dbFailure(error, "Não foi possível atualizar o Studio.")

  await Promise.all(
    open.map(async (row) => {
      try {
        const status = await videoStatus(row.request_id!)
        await supabase
          .from("studio_generations")
          .update({
            status: status.status,
            output_url: status.url,
            output_expires_at: status.expiresAt,
            error: status.status === "nsfw" ? "A Higgsfield bloqueou o conteúdo." : status.error,
          })
          .eq("id", row.id)
      } catch (statusError) {
        console.error("[studio] status:", statusError instanceof Error ? statusError.message : statusError)
      }
    })
  )

  // Linha sem pedido há mais de 5 min: a função caiu entre salvar e mandar.
  await supabase
    .from("studio_generations")
    .update({ status: "failed", error: "O pedido não chegou à Higgsfield. Gere de novo." })
    .eq("status", "queued")
    .is("request_id", null)
    .lt("created_at", new Date(Date.now() - 5 * 60 * 1000).toISOString())

  if (driveReady()) await uploadOneToDrive(supabase)
  refreshApp()
  return { ok: true, data: null }
}

/** Pega um vídeo pronto que ainda não foi ao Drive (ou cujo envio travou) e envia. */
async function uploadOneToDrive(supabase: SupabaseServerClient) {
  const stuck = new Date(Date.now() - DRIVE_STUCK_MS).toISOString()
  const pending = `drive_status.is.null,and(drive_status.eq.uploading,updated_at.lt.${stuck})`
  const { data: next } = await supabase
    .from("studio_generations")
    .select("id")
    .eq("status", "completed")
    .not("output_url", "is", null)
    .or(pending)
    .order("created_at")
    .limit(1)
    .maybeSingle()
  if (!next) return
  // Marca antes de enviar, com a mesma condição: outra aba que chegue junto não envia de novo.
  const { data: claimed } = await supabase
    .from("studio_generations")
    .update({ drive_status: "uploading" })
    .eq("id", next.id)
    .or(pending)
    .select("id, client_id, mode, model, preset, prompt, output_url, created_at")
  const item = claimed?.[0]
  if (!item?.output_url) return
  try {
    const client = item.client_id
      ? (await supabase.from("clients").select("name").eq("id", item.client_id).maybeSingle()).data?.name ?? null
      : null
    const saved = await saveVideoToDrive({
      url: item.output_url,
      folderName: client ?? "Geral",
      name: driveFileName({ date: todayKey(), client, title: generationTitle(item as StudioGeneration), id: item.id }),
    })
    await supabase.from("studio_generations").update({ drive_status: "done", drive_file_id: saved.id, drive_url: saved.link }).eq("id", item.id)
  } catch (driveError) {
    console.error("[studio] drive:", driveError instanceof Error ? driveError.message : driveError)
    await supabase.from("studio_generations").update({ drive_status: "failed" }).eq("id", item.id)
  }
}

/** Tenta de novo o envio ao Drive (o próximo `refreshStudio` envia). */
export async function retryStudioDrive(id: string): Promise<ActionResult> {
  await requireUser()
  if (!isUuid(id)) return { ok: false, error: "Vídeo inválido." }
  const supabase = await createClient()
  const { error } = await supabase.from("studio_generations").update({ drive_status: null }).eq("id", id).eq("drive_status", "failed")
  if (error) return dbFailure(error, "Não foi possível tentar de novo.")
  refreshApp()
  return { ok: true, data: null }
}

/** Tira o vídeo da galeria (o arquivo no Drive continua lá). */
export async function deleteStudioGeneration(id: string): Promise<ActionResult> {
  await requireUser()
  if (!isUuid(id)) return { ok: false, error: "Vídeo inválido." }
  const supabase = await createClient()
  const { error } = await supabase.from("studio_generations").delete().eq("id", id)
  if (error) return dbFailure(error, "Não foi possível apagar.")
  refreshApp()
  return { ok: true, data: null }
}
