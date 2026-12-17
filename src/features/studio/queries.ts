import "server-only"

import { requireUser } from "@/features/auth/session"
import { isMissingRelation } from "@/features/client-files/queries"
import { driveReady } from "@/features/studio/drive"
import { higgsfieldReady } from "@/features/studio/higgsfield"
import type { StudioGeneration } from "@/features/studio/logic"
import { loadError } from "@/lib/supabase/errors"
import { createClient } from "@/lib/supabase/server"

export const GENERATION_COLUMNS =
  "id, client_id, batch_id, mode, model, preset, prompt, params, status, error, output_url, output_expires_at, cost_usd, drive_status, drive_url, created_at"

/** `available: false` antes da migration (a tela não existe). */
export type StudioState =
  | { available: false }
  | {
      available: true
      generations: StudioGeneration[]
      clients: { id: string; name: string }[]
      ready: { higgsfield: boolean; drive: boolean }
    }

/** Os últimos vídeos da galeria e os clientes ativos (para a pasta no Drive). */
export async function getStudio(): Promise<StudioState> {
  await requireUser()
  const supabase = await createClient()
  const [generations, clients] = await Promise.all([
    supabase.from("studio_generations").select(GENERATION_COLUMNS).order("created_at", { ascending: false }).limit(60),
    supabase.from("clients").select("id, name").eq("active", true).order("name"),
  ])
  if (generations.error) {
    if (isMissingRelation(generations.error)) return { available: false }
    throw loadError(generations.error, "o Studio")
  }
  if (clients.error) throw loadError(clients.error, "os clientes")
  return {
    available: true,
    generations: generations.data as StudioGeneration[],
    clients: clients.data,
    ready: { higgsfield: higgsfieldReady(), drive: driveReady() },
  }
}
