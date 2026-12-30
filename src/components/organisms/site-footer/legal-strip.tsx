import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { LEGAL_LINKS } from './legal-links'

/**
 * The end of every page (specs/launch-0104 LA-10, LA-15, design.md § 1.8): "Not financial advice"
 * and the five legal pages, in the HTML from the server, so search engines see them on the Home
 * without a session at any size. Until the pages are published (LA-13), only the phrase: never a
 * link to a 404.
 */
export function LegalStrip({ published }: { published: boolean }) {
  const t = useTranslations('siteFooter')
  return (
    <footer className="flex flex-col gap-1.5 border-t border-border pt-4 type-meta text-muted-foreground">
      <p>{t('disclaimer')}</p>
      {published && (
        <nav aria-label={t('legalLabel')}>
          <ul className="flex flex-wrap gap-x-3 gap-y-1">
            {LEGAL_LINKS.map((slug) => (
              <li key={slug}>
                <Link
                  href={`/${slug}`}
                  className="underline-offset-2 hover:text-foreground hover:underline"
                >
                  {t(`links.${slug}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </footer>
  )
}
