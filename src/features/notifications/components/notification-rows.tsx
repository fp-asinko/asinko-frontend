import {
  AtSignIcon,
  BanIcon,
  BellRingIcon,
  CircleCheckIcon,
  CircleXIcon,
  MegaphoneIcon,
  ReplyIcon,
  ScaleIcon,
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
  thesisUpdate: MegaphoneIcon,
  thesisCorrect: CircleCheckIcon,
  thesisIncorrect: CircleXIcon,
  thesisDisputed: ScaleIcon,
  thesisCancelled: BanIcon,
  priceAlert: BellRingIcon,
}

/**
 * Notifications as a list (NC-05 to NC-07): who did it, with what on a corner of their avatar, or
 * the icon alone; what happened; what they wrote when it is known (P-056); and when. Drawn in the
 * panel, which comes on the first open. The result of a thesis is always said in words.
 */
export function NotificationRows({ items }: { items: readonly NotificationItem[] }) {
  const t = useTranslations('notifications')
  const format = useFormatter()
  const now = useNow()

  return items.map((item) => {
    const Icon = ICONS[item.kind]
    return (
      <li key={item.id}>
        <NotificationLink
          id={item.id}
          href={item.href}
          read={item.read}
          createdAt={item.createdAt}
          unreadLabel={t('unread')}
        >
          <span aria-hidden className="relative size-9 shrink-0">
            {item.actor ? (
              <>
                <UserAvatar name={item.actor.username} imageUrl={item.actor.avatarUrl} size="md" />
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
                user: `@${item.actor?.username ?? ''}`,
                hasSymbol: item.symbol ? 'yes' : 'no',
                symbol: `$${item.symbol ?? ''}`,
                price: item.price === null ? '' : thesisPrice(format, item.price),
                b: (chunks) => <span className="font-semibold">{chunks}</span>,
              })}
            </span>{' '}
            {item.detail && (
              <span className="line-clamp-2 type-small text-muted-foreground">{item.detail}</span>
            )}{' '}
            <time dateTime={item.createdAt} className="type-meta text-muted-foreground">
              {format.relativeTime(new Date(item.createdAt), now)}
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
