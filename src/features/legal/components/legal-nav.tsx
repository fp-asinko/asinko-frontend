import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { LEGAL_SLUGS, legalPath, type LegalSlug } from '../lib/legal-pages'

const PILL =
  'inline-flex min-h-8 tap items-center rounded-full px-3 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

/**
 * The five legal documents as pills (specs/legal-pages-polish LP-05, LP-06), in the footer's order
 * and with its names, in the URL's language. The current one filled; all of them links, so the
 * five are reached the same way with the keyboard.
 */
export function LegalNav({ current }: { current: LegalSlug }) {
  const t = useTranslations('legal')
  const names = useTranslations('siteFooter.links')
  return (
    <nav aria-label={t('documents')}>
      <ul className="flex flex-wrap gap-2">
        {LEGAL_SLUGS.map((slug) => (
          <li key={slug}>
            <Link
              href={legalPath(slug)}
              aria-current={slug === current ? 'page' : undefined}
              className={cn(
                PILL,
                slug === current
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted-hover',
              )}
            >
              {names(slug)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
