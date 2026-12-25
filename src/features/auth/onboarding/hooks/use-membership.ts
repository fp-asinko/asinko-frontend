'use client'

import { useState, useTransition } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { useJoined } from '@/components/organisms/join'
import { joinCommunity } from '@/lib/communities/join-community.action'
import { leaveCommunity } from '@/lib/communities/leave-community.action'

/**
 * Join or leave a group, or follow or unfollow a person's channel, in the onboarding (specs/
 * onboarding OB-06, OB3-11): at once, without the site's confirmation (D-07), and back to how it
 * was if the action fails. The state is the visit's shared one (`useJoined`), which the counter
 * and the panel read too. Without a session, the account modal.
 */
export function useMembership(slug: string) {
  const joined = useJoined()
  const { openGate } = useAuthGate()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState(false)
  // Which way the last tap went: its error says so.
  const [lastJoin, setLastJoin] = useState(true)
  const member = joined.has(slug)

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
      if (joining) joined.unmark(slug)
      else joined.mark(slug)
      if (result.error === 'api.errors.UNAUTHENTICATED') openGate('join')
      else setError(true)
    })
  }

  return { member, pending, error, lastJoin, toggle }
}
