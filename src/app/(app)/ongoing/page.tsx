import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { JourneyView } from "@/features/journey/journey-view"
import { getJourneys } from "@/features/journey/queries"
import { todayKey } from "@/lib/dates"
import { isUuid } from "@/lib/utils"

export const metadata: Metadata = { title: "Ongoing" }

/** `?cliente=<id>`: o mês do cliente; sem cliente, todos os que já postam. */
export default async function OngoingPage(props: PageProps<"/ongoing">) {
  const { cliente } = await props.searchParams
  const state = await getJourneys()
  // Antes da migration, a tela não existe.
  if (!state.available) notFound()
  return <JourneyView stage="ongoing" journeys={state.journeys} clientId={isUuid(cliente) ? cliente : null} today={todayKey()} />
}
