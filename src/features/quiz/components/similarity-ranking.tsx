import { useFormatter, useTranslations } from 'next-intl'
import { useId } from 'react'
import { cn } from '@/lib/utils'
import type { QuizRanked } from '../quiz.types'
import { ASIDE_CARD } from './pills'

// Where it is drawn: in the result, under lg; in the right column from lg (QZ-11, Juan 2026-12-27).
const VARIANTS = {
  page: { section: 'flex flex-col gap-3', title: 'type-post-title', row: 'px-3.5 py-2.5 type-ui' },
  aside: {
    section: cn(ASIDE_CARD, 'm-3.5'),
    title: 'type-section text-muted-foreground',
    row: 'px-3 py-2 type-small',
  },
} as const

/** "Your ranking of look-alikes" (QZ-11): the 5 closest, the first is the result. */
export function SimilarityRanking({
  ranking,
  variant = 'page',
}: {
  ranking: readonly QuizRanked[]
  variant?: keyof typeof VARIANTS
}) {
  const t = useTranslations('quiz.result')
  const format = useFormatter()
  const id = useId()
  const styles = VARIANTS[variant]
  return (
    <section aria-labelledby={id} className={styles.section}>
      <h2 id={id} className={styles.title}>
        {t('ranking')}
      </h2>
      <ol className="flex stagger flex-col gap-2">
        {ranking.map((each, index) => (
          <li
            key={each.slug}
            className={cn('flex items-center gap-3 rounded-lg bg-surface', styles.row)}
          >
            <span aria-hidden className="w-4 text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <span className={cn('min-w-0 flex-1 truncate', index === 0 && 'font-semibold')}>
              {each.name}
            </span>
            {variant === 'aside' ? (
              // The column is narrow: only the percent, the whole phrase for the screen reader.
              <>
                <span aria-hidden className="font-semibold tabular-nums">
                  {format.number(each.pct / 100, { style: 'percent' })}
                </span>
                <span className="sr-only">
                  {t('match', { pct: format.number(each.pct / 100, { style: 'percent' }) })}
                </span>
              </>
            ) : (
              <span className="tabular-nums">
                {t('match', { pct: format.number(each.pct / 100, { style: 'percent' }) })}
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
