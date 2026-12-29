import { PageSkeleton } from "@/components/layout/page-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

/** Onboarding e Ongoing carregando: uma linha por cliente. */
export default function Loading() {
  return (
    <PageSkeleton toolbar>
      <div className="space-y-3">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-[84px] rounded-2xl" />
        ))}
      </div>
    </PageSkeleton>
  )
}
