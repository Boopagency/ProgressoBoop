"use client"

import { StudioView } from "@/features/studio/studio-view"
import type { StudioGeneration } from "@/features/studio/logic"

import { VitrineB } from "../admin-b/vitrine-b"

const CLIENTS = [
  { id: "c1", name: "Alfa Café" },
  { id: "c2", name: "Bárbara Vet" },
]

const base = { batch_id: "b1", error: null, output_url: null, output_expires_at: null, cost_usd: 0.38, drive_url: null, drive_status: null, created_at: "2026-12-17T12:00:00Z" } as const

const GENERATIONS: StudioGeneration[] = [
  { ...base, id: "g1", client_id: "c1", mode: "create", model: "seedance-2.5", preset: null, prompt: "@img1 serve um espresso no balcão, luz de manhã, câmera lenta", params: { aspect: "9:16", duration: 8, resolution: "1080p" }, status: "in_progress" },
  { ...base, id: "g2", client_id: "c2", mode: "effect", model: "seedance-2.5", preset: "floating-fall", prompt: "", params: { aspect: "9:16", duration: 5, resolution: "1080p" }, status: "queued" },
  { ...base, id: "g3", client_id: null, mode: "create", model: "kling-3.0", preset: null, prompt: "Drone sobre Curitiba ao pôr do sol", params: { aspect: "16:9", duration: 10 }, status: "failed", error: "A Higgsfield recusou o pedido: prompt muito curto." },
  { ...base, id: "g4", client_id: "c1", mode: "extend", model: "seedance-2.5", preset: null, prompt: "O barista sorri e entrega a xícara", params: { aspect: "9:16", duration: 5, resolution: "720p" }, status: "completed", output_expires_at: "2026-01-01T00:00:00Z", drive_status: "done", drive_url: "https://drive.google.com" },
]

/** O Studio com vídeos de exemplo (sem servidor: as actions ficam esperando). */
export default function VitrineStudioPage() {
  return (
    <VitrineB active="/studio">
      <StudioView generations={GENERATIONS} clients={CLIENTS} ready={{ higgsfield: true, drive: true }} />
    </VitrineB>
  )
}
