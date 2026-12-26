import { useTranslations } from 'next-intl'
import type { QuizPreview } from '../quiz.types'
import { InvestorPortrait } from './investor-portrait'

/**
 * The preview from the 5th answer (QZ-09, Q8): the simulation's dark card, with how alike and the
 * photo as blurred as the backend sends it, or the "?". Never the name. The number pops as it
 * changes.
 */
export function QuizPreviewCard({ preview }: { preview: QuizPreview }) {
  const t = useTranslations('quiz.preview')
  return (
    <aside className="flex items-center gap-3.5 rounded-xl bg-foreground p-4 text-background motion-safe:animate-pop-in">
      <InvestorPortrait photoUrl={preview.photoUrl} size={56} />
      <div className="flex flex-col gap-0.5">
        <p className="type-action">
          <span key={preview.pct} className="inline-block motion-safe:animate-count-up">
            {t('title', { pct: preview.pct })}
          </span>
        </p>
        <p className="type-meta opacity-80">{t('more')}</p>
      </div>
    </aside>
  )
}
