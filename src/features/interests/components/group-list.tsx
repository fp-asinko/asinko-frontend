import { useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import type { Group } from '../interests.types'
import { CommunityLink } from './community-link'
import { FavoriteOrder } from './favorite-order'
import { FavoriteStar } from './favorite-star'
import { plainHandle } from '@/lib/plain-handle'
import { cn } from '@/lib/utils'

/**
 * Groups I belong to, in the suggestions' row (specs/interests-refresh IR-01, IR-05): avatar and #handle,
 * MOD label if I moderate, and below what is being talked about there (its main post), else its
 * description, else its members. The link's name is its content: handle, MOD and the line below.
 * The current page shows with a gray background, as the people (no outline).
 */
export function GroupList({
  groups,
  id,
  variant = 'member',
}: {
  groups: Group[]
  id?: string
  /**
   * `moderation`, the Moderation section's (specs/sidebar-sections SS-06, SS-10): at least 1 and
   * first in line for the height left; until the measuring runs, only that one.
   */
  variant?: 'member' | 'moderation'
}) {
  const moderated = variant === 'moderation'
  const t = useTranslations('interests')

  return (
    // At least 3, and first in line for the height left, up to 10 (specs/sidebar-priority SP-03):
    // ColumnFit marks the rest. Until it runs, the steps by height (specs/sidebar-fill SF-03).
    // All of them while the section's "more" is open (specs/sidebar-more).
    <ul
      id={id}
      data-fit-list
      data-fit-min={moderated ? 1 : 3}
      data-fit-max={10}
      data-fit-priority={moderated ? 1 : 2}
      className={cn(
        'flex flex-col gap-0.5 group-has-data-[more=open]/section:[&>li]:flex! [&>li:nth-child(n+11)]:hidden [&>li[data-cut]]:hidden',
        moderated
          ? 'not-data-fitted:[&>li:nth-child(n+2)]:hidden'
          : 'not-data-fitted:column-short:[&>li:nth-child(n+4)]:hidden not-data-fitted:column-tall:[&>li:nth-child(n+5)]:hidden not-data-fitted:[&>li:nth-child(n+7)]:hidden',
      )}
    >
      <FavoriteOrder
        itemClassName="group/row flex items-center gap-0.5"
        rows={groups.map((group) => ({
          slug: group.slug,
          favorite: group.favorite,
          node: (
            <>
              <CommunityLink
                href={group.path}
                className="group flex min-w-0 flex-1 tap items-center gap-2 rounded-md px-1 py-1.5 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted"
              >
                <UserAvatar
                  name={group.name}
                  colorKey={group.slug}
                  imageUrl={group.avatarUrl}
                  size="md"
                  className="size-8 rounded-md transition-[scale] duration-200 ease-out group-hover:scale-105"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="min-w-0 truncate type-small font-bold">
                      {plainHandle(group.handle)}
                    </span>{' '}
                    {group.isModerator && (
                      <span className="rounded-sm border border-border-strong px-1 text-[0.5625rem] leading-[0.6875rem] font-extrabold">
                        {t('mod')}
                      </span>
                    )}
                  </span>{' '}
                  <span className="block truncate type-meta text-muted-foreground">
                    {group.topPostTitle ??
                      group.description ??
                      t('members', { count: group.memberCount })}
                  </span>
                </span>
              </CommunityLink>
              <FavoriteStar slug={group.slug} handle={group.handle} initial={group.favorite} />
            </>
          ),
        }))}
      />
    </ul>
  )
}
