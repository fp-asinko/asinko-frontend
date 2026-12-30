import { useNow, useTranslations } from 'next-intl'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { Link } from '@/i18n/navigation'
import { APP_VERSION } from '@/lib/app-version'
import { cn } from '@/lib/utils'
import { LEGAL_LINKS } from './legal-links'

/** Small gray text, 24px tall: a list to tap, not words in a sentence (WCAG 2.5.8). */
const LINK =
  'inline-flex min-h-6 tap items-center type-meta text-muted-foreground underline-offset-2 hover:text-foreground'

/**
 * The right column's footer (specs/sidebar-resources RS-13, RS-14), as Reddit's: a line, the legal
 * links one after another in wrapping rows, then the copyright and the version running. A legal
 * page links once published (specs/launch-0104 LA-12); until then, and Accessibility always, it is
 * a "Coming soon" control (H-26), opening upwards at the end of the column. Not a <nav>: the legal
 * strip under the page is already the region with that name.
 */
export function SiteFooter({
  published = false,
  className,
}: {
  /** The legal pages are published: links to them, otherwise "Coming soon" (LA-12, LA-13). */
  published?: boolean
  className?: string
}) {
  const t = useTranslations('siteFooter')
  const year = useNow().getUTCFullYear()

  // Not dimmed as other "Coming soon" controls: the same gray as the copyright, as Reddit's and
  // as Resources' rows (Juan, 2026-12-28).
  const soon = (key: 'accessibility' | (typeof LEGAL_LINKS)[number]) => (
    <li key={key}>
      <ComingSoon label={t(`links.${key}`)} placement="above" className={cn(LINK, 'opacity-100')}>
        {t(`links.${key}`)}
      </ComingSoon>
    </li>
  )

  return (
    <footer className={cn('border-t px-3.5 py-3', className)}>
      <ul className="flex flex-wrap gap-x-3">
        {LEGAL_LINKS.map((key) =>
          published ? (
            <li key={key}>
              <Link href={`/${key}`} className={cn(LINK, 'hover:underline')}>
                {t(`links.${key}`)}
              </Link>
            </li>
          ) : (
            soon(key)
          ),
        )}
        {soon('accessibility')}
      </ul>
      {/* The copyright and, on the same line, which version is running (PO, 2026-10-21; Juan,
          2026-12-30: less room). */}
      <p className="mt-1.5 type-meta text-muted-foreground">
        {t('copyright', { year })}{' '}
        {/* The dot goes with the version: if the line is short, both wrap together. */}
        <span className="whitespace-nowrap tabular-nums">
          · {t('version', { version: APP_VERSION })}
        </span>
      </p>
    </footer>
  )
}
