import { useTranslations } from 'next-intl'
import type { DimensionComparison } from '../quiz.types'

/**
 * Your dimensions beside the investor's (QZ-11): each with its two ends and both points on one
 * line. The values in words for the screen reader ("You: 70. Warren Buffett: 80."); the points
 * are for the eye.
 */
export function DimensionCompare({
  dimensions,
  investorName,
}: {
  dimensions: readonly DimensionComparison[]
  investorName: string
}) {
  const t = useTranslations('quiz.result')
  return (
    <section aria-labelledby="quiz-dimensions" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="quiz-dimensions" className="type-post-title">
          {t('dimensions')}
        </h2>
        <p aria-hidden className="flex items-center gap-3 type-meta text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" />
            {t('you')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full border-2 border-primary bg-background" />
            {investorName}
          </span>
        </p>
      </div>
      <ul className="flex stagger flex-col gap-4">
        {dimensions.map((each) => (
          <li key={each.slug} className="flex flex-col gap-1.5">
            <p className="type-action">{each.name}</p>
            <p className="sr-only">
              {t('values', { you: each.you, name: investorName, investor: each.investor })}
            </p>
            <div aria-hidden className="relative h-2.5 rounded-full bg-muted">
              <span
                className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background"
                style={{ left: `${clamp(each.investor)}%` }}
              />
              <span
                className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary"
                style={{ left: `${clamp(each.you)}%` }}
              />
            </div>
            <p aria-hidden className="flex justify-between type-meta text-muted-foreground">
              <span>{each.leftLabel}</span>
              <span>{each.rightLabel}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

const clamp = (value: number) => Math.min(100, Math.max(0, value))
