"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

import { JourneyView } from "@/features/journey/journey-view"
import { todayKey } from "@/lib/dates"

import { VB_CLIENTS } from "../admin-b/fixtures"
import { VitrineB } from "../admin-b/vitrine-b"
import { VJ_PICK, vjJourneys } from "./fixtures"

/** As telas Onboarding e Ongoing (`?tela=ongoing`) com clientes de exemplo; `?cliente=aurora` (norte, vela, lume, mare) abre um. */
export default function VitrineJourneyPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  )
}

function Page() {
  const params = useSearchParams()
  const today = todayKey()
  const stage = params.get("tela") === "ongoing" ? "ongoing" : "onboarding"
  const pick = VJ_PICK[params.get("cliente") ?? ""]
  return (
    <VitrineB active={`/${stage}`}>
      <JourneyView stage={stage} journeys={vjJourneys(today)} clientId={pick === undefined ? null : VB_CLIENTS[pick]!.id} today={today} />
    </VitrineB>
  )
}
