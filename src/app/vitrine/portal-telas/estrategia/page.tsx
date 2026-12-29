import type { StrategyStatus } from "@/features/strategy/logic"
import { PortalStrategyView } from "@/features/strategy/portal-strategy-view"
import { addMonthsToKey, todayKey } from "@/lib/dates"

import { vsStrategy } from "../../estrategia/fixtures"
import { VitrineShell } from "../../vitrine-shell"
import { CLIENT } from "../exemplos"

/** A Estratégia do portal de verdade, com dados de exemplo. `?tela=approved` mostra outra situação. */
export default async function VitrinePortalStrategyPage(props: PageProps<"/vitrine/portal-telas/estrategia">) {
  const { tela } = await props.searchParams
  const today = todayKey()
  const strategy = vsStrategy(today, (tela as StrategyStatus | undefined) ?? "awaiting_approval")
  return (
    <VitrineShell area="portal" active="/portal/estrategia">
      <PortalStrategyView
        clientName={CLIENT.name}
        strategy={strategy}
        months={[0, -1, -2].map((n) => ({ month: addMonthsToKey(strategy.month, n), href: "#" }))}
        today={today}
        postHrefs={Object.fromEntries(strategy.posts.map((post) => [post.id, "/vitrine/portal-telas/post"]))}
      />
    </VitrineShell>
  )
}
