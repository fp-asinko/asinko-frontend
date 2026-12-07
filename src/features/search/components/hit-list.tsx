import { JoinButton } from '@/components/organisms/join'
import { Link } from '@/i18n/navigation'
import { joinCommunity } from '@/lib/communities/join-community.action'
import type { Hit } from '../search.types'
import { HitRow, hitHandle } from './hit-rows'

/**
 * The results' rows (specs/search SR-18), as list items: each one a link to its page, bigger than
 * the panel's. A group the viewer is known not to belong to gets "Join" right there (P-060); a
 * guest's opens the account modal, as everywhere.
 */
export function HitItems({ hits, signedIn }: { hits: Hit[]; signedIn: boolean }) {
  return hits.map((hit) => {
    const joinable =
      hit.kind === 'group' &&
      hit.viewerMembership !== undefined &&
      (!signedIn || hit.viewerMembership === null)
    return (
      <li key={`${hit.kind}:${hitHandle(hit)}`} className="flex items-center gap-2 px-4 md:px-3">
        <Link
          href={hit.href}
          // Flush with the heading, its hover a little wider (the page's line, PO 2026-12-07).
          className="-mx-2 flex min-h-14 min-w-0 flex-1 items-center rounded-lg px-2 py-2 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HitRow hit={hit} size="lg" />
        </Link>
        {joinable && (
          <JoinButton
            slug={hit.slug}
            handle={hitHandle(hit)}
            action={joinCommunity}
            variant="compact"
          />
        )}
      </li>
    )
  })
}
