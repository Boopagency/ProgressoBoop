import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { parseMonth } from "@/features/strategy/logic"
import { getClientStrategy, getMonthStrategies } from "@/features/strategy/queries"
import { StrategyView } from "@/features/strategy/strategy-view"
import { todayKey } from "@/lib/dates"
import { isUuid } from "@/lib/utils"

export const metadata: Metadata = { title: "Estratégia" }

/** `?cliente=<id>&mes=aaaa-mm`: o canvas do cliente; sem cliente, todos no mês. */
export default async function StrategyPage(props: PageProps<"/estrategia">) {
  const { cliente, mes } = await props.searchParams
  const today = todayKey()
  const month = parseMonth(mes, today)
  const clientId = isUuid(cliente) ? cliente : null
  const [summaries, detail] = await Promise.all([
    clientId ? [] : getMonthStrategies(month),
    clientId ? getClientStrategy(clientId, month) : null,
  ])
  // Antes da migration, a tela ainda não existe.
  if (!summaries || (clientId && !detail)) notFound()
  return <StrategyView month={month} today={today} clientId={clientId} summaries={summaries} detail={detail} />
}
