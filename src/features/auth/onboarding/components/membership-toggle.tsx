'use client'

import { useTranslations } from 'next-intl'
import { useId, useState, useTransition } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { useJoined } from '@/components/organisms/join'
import { joinCommunity } from '@/lib/communities/join-community.action'
import { leaveCommunity } from '@/lib/communities/leave-community.action'
import { cn } from '@/lib/utils'

const PILL =
  'inline-flex h-8 shrink-0 tap items-center justify-center rounded-full px-3.5 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait aria-disabled:active:scale-100'

/**
 * Join a group or follow a person in the onboarding (specs/onboarding OB-06, OB-09), and undo it
 * at once from "Joined" or "Following", without the site's confirmation (D-07). Unlike
 * `JoinButton`, it does not refresh the page: the suggestions leave out what you joined, so the row
 * would vanish under the tap. The state is the visit's shared one (`useJoined`), which the counter
 * reads too.
 */
export function MembershipToggle({
  slug,
  handle,
  kind,
}: {
  /** The group's slug, or the person's personal channel. */
  slug: string
  /** #macro or @maria: the accessible name says who. */
  handle: string
  kind: 'join' | 'follow'
}) {
  const t = useTranslations('join')
  const actions = useTranslations('communities.actions')
  const joined = useJoined()
  const { openGate } = useAuthGate()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState(false)
  // Which way the last tap went: its error says so.
  const [lastJoin, setLastJoin] = useState(true)
  const hintId = useId()
  const member = joined.has(slug)
  const follow = kind === 'follow'

  function toggle() {
    if (pending) return
    const joining = !member
    setError(false)
    setLastJoin(joining)
    if (joining) joined.mark(slug)
    else joined.markLeft(slug)
    startTransition(async () => {
      const result = await (joining ? joinCommunity : leaveCommunity)(slug)
      if (result.ok) return
      // Back to how it was before the tap.
      if (joining) joined.unmark(slug)
      else joined.mark(slug)
      if (result.error === 'api.errors.UNAUTHENTICATED') openGate('join')
      else setError(true)
    })
  }

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        aria-disabled={pending || undefined}
        // The name holds what shows (WCAG 2.5.3): "Joined #macro", and what the tap does next.
        aria-describedby={member ? hintId : undefined}
        onClick={toggle}
        className={cn(
          PILL,
          member
            ? 'bg-muted text-foreground hover:bg-muted-hover'
            : 'bg-primary text-primary-foreground hover:bg-primary/85',
        )}
      >
        <span aria-hidden>
          {member ? actions(follow ? 'following' : 'joined') : t(follow ? 'follow' : 'label')}
        </span>
        <span className="sr-only">
          {member
            ? t(follow ? 'followingFor' : 'joinedFor', { handle })
            : t(follow ? 'followFor' : 'labelFor', { handle })}
        </span>
      </button>
      {member && (
        <span id={hintId} hidden>
          {actions(follow ? 'unfollowHint' : 'leaveHint', { handle })}
        </span>
      )}
      {error && (
        <span
          role="alert"
          className="absolute top-full right-0 z-10 mt-1 rounded-md bg-background px-1.5 py-0.5 type-meta whitespace-nowrap text-destructive"
        >
          {lastJoin && !follow ? t('error') : actions('error')}
        </span>
      )}
    </span>
  )
}
