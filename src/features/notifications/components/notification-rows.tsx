import {
  AtSignIcon,
  BanIcon,
  BellRingIcon,
  CircleCheckIcon,
  CircleXIcon,
  ReplyIcon,
  ScaleIcon,
  TrophyIcon,
  UserPlusIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { useFormatter, useNow, useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { thesisPrice } from '@/lib/theses/price'
import type { NotificationItem, NotificationKind } from '../notifications.types'
import { NotificationLink } from './notification-link'

const ICONS: Record<NotificationKind, LucideIcon> = {
  reply: ReplyIcon,
  mention: AtSignIcon,
  mentionComment: AtSignIcon,
  mentionThesis: AtSignIcon,
  thesisCorrect: CircleCheckIcon,
  thesisIncorrect: CircleXIcon,
  thesisDisputed: ScaleIcon,
  thesisCancelled: BanIcon,
  priceAlert: BellRingIcon,
  newFollower: UserPlusIcon,
  milestone: TrophyIcon,
  // A step reached, as a milestone (specs/backend-answer-1217 Q2).
  thesisVote: TrophyIcon,
  // specs/backend-answer-1230 BR-07: a group that passed to you.
  groupOwnership: UsersIcon,
}

/**
 * How many names a grouped one says (A2, BN-06): "Ana", "Ana and Juan", "Ana, Juan and 3 others",
 * or "Ana and 3 others" when the others' accounts are gone. `rest` counts the ones not named.
 */
export function groupOf({ count, others }: Pick<NotificationItem, 'count' | 'others'>) {
  if (count <= 1) return { group: 'one', rest: 0 } as const
  if (others.length === 0) return { group: 'some', rest: count - 1 } as const
  return count === 2
    ? ({ group: 'two', rest: 0 } as const)
    : ({ group: 'many', rest: count - 2 } as const)
}

/**
 * Notifications as a list (NC-05 to NC-07): who did it last, with what on a corner of their avatar,
 * or the icon alone; what happened, with the others when it groups several (A2); what they wrote or
 * where; and when it last happened. Drawn in the panel, which comes on the first open. The result
 * of a thesis is always said in words.
 */
export function NotificationRows({ items }: { items: readonly NotificationItem[] }) {
  const t = useTranslations('notifications')
  const format = useFormatter()
  const now = useNow()

  return items.map((item) => {
    const Icon = ICONS[item.kind]
    const { group, rest } = groupOf(item)
    // A deleted account has no photo: the icon alone, and its name in words (BR-04).
    const person = item.actor && !item.actor.deleted ? item.actor : null
    const user = item.actor?.deleted ? t('deletedAccount') : `@${person?.username ?? ''}`
    return (
      <li key={item.id}>
        <NotificationLink
          id={item.id}
          href={item.href}
          read={item.read}
          at={item.at}
          unreadLabel={t('unread')}
        >
          <span aria-hidden className="relative size-9 shrink-0">
            {person ? (
              <>
                <UserAvatar name={person.username} imageUrl={person.avatarUrl} size="md" />
                <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border bg-background text-muted-foreground">
                  <Icon className="size-3" />
                </span>
              </>
            ) : (
              <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground group-data-unread:bg-background">
                <Icon className="size-4.5" />
              </span>
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5 wrap-anywhere">
            <span className="type-ui">
              {t.rich(`kind.${item.kind}`, {
                user,
                communityName: item.communityName ?? '',
                second: item.others[0] ? `@${item.others[0]}` : '',
                group,
                rest,
                count: item.count,
                hasSymbol: item.symbol ? 'yes' : 'no',
                symbol: `$${item.symbol ?? ''}`,
                price: item.price === null ? '' : thesisPrice(format, item.price),
                threshold: item.milestone?.threshold ?? 0,
                metric: item.milestone?.metric ?? 'upvotes',
                on: item.milestone?.on ?? 'post',
                b: (chunks) => <span className="font-semibold">{chunks}</span>,
              })}
            </span>{' '}
            {item.detail && (
              <span className="line-clamp-2 type-small text-muted-foreground">{item.detail}</span>
            )}{' '}
            <time dateTime={item.at} className="type-meta text-muted-foreground">
              {format.relativeTime(new Date(item.at), now)}
            </time>
          </span>
          <span
            aria-hidden
            className="mt-3.5 size-2 shrink-0 rounded-full group-data-unread:bg-brand-dot"
          />
        </NotificationLink>
      </li>
    )
  })
}
