import { cn } from '@/lib/utils'
import type { QuizSection } from '../quiz.types'

/**
 * The bar split in the quiz's sections (QZ-05, the simulation): one segment per run of a
 * dimension, filled with how many of it are answered, its name under it and the current one in
 * black. On a phone the names do not fit: only the current one, under the bar. For the screen
 * reader it is one progress bar, "Question N of M".
 */
export function QuizSections({
  sections,
  label,
  valueText,
  current,
  total,
}: {
  sections: readonly QuizSection[]
  label: string
  valueText: string
  current: number
  total: number
}) {
  const now = sections.find((each) => each.current)
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={valueText}
        className="grid gap-1.5"
        // As many columns as sections: they come from the backend.
        style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}
      >
        {sections.map((section, at) => (
          <div key={`${section.slug}-${at}`} className="flex min-w-0 flex-col gap-1.5">
            <div className="h-1 overflow-hidden rounded-full bg-border">
              <div
                // Grows from empty on arrival, as the onboarding's bar; then follows each answer.
                className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-safe:animate-progress-grow"
                style={{ transform: `scaleX(${section.answered / section.size})` }}
              />
            </div>
            <span
              aria-hidden
              className={cn(
                'hidden truncate type-caption font-semibold sm:block',
                section.current ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {section.name}
            </span>
          </div>
        ))}
      </div>
      {now && (
        <span aria-hidden className="type-caption font-semibold sm:hidden">
          {now.name}
        </span>
      )}
    </div>
  )
}
