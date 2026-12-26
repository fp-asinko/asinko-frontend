import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * The place of a form while it loads (it is deferred, seo.md § Zod): the same height, no jump.
 * `wide`, the onboarding's frame in the account modal (specs/onboarding R3-12): the step's padding,
 * its bar and title, and the dark panel beside it from lg, so the modal keeps its shape when the
 * step arrives. Kept small: this module travels on every page (JS budget, seo.md).
 */
export function FormSkeleton({ fields, wide = false }: { fields: number; wide?: boolean }) {
  const form = (
    <div aria-hidden className="flex flex-col gap-4">
      {wide && (
        <>
          <div className="flex min-h-11 items-center pr-10 md:min-h-10 lg:pr-0">
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
          <Skeleton className="h-8 w-3/5" />
          <Skeleton className="h-10 w-4/5" />
        </>
      )}
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className={cn('h-11 rounded-full', wide ? 'w-28 self-end' : 'w-full')} />
    </div>
  )
  if (!wide) return form
  return (
    <div className="flex lg:h-full">
      <div className="min-w-0 flex-1 lg:px-8 lg:py-7">{form}</div>
      <div aria-hidden className="dark hidden w-85 bg-background lg:block" />
    </div>
  )
}
