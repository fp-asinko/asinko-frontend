import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * A banner of the right column (specs/promo-carousel PC-01), in the Season Tokens one's shape
 * (specs/season-tokens-banner): a light card in both themes, its icon and label, a pill, the title
 * and its blue illustration cut by the corner. `children`, what goes under the title (Tokens' text
 * and button, ST-17). No business: the texts come in.
 */
export function PromoCard({
  label,
  icon: Icon,
  badge,
  title,
  illustration,
  className,
  children,
}: {
  label: string
  icon: LucideIcon
  badge: string
  title: string
  /** The corner's illustration: absolutely placed, `aria-hidden`. */
  illustration: ReactNode
  className?: string
  children?: ReactNode
}) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'relative overflow-hidden rounded-xl border bg-surface p-4 text-foreground',
        className,
      )}
    >
      {illustration}
      <div className="relative flex items-center gap-2">
        <span className="flex items-center gap-1.5 type-section">
          <Icon aria-hidden className="size-4" />
          {label}
        </span>
        <span className="rounded-full bg-muted px-2 type-meta font-semibold text-muted-foreground">
          {badge}
        </span>
      </div>
      <h2 id={titleId} className="relative mt-2.5 pr-12 type-post-title text-balance">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** The corner's shape, where the Tokens hexagon sits: 80px, cut by the card's corner (Juan, 2026-12-30: a bit bigger). */
export const CORNER = 'pointer-events-none absolute -top-6 -right-6 size-20'
