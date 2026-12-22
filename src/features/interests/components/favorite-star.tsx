'use client'

import { StarIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { useRouter } from '@/i18n/navigation'
import { setFavorite } from '@/lib/communities/set-favorite.action'
import { cn } from '@/lib/utils'
import { useFavoriteOrder } from './favorite-order'
import { STAR_WIDTH } from './star-box'

/**
 * Where it sits: beside a row's link (a round button), or in an asset tile's corner, small and with
 * no background so it covers nothing (PO, 2026-10-28). Both at least 24px to tap (WCAG 2.5.8).
 */
const PLACEMENT = {
  row: `${STAR_WIDTH} h-7 rounded-full hover:bg-muted [&_svg]:size-3.5`,
  // The icon in the very corner, away from the symbol; the 24px to tap around it (PO, 2026-10-28).
  corner: 'absolute top-0 right-0 size-6 items-start! justify-end! rounded-md p-1 [&_svg]:size-2.5',
} as const

/**
 * A favorite star in "Your interests" (specs/favorites FV-01, FV-02), as Reddit's: filled on a favorite;
 * empty on the rest, always there too (PO, 2026-12-22). The row (or
 * the tile) is `group/row`. Shown at once; the column reorders when the page refreshes after it. If
 * it fails, it goes back and says so (FV-04).
 */
export function FavoriteStar({
  slug,
  handle,
  initial,
  placement = 'row',
}: {
  /** The community: a group, an asset's, or a person's channel. */
  slug: string
  /** How it is said: #macro, $BTC, @maria. */
  handle: string
  initial: boolean
  placement?: keyof typeof PLACEMENT
}) {
  const t = useTranslations('communities.actions')
  const router = useRouter()
  // Its list moves it at once (specs/favorites FV-06); none in a test or outside a list.
  const reorder = useFavoriteOrder()
  // The tap's mark until the server's value changes: then it rules again (2026-12-08). Kept with
  // the value it answered, so a star of the same community elsewhere (the group's header) reaches
  // this one with the refresh, instead of each keeping what it had when it mounted.
  const [local, setLocal] = useState({ from: initial, value: initial })
  const favorite = local.from === initial ? local.value : initial
  const setFavoriteState = (value: boolean) => setLocal({ from: initial, value })
  const [failed, setFailed] = useState(false)
  const [pending, startTransition] = useTransition()

  function toggle() {
    if (pending) return
    const next = !favorite
    setFailed(false)
    setFavoriteState(next)
    reorder?.(slug, next)
    startTransition(async () => {
      const result = await setFavorite({ slug, favorite: next })
      if (result.ok) {
        startTransition(() => router.refresh())
        return
      }
      setFavoriteState(!next)
      reorder?.(slug, !next)
      setFailed(true)
    })
  }

  return (
    // A row's star holds its error bubble; a tile's corner star is placed by the tile.
    <span className={placement === 'row' ? 'relative inline-flex shrink-0' : 'contents'}>
      <button
        type="button"
        aria-pressed={favorite}
        aria-disabled={pending || undefined}
        aria-label={t(favorite ? 'favoriteRemove' : 'favoriteAdd', { handle })}
        onClick={toggle}
        className={cn(
          'inline-flex shrink-0 tap items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait',
          PLACEMENT[placement],
          // Dark gray, not black: a mark beside the name, quieter than it (PO, 2026-10-29).
          // Empty and always there on the rest, as on phones (PO, 2026-12-22): before, only on the
          // row's hover or focus, and nothing said a group could be marked.
          favorite ? 'text-muted-foreground' : 'text-faint',
        )}
      >
        <StarIcon aria-hidden className={cn(favorite && 'fill-current')} />
      </button>
      {/* Said where it is seen, as the header's star (FV-04): before, only a screen reader heard it,
          and the star seemed to uncheck itself. */}
      <span
        role="alert"
        className={cn(
          failed
            ? 'absolute top-full right-0 z-10 mt-1 rounded-md border bg-background px-1.5 py-0.5 type-meta whitespace-nowrap text-destructive'
            : 'sr-only',
        )}
      >
        {failed ? t('error') : ''}
      </span>
    </span>
  )
}
