import { useFormatter, useTranslations } from 'next-intl'
import { Delta } from '@/components/molecules/delta'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { cn } from '@/lib/utils'
import type { Hit } from '../search.types'

/** The handle a hit is known by: $BTC, #defi, @maria. */
export function hitHandle(hit: Hit): string {
  if (hit.kind === 'asset') return `$${hit.symbol}`
  if (hit.kind === 'group') return `#${hit.slug}`
  return `@${hit.username}`
}

/** What colors an avatar without an image. */
export function hitColorKey(hit: Hit): string {
  if (hit.kind === 'asset') return hit.symbol
  if (hit.kind === 'group') return hit.colorKey
  return hit.username
}

export function hitImage(hit: Hit): string | null {
  return hit.kind === 'asset' ? hit.logoUrl : hit.avatarUrl
}

/**
 * A row's content (specs/search SR-06, SR-18): avatar, handle and one line of detail. The panel
 * puts it inside its options and the results page inside a link. `lg` is the page's: bigger, and
 * an asset shows its price and its day. Parts are spaced so a screen reader never runs them
 * together (design-system.md § Links con varias partes).
 */
export function HitRow({ hit, size = 'sm' }: { hit: Hit; size?: 'sm' | 'lg' }) {
  const t = useTranslations('search')
  const format = useFormatter()
  const handle = hitHandle(hit)

  const title = hit.kind === 'user' ? (hit.displayName ?? handle) : handle
  const details: string[] = []
  if (hit.kind === 'asset') details.push(hit.name)
  if (hit.kind === 'group') {
    if (hit.name.toLowerCase() !== hit.slug.toLowerCase()) details.push(hit.name)
    details.push(t('members', { count: hit.memberCount }))
  }
  if (hit.kind === 'user') {
    if (hit.displayName) details.push(handle)
    if (hit.accuracyRate !== null) {
      details.push(
        t('accuracy', {
          value: format.number(hit.accuracyRate, { style: 'percent', maximumFractionDigits: 0 }),
        }),
      )
    }
  }

  return (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <UserAvatar
        name={handle}
        colorKey={hitColorKey(hit)}
        imageUrl={hitImage(hit)}
        size={size === 'lg' ? 'md' : 'sm'}
        className={cn('shrink-0', hit.kind !== 'user' && 'rounded-md')}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate type-small font-bold text-foreground">{title}</span>{' '}
        {details.length > 0 && (
          <span className="truncate type-meta text-muted-foreground">{details.join(' · ')}</span>
        )}
      </span>
      {size === 'lg' && hit.kind === 'asset' && hit.price !== null && (
        <>
          {' '}
          <span className="flex shrink-0 flex-col items-end">
            <span className="type-small font-semibold text-foreground tabular-nums">
              {format.number(hit.price, { maximumFractionDigits: hit.price < 1 ? 6 : 2 })}
            </span>{' '}
            {hit.priceChangePct !== null && (
              <Delta value={hit.priceChangePct} className="type-meta" />
            )}
          </span>
        </>
      )}
    </span>
  )
}
