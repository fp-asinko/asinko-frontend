import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import type { QuizSection } from '../quiz.types'
import { ASIDE_CARD } from './pills'

/**
 * How far each section went, under the panel in the right column (QZ-23, Juan 2026-12-27): with 50
 * questions, a single "N of 50" feels long, and these are the dimensions the cover promised. The
 * current one in black, a finished one with its ✓. Says nothing of the result.
 */
export function QuizSectionsCard({ sections }: { sections: readonly QuizSection[] }) {
  const t = useTranslations('quiz.aside.sections')
  if (sections.length === 0) return null
  return (
    <section aria-label={t('label')} className={ASIDE_CARD}>
      <h2 className="type-section text-muted-foreground">{t('label')}</h2>
      <ol className="flex flex-col gap-3">
        {sections.map((section, at) => {
          const done = section.answered >= section.size
          return (
            <li
              key={`${section.slug}-${at}`}
              aria-current={section.current ? 'step' : undefined}
              className="flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2 type-small">
                <span
                  className={cn(
                    'truncate',
                    section.current ? 'font-semibold text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {section.name}
                </span>
                {done ? (
                  <>
                    <Check
                      aria-hidden
                      className="size-4 shrink-0 text-foreground motion-safe:animate-check-in"
                    />
                    <span className="sr-only">
                      {t('count', { answered: section.answered, size: section.size })}
                    </span>
                  </>
                ) : (
                  <span className="shrink-0 type-meta text-muted-foreground tabular-nums">
                    {t('count', { answered: section.answered, size: section.size })}
                  </span>
                )}
              </div>
              <div aria-hidden className="h-1 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-safe:animate-progress-grow"
                  style={{ transform: `scaleX(${section.answered / section.size})` }}
                />
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
