import { useFormatter, useTranslations } from 'next-intl'
import type { QuizPreview } from '../quiz.types'
import { InvestorPortrait } from './investor-portrait'

/**
 * The preview from the 5th answer (QZ-09, Q8): the simulation's dark card, with how alike and the
 * photo as blurred as the backend sends it, or the "?". Never the name. The number pops as it
 * changes, and the screen reader hears it: the focus is on the next question by then.
 */
export function QuizPreviewCard({ preview }: { preview: QuizPreview }) {
  const t = useTranslations('quiz.preview')
  const format = useFormatter()
  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-foreground px-4 py-3.5 text-background motion-safe:animate-pop-in">
      <InvestorPortrait photoUrl={preview.photoUrl} size={56} />
      <div className="flex flex-col gap-0.5">
        <p aria-live="polite" className="type-post-title">
          <span key={preview.pct} className="inline-block motion-safe:animate-count-up">
            {t('title', { pct: format.number(preview.pct / 100, { style: 'percent' }) })}
          </span>
        </p>
        <p className="type-meta opacity-80">{t('more')}</p>
      </div>
    </div>
  )
}
