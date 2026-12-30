import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

/**
 * Under each thesis, and on an asset's page (specs/launch-0104 LA-16, Q6): a thesis is its author's
 * opinion, not financial advice. In English in every language until there is an approved
 * translation (LA-18).
 */
export function ThesisDisclaimer({
  scope = 'thesis',
  className,
}: {
  /** One thesis, by its author; or the asset's page, with all of them. */
  scope?: 'thesis' | 'asset'
  className?: string
}) {
  const t = useTranslations('thesisTicket.disclaimer')
  // Read with an English voice where the page is not (WCAG 3.1.2), until it is translated.
  const lang = useLocale() === 'en' ? undefined : 'en'
  return (
    <p lang={lang} className={cn('type-meta text-muted-foreground', className)}>
      {t(scope)}
    </p>
  )
}
