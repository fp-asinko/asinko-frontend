import { useFormatter, useTranslations } from 'next-intl'
import type { QuizRanked } from '../quiz.types'

/** "Your ranking of look-alikes" (QZ-11): the 5 closest, the first is the result. */
export function SimilarityRanking({ ranking }: { ranking: readonly QuizRanked[] }) {
  const t = useTranslations('quiz.result')
  const format = useFormatter()
  return (
    <section aria-labelledby="quiz-ranking" className="flex flex-col gap-3">
      <h2 id="quiz-ranking" className="type-post-title">
        {t('ranking')}
      </h2>
      <ol className="flex stagger flex-col gap-2">
        {ranking.map((each, index) => (
          <li
            key={each.slug}
            className="flex items-center gap-3 rounded-lg bg-surface px-3.5 py-2.5 type-ui"
          >
            <span aria-hidden className="w-4 text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <span className={index === 0 ? 'flex-1 font-semibold' : 'flex-1'}>{each.name}</span>
            <span className="tabular-nums">
              {t('match', { pct: format.number(each.pct / 100, { style: 'percent' }) })}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
