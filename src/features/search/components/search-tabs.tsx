import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import { SEARCH_TABS, searchPath, type SearchTab } from '../lib/search-path'

/**
 * The results' tabs (specs/search SR-17): links, not Base UI tabs. Each one is its own URL, drawn on
 * the server, shared and back with "Back". On a phone the row scrolls sideways, as Reddit's.
 */
export function SearchTabs({
  locale,
  q,
  active,
}: {
  locale: Locale
  q: string
  /** null: All. */
  active: SearchTab | null
}) {
  const t = useTranslations('search.tabs')
  const tabs: Array<SearchTab | null> = [null, ...SEARCH_TABS]

  return (
    <nav
      aria-label={t('label')}
      className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4 md:-mx-3 md:px-3"
    >
      <ul className="flex w-max gap-2 py-1">
        {tabs.map((tab) => {
          const current = tab === active
          return (
            <li key={tab ?? 'all'}>
              <Link
                href={searchPath(locale, { q, type: tab })}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 tap items-center rounded-full px-4 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  current
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground hover:bg-muted-hover',
                )}
              >
                {t(tab ?? 'all')}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
