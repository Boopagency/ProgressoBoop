"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

import type { StrategyStatus } from "@/features/strategy/logic"
import { StrategyView } from "@/features/strategy/strategy-view"
import { todayKey } from "@/lib/dates"

import { VitrineB } from "../admin-b/vitrine-b"
import { AURORA, vsStrategy, vsUnlinked } from "./fixtures"

/** A tela Estratégia. `?tela=geral`, `?tela=vazia` ou a situação (`?tela=approved`); sem nada, o rascunho. */
export default function VitrineStrategyPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  )
}

function Page() {
  const screen = useSearchParams().get("tela") ?? "draft"
  const today = todayKey()
  const strategy = screen === "vazia" ? null : vsStrategy(today, screen as StrategyStatus)
  return (
    <VitrineB active="/estrategia">
      <StrategyView
        month={`${today.slice(0, 7)}-01`}
        today={today}
        clientId={screen === "geral" ? null : AURORA}
        summaries={[
          { client_id: AURORA, status: "awaiting_approval", posts: 6, emptyStages: 0 },
          { client_id: AURORA.replace(/1$/, "2"), status: "draft", posts: 1, emptyStages: 2 },
          { client_id: AURORA.replace(/1$/, "3"), status: "approved", posts: 8, emptyStages: 0 },
        ]}
        detail={screen === "geral" ? null : { strategy, unlinked: vsUnlinked(today) }}
      />
    </VitrineB>
  )
}
