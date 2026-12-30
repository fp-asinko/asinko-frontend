'use client'

import { MessageCircleIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useJoined } from '@/components/organisms/join'
import { openMessages, type MessagesTarget } from '@/lib/messages/messages-store'

/**
 * "Message" on the profile of someone you follow (specs/direct-messages DM-26, DM-27): the same
 * state as Follow, so it comes and goes in the same visit. It opens the messages window toward
 * them: their conversation, or a new one.
 */
export function MessageButton({
  slug,
  following,
  target,
}: {
  /** The person's channel. */
  slug: string
  /** Followed when the page was drawn; this visit's follows and unfollows win (as Follow). */
  following: boolean
  target: MessagesTarget
}) {
  const t = useTranslations('directMessages.profile')
  const joined = useJoined()
  if (!(joined.has(slug) || (following && !joined.hasLeft(slug)))) return null
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={t('messageTo', { username: target.username })}
      onClick={() => openMessages(target)}
      className="inline-flex h-8 tap items-center gap-1.5 rounded-full bg-muted px-3 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4"
    >
      <MessageCircleIcon aria-hidden />
      {t('message')}
    </button>
  )
}
