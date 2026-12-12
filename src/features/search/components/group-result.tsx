import { useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { JoinButton } from '@/components/organisms/join'
import { Link } from '@/i18n/navigation'
import { joinCommunity } from '@/lib/communities/join-community.action'
import { cn } from '@/lib/utils'
import type { GroupHit } from '../search.types'

/**
 * A group in the results, as Reddit's communities (specs/search-groups R-01 to R-05): avatar,
 * `#slug`, its description and its members, with "Join" apart from the link (two keyboard stops,
 * R-09). `full` is the Groups tab's, with the whole description; `compact`, the right column's and
 * All's, cut to two lines. The description is plain text: no Markdown, no links (R-05). `onSurface`
 * is for a row on a gray card (the right column): its hover is the pill gray, not the surface.
 */
export function GroupResult({
  hit,
  signedIn,
  variant,
  onSurface = false,
  className,
}: {
  hit: GroupHit
  signedIn: boolean
  variant: 'full' | 'compact'
  onSurface?: boolean
  className?: string
}) {
  const t = useTranslations('search')
  const full = variant === 'full'
  const handle = `#${hit.slug}`
  // Only a known non-member gets "Join"; a guest's opens the account modal (P-060, SR-18).
  const joinable =
    hit.viewerMembership !== undefined && (!signedIn || hit.viewerMembership === null)
  const meta = [t('members', { count: hit.memberCount })]
  if (hit.name.toLowerCase() !== hit.slug.toLowerCase()) meta.push(hit.name)

  return (
    <li className={cn('border-b py-2 last:border-b-0', className)}>
      {/* The hover covers the whole row, Join included: the link and Join stay two stops. */}
      <div
        className={cn(
          '-mx-2 flex items-start gap-2 rounded-lg px-2 py-1.5',
          onSurface ? 'hover:bg-muted' : 'hover:bg-surface',
        )}
      >
        <Link
          href={hit.href}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <UserAvatar
            name={handle}
            colorKey={hit.colorKey}
            imageUrl={hit.avatarUrl}
            size={full ? 'xl' : 'md'}
            className="shrink-0 rounded-md"
          />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              className={cn(
                'truncate text-foreground',
                full ? 'type-post-title' : 'type-small font-bold',
              )}
            >
              {handle}
            </span>{' '}
            {hit.description && (
              <span
                className={cn(
                  'break-words whitespace-pre-line text-muted-foreground',
                  full ? 'type-ui' : 'line-clamp-2 type-small',
                )}
              >
                {hit.description}
              </span>
            )}{' '}
            {/* The name is a user's: a long one without spaces wraps instead of widening the row. */}
            <span className="type-meta wrap-anywhere text-muted-foreground">
              {meta.join(' · ')}
            </span>
          </span>
        </Link>
        {joinable && (
          <JoinButton
            slug={hit.slug}
            handle={handle}
            action={joinCommunity}
            // The Home cards' black pill, as Reddit's search (PO, 2026-12-12).
            variant="card"
            className="shrink-0"
          />
        )}
      </div>
    </li>
  )
}
