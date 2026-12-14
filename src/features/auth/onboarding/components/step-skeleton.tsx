import { Skeleton } from '@/components/ui/skeleton'

/**
 * While a step of the onboarding in the modal loads (specs/onboarding R2-3): about the height of
 * its list, so the modal does not jump.
 */
export function StepSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      {Array.from({ length: 4 }, (_, row) => (
        <div key={row} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-md" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
