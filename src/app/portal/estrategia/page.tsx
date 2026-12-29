import type { Metadata } from "next"

import { portalHref } from "@/features/portal/links"
import { pickPortalClient, requirePortalUser } from "@/features/portal/session"
import { pickStrategy } from "@/features/strategy/logic"
import { PortalStrategyView } from "@/features/strategy/portal-strategy-view"
import { getPortalStrategies } from "@/features/strategy/queries"
import { todayKey } from "@/lib/dates"

export const metadata: Metadata = { title: "Estratégia" }

/** A estratégia do mês (`?mes=aaaa-mm`) e as anteriores. */
export default async function PortalStrategyPage(props: PageProps<"/portal/estrategia">) {
  const [user, searchParams] = await Promise.all([requirePortalUser(), props.searchParams])
  const client = pickPortalClient(user, searchParams.cliente)
  const today = todayKey()
  const strategies = await getPortalStrategies(client.id)
  const strategy = pickStrategy(strategies, searchParams.mes, today)
  const href = (path: string, extra = "") => portalHref(path, client, user.clients, extra)

  return (
    <PortalStrategyView
      clientName={client.name}
      strategy={strategy}
      months={strategies.map(({ month }) => ({ month, href: href("/portal/estrategia", `mes=${month.slice(0, 7)}`) }))}
      today={today}
      postHrefs={Object.fromEntries((strategy?.posts ?? []).filter((post) => post.visible).map((post) => [post.id, href(`/portal/posts/${post.id}`)]))}
    />
  )
}
