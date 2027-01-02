'use client'

import { useTranslations } from 'next-intl'
import { UserAvatar } from '@/components/molecules/user-avatar'
import type { MessagesTarget } from '@/lib/messages/messages-store'

/**
 * Someone you follow, in "New message" (specs/message-compose NM-06): the photo, the name and the
 * `@username` under it, each on one cut line. Read as one: "María Gómez, @maria".
 */
export function PersonRow({
  person,
  onPick,
}: {
  person: MessagesTarget
  onPick: (person: MessagesTarget) => void
}) {
  const t = useTranslations('directMessages.compose')
  const handle = `@${person.username}`
  return (
    <button
      type="button"
      onClick={() => onPick(person)}
      aria-label={
        person.displayName
          ? t('rowLabel', { name: person.displayName, username: person.username })
          : t('rowLabelHandle', { username: person.username })
      }
      className="flex min-h-12 w-full tap items-center gap-3 px-4 py-2 text-left outline-none hover:bg-surface focus-visible:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
    >
      <UserAvatar
        name={person.displayName ?? person.username}
        colorKey={person.username}
        imageUrl={person.avatarUrl}
        size="md"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate type-ui font-semibold">{person.displayName ?? handle}</span>
        {person.displayName && (
          <span className="truncate type-meta text-muted-foreground">{handle}</span>
        )}
      </span>
    </button>
  )
}
