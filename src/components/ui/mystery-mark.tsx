import { cn } from '@/lib/utils'

// Brand atom (design-system.md § Atomic Design): the great investor you may be, a black serif "?"
// on the sepia of the hint (specs/onboarding R3-12; Juan, 2026-12-26: black, not the simulation's
// white). Drawn, never a face nor a name (R3-Q2). Shared by the onboarding and the investor quiz
// (specs/investor-quiz D-02). Size it with size-* and text-*.
export const MYSTERY_MARK =
  'flex shrink-0 items-center justify-center rounded-full border border-hint-dark bg-radial-[at_35%_30%] from-hint-light via-hint-mid via-60% to-hint-dark font-serif font-bold text-hint-ink italic'

/** The mark, decorative: whoever uses it says what it stands for in words. */
export function MysteryMark({ className }: { className?: string }) {
  return (
    <span aria-hidden data-slot="mystery-mark" className={cn(MYSTERY_MARK, className)}>
      ?
    </span>
  )
}
