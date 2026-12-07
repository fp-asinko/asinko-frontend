import { getTranslations } from 'next-intl/server'
import { JoinButton } from '@/components/organisms/join'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { joinCommunity } from '@/lib/communities/join-community.action'
import { getViewer } from '@/lib/session'
import { searchAside } from '../lib/search-api'
import { searchPath } from '../lib/search-path'
import type { Hit } from '../search.types'
import { HitRow, hitHandle } from './hit-rows'

/**
 * The results' right column (PO 2026-12-07, as Reddit's): the groups and the people that match,
 * five of each, with "Join" and "See more". From lg only, as every right column; below it they are
 * in All. Nothing without a text, nor on an asset's results. A kind with no match says so, and a
 * failure too: the column is never left empty (PO, 2026-12-07).
 */
export async function SearchAside({ locale, q }: { locale: Locale; q: string }) {
  if (!q) return null
  const t = await getTranslations('search')
  const result = await searchAside(q)
  if (!result.ok) {
    return (
      <div className="m-3.5 rounded-lg border bg-surface px-4 py-3.5 type-small text-muted-foreground">
        {t('page.failed')}
      </div>
    )
  }
  const { groups, users } = result.data
  const signedIn = (await getViewer()) !== null

  const card = (tab: 'groups' | 'users', hits: Hit[]) => (
    <section className="flex flex-col gap-1">
      <h2 className="type-section text-muted-foreground">{t(`sections.${tab}`)}</h2>
      {!hits.length && (
        <p className="py-2 type-small wrap-anywhere text-muted-foreground">
          {t(`page.none.${tab}`, { q })}
        </p>
      )}
      {hits.length > 0 && (
        <ul className="flex flex-col">
          {hits.map((hit) => (
            <li key={hitHandle(hit)} className="flex items-center gap-2">
              <Link
                href={hit.href}
                className="-mx-1.5 flex min-h-12 min-w-0 flex-1 items-center rounded-lg px-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <HitRow hit={hit} />
              </Link>
              {hit.kind === 'group' &&
                hit.viewerMembership !== undefined &&
                (!signedIn || hit.viewerMembership === null) && (
                  <JoinButton
                    slug={hit.slug}
                    handle={hitHandle(hit)}
                    action={joinCommunity}
                    variant="compact"
                  />
                )}
            </li>
          ))}
        </ul>
      )}
      {hits.length > 0 && (
        <Link
          href={searchPath(locale, { q, type: tab })}
          className="self-start rounded-full py-1 type-action text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t(`aside.${tab}`)}
        </Link>
      )}
    </section>
  )

  return (
    <div className="m-3.5 flex flex-col gap-4 rounded-lg border bg-surface px-4 py-3.5">
      {card('groups', groups)}
      <hr className="border-border" />
      {card('users', users)}
    </div>
  )
}
