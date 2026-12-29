"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

import { ClientView } from "@/features/clients/client-view"
import { DEFAULT_SETTINGS } from "@/features/finance/management"
import { JourneyBar } from "@/features/journey/journey-bar"
import { todayKey } from "@/lib/dates"

import { VB_CLIENTS, vbEvents, vbPosts, vbReviews } from "../../admin-b/fixtures"
import { VitrineB } from "../../admin-b/vitrine-b"
import { VJ_PICK, vjJourneys } from "../fixtures"

/**
 * A ficha do cliente com o resumo do onboarding ou do ongoing. `?cliente=` escolhe: aurora
 * (padrão: onboarding social + tráfego na entrada), vela, norte, lume ou
 * mare (ainda não começou).
 */
export default function VitrineJourneyClientPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  )
}

function Page() {
  const params = useSearchParams()
  const today = todayKey()
  const client = VB_CLIENTS[VJ_PICK[params.get("cliente") ?? "aurora"] ?? 0]!
  const journeys = vjJourneys(today).filter((journey) => journey.client_id === client.id)
  return (
    <VitrineB active="/clientes">
      <ClientView
        client={client}
        reviews={vbReviews(today)}
        period={`${today.slice(0, 7)}-01`}
        events={vbEvents(today)}
        records={[]}
        docs={[]}
        templateDocs={[]}
        communications={[]}
        decisions={[]}
        finance={{ entries: [], recurrences: [], settings: DEFAULT_SETTINGS, closings: [] }}
        paymentReminders={true}
        deals={[]}
        posts={vbPosts(today).filter((post) => post.client_id === client.id)}
        ideas={[]}
        members={[]}
        files={[]}
        instagramCard={null}
        journeyBar={<JourneyBar clientId={client.id} journeys={journeys} today={today} />}
      />
    </VitrineB>
  )
}
