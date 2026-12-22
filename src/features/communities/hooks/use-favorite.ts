'use client'

import { useState, useTransition } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { useRouter } from '@/i18n/navigation'
import { setFavorite } from '@/lib/communities/set-favorite.action'

/**
 * A community's favorite mark (specs/community-pages CP-06), for the header's "⋯" (specs/header-actions
 * HA-02): optimistic, back on a failure, and the account modal without a session. The tap's mark
 * until the server's value changes, then the server's: the column's star of the same community
 * reaches it with the refresh (2026-12-08).
 */
export function useFavorite(slug: string, initial: boolean) {
  const router = useRouter()
  const { requireAccount, openGate } = useAuthGate()
  const [local, setLocal] = useState({ from: initial, value: initial })
  const favorite = local.from === initial ? local.value : initial
  const [error, setError] = useState(false)
  const [pending, startTransition] = useTransition()

  function toggle() {
    if (pending || !requireAccount('join')) return
    const next = !favorite
    setError(false)
    setLocal({ from: initial, value: next })
    startTransition(async () => {
      const result = await setFavorite({ slug, favorite: next })
      if (result.ok) {
        startTransition(() => router.refresh())
        return
      }
      setLocal({ from: initial, value: !next })
      if (result.error === 'api.errors.UNAUTHENTICATED') openGate('join')
      else setError(true)
    })
  }

  return { favorite, toggle, pending, error }
}
