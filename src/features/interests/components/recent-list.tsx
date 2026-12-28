import { UserAvatar } from '@/components/molecules/user-avatar'
import { plainHandle } from '@/lib/plain-handle'
import { recentPath, type RecentPlace } from '@/lib/recent-places'
import { CommunityLink } from './community-link'

/**
 * The groups and assets visited last (specs/sidebar-sections SS-01), in the groups' row: avatar,
 * handle and its name below. Drawn by the server, and again in the browser after a visit
 * (`RecentLive`): no text of its own, so it needs no messages there.
 */
export function RecentList({ items, id }: { items: RecentPlace[]; id?: string }) {
  return (
    // At least 1, after groups in line for the height left, up to 5 (SS-10). Until the measuring
    // runs, by the column's height.
    <ul
      id={id}
      data-fit-list
      data-fit-min={1}
      data-fit-max={5}
      data-fit-priority={3}
      className="flex flex-col gap-0.5 group-has-data-[more=open]/section:[&>li]:flex! not-data-fitted:column-short:[&>li:nth-child(n+2)]:hidden not-data-fitted:column-tall:[&>li:nth-child(n+3)]:hidden [&>li:nth-child(n+6)]:hidden [&>li[data-cut]]:hidden"
    >
      {items.map((item) => (
        <li key={`${item.kind}:${item.key}`} className="flex">
          <CommunityLink
            href={recentPath(item)}
            className="group flex min-w-0 flex-1 tap items-center gap-2 rounded-md px-1 py-1.5 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted"
          >
            <UserAvatar
              name={item.name}
              colorKey={item.slug}
              imageUrl={item.avatarUrl}
              size="md"
              className="size-8 rounded-md transition-[scale] duration-200 ease-out group-hover:scale-105"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate type-small font-bold">
                {plainHandle(item.handle)}
              </span>{' '}
              <span className="block truncate type-meta text-muted-foreground">{item.name}</span>
            </span>
          </CommunityLink>
        </li>
      ))}
    </ul>
  )
}
