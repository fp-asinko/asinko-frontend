import { Link } from '@/i18n/navigation'
import type { Hit } from '../search.types'
import { GroupResult } from './group-result'
import { HitRow, hitHandle } from './hit-rows'

/**
 * The results' rows (specs/search SR-18), as list items: each one a link to its page, bigger than
 * the panel's. A group is drawn as Reddit's communities, with its description (specs/search-groups):
 * whole in the Groups tab, cut in All (`groupVariant`).
 */
export function HitItems({
  hits,
  signedIn,
  groupVariant = 'full',
}: {
  hits: Hit[]
  signedIn: boolean
  groupVariant?: 'full' | 'compact'
}) {
  return hits.map((hit) =>
    hit.kind === 'group' ? (
      <GroupResult
        key={`group:${hit.slug}`}
        hit={hit}
        signedIn={signedIn}
        variant={groupVariant}
        // A margin, not a padding: the line between rows is as wide as the text, as Reddit's.
        className="mx-4 md:mx-3"
      />
    ) : (
      <li key={`${hit.kind}:${hitHandle(hit)}`} className="flex items-center gap-2 px-4 md:px-3">
        <Link
          href={hit.href}
          // Flush with the heading, its hover a little wider (the page's line, PO 2026-12-07).
          className="-mx-2 flex min-h-14 min-w-0 flex-1 items-center rounded-lg px-2 py-2 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HitRow hit={hit} size="lg" />
        </Link>
      </li>
    ),
  )
}
