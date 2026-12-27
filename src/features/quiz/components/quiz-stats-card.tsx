import { useFormatter, useTranslations } from 'next-intl'
import type { QuizStats } from '../quiz.types'
import { ASIDE_CARD } from './pills'

/**
 * How many finished the quiz and the investors that come out most, in the right column of the
 * cover (QZ-22, P-075). Each share with a bar; the number is in the text too. The thousands always
 * grouped: `es` leaves 1240 alone.
 */
export function QuizStatsCard({ completed, top }: QuizStats) {
  const t = useTranslations('quiz.column.stats')
  const format = useFormatter()
  return (
    <section aria-label={t('label')} className={ASIDE_CARD}>
      <p>
        <span className="type-post-title">
          {format.number(completed, { useGrouping: 'always' })}
        </span>{' '}
        <span className="type-meta text-muted-foreground">
          {t('completed', { count: completed })}
        </span>
      </p>
      {top.length > 0 && (
        <ul aria-label={t('top')} className="flex flex-col gap-2">
          {top.map((each) => (
            <li key={each.name} className="flex flex-col gap-1">
              <span className="flex justify-between gap-2 type-meta">
                <span className="truncate">{each.name}</span>
                <span className="text-muted-foreground">
                  {format.number(each.pct / 100, { style: 'percent' })}
                </span>
              </span>
              <span aria-hidden className="h-1 rounded-full bg-muted">
                <span
                  className="block h-full origin-left rounded-full bg-primary motion-safe:animate-bar-grow"
                  style={{ width: `${Math.min(100, Math.max(0, each.pct))}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
