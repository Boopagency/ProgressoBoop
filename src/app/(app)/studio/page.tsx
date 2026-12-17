import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getStudio } from "@/features/studio/queries"
import { StudioView } from "@/features/studio/studio-view"

export const metadata: Metadata = { title: "Studio" }

/** As actions do Studio esperam a Higgsfield e o envio ao Drive (o vídeo passa pelo servidor). */
export const maxDuration = 300

export default async function StudioPage() {
  const state = await getStudio()
  // Antes da migration, a tela não existe.
  if (!state.available) notFound()
  return <StudioView generations={state.generations} clients={state.clients} ready={state.ready} />
}
