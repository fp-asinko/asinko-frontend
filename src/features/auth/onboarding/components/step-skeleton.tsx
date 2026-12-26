import { Skeleton } from '@/components/ui/skeleton'
import type { OnboardingStep } from '../onboarding.types'
import { SCROLL } from './pills'

/**
 * While a step of the onboarding in the modal loads (specs/onboarding R2-3, R3-12): the step's own
 * shape, so nothing moves when it arrives. The questions as two blocks of two-column pills; groups
 * and people as rows; and the button's place at the bottom, where it stays.
 */
export function StepSkeleton({ step }: { step: OnboardingStep }) {
  const rows = step !== 'questions'
  return (
    <div aria-hidden className="flex flex-col gap-4.5 lg:min-h-0 lg:flex-1">
      <div className={`${SCROLL} ${rows ? 'gap-1' : 'gap-4.5'}`}>
        {rows
          ? Array.from({ length: 4 }, (_, row) => (
              <div key={row} className="-mx-2 flex items-center gap-3 p-2">
                <Skeleton
                  className={step === 'people' ? 'size-10 rounded-full' : 'size-9 rounded-lg'}
                />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
            ))
          : Array.from({ length: 2 }, (_, block) => (
              <div key={block} className="flex flex-col gap-2">
                {/* The question's line: 15px at 1.55. */}
                <div className="flex h-5.75 items-center">
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Skeleton className="h-10 rounded-full" />
                  <Skeleton className="h-10 rounded-full" />
                  <Skeleton className="h-10 rounded-full" />
                </div>
              </div>
            ))}
      </div>
      {/* Below the questions' button, the room of its empty hint (gap-2). */}
      <div className={`mt-auto flex justify-end ${rows ? '' : 'pb-2'}`}>
        <Skeleton className="h-11 w-28 rounded-full md:h-10" />
      </div>
    </div>
  )
}
