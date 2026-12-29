import { Skeleton } from "@/components/ui/skeleton"
import { PortalPageSkeleton } from "@/features/portal/portal-skeleton"

/** Estratégia do portal carregando: a situação e o quadro. */
export default function Loading() {
  return (
    <PortalPageSkeleton>
      <Skeleton className="h-16 w-full rounded-[1.75rem]" />
      <Skeleton className="h-[540px] w-full rounded-[1.75rem]" />
    </PortalPageSkeleton>
  )
}
