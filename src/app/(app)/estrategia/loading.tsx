import { PageSkeleton } from "@/components/layout/page-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

/** Estratégia carregando: a situação e o quadro. */
export default function Loading() {
  return (
    <PageSkeleton toolbar>
      <Skeleton className="h-16 w-full rounded-2xl" />
      <Skeleton className="h-[540px] w-full rounded-[1.75rem]" />
    </PageSkeleton>
  )
}
