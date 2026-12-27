import { useTranslations } from 'next-intl'
import { quizMinutes } from '@/lib/quiz-length'
import { ASIDE_CARD } from './pills'

/**
 * "How to answer", under the panel in the right column on the questions (QZ-23, Juan 2026-12-27):
 * what helps while answering, which the panel does not say. Only text: the server draws it.
 */
export function QuizTipsCard({ total }: { total: number }) {
  const t = useTranslations('quiz.column.tips')
  const items = [t('honest'), t('instinct', { minutes: quizMinutes(total) }), t('saved')]
  return (
    <section aria-label={t('label')} className={ASIDE_CARD}>
      <h2 className="type-section text-muted-foreground">{t('label')}</h2>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 type-small text-muted-foreground">
            <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-faint" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  )
}
