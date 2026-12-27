import { useTranslations } from 'next-intl'
import { MysteryMark } from '@/components/ui/mystery-mark'
import { ASIDE_CARD } from './pills'

/**
 * "Which one are you?" in the right column of the cover (QZ-22): a sepia "?" per investor of the
 * content, never a name. The count is the backend's.
 */
export function QuizInvestorsCard({ count }: { count: number }) {
  const t = useTranslations('quiz.column.investors')
  return (
    <section aria-label={t('title')} className={ASIDE_CARD}>
      <h2 className="type-action">{t('title')}</h2>
      <div className="flex emblem-stagger -space-x-1.5">
        {Array.from({ length: count }, (_, i) => (
          <MysteryMark key={i} className="size-7 text-xs ring-2 ring-background" />
        ))}
      </div>
      <p className="type-meta text-muted-foreground">{t('body', { count })}</p>
    </section>
  )
}
