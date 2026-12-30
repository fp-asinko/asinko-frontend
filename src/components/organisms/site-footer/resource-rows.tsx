import { BriefcaseIcon, InfoIcon, MicIcon, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { cn } from '@/lib/utils'

/**
 * A row of Resources, as Reddit's (specs/sidebar-resources RS-09): 40px, the icon at the avatars'
 * left edge and the text close to it, as Reddit's (Juan, 2026-12-28).
 */
export const RESOURCE_ROW =
  'flex min-h-10 w-full tap items-center gap-2.5 rounded-md px-1 type-small outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted'

/**
 * Its icon as Reddit's (Juan, 2026-12-28): 20px with a heavy stroke (~1.9px drawn: lucide scales it
 * with the icon), in its text's color.
 */
export function ResourceIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon aria-hidden className="size-5 shrink-0" strokeWidth={2.25} />
}

const COMPANY = [
  ['about', InfoIcon],
  ['careers', BriefcaseIcon],
  ['press', MicIcon],
] as const

/** The line between blocks, the column's own. */
const LINE = 'mx-1 my-2 shrink-0 border-border/60'

/**
 * The "Resources" section at the end of the left column (specs/sidebar-resources RS-09, RS-12):
 * the company and what to discover, in Reddit's blocks. The company pages do not exist yet: each
 * is a "Coming soon" control (H-26), opening upwards at the end of the column. What to discover
 * comes from the page (`discover`): the real links, which know the routes (RS-10). The legal links,
 * copyright and version are the right column's footer (`SiteFooter`, RS-13). Only the content: the
 * section brings its title and spacing.
 */
export function ResourceRows({
  discover,
  className,
}: {
  discover?: ReactNode
  className?: string
}) {
  const t = useTranslations('siteFooter')

  return (
    // Air under the last row, at the very end of the column.
    <div className={cn('pb-4', className)}>
      <ul className="flex flex-col">
        {COMPANY.map(([key, icon]) => (
          // The control fills the row (ComingSoon wraps it in its own span). Not dimmed as other
          // "Coming soon" controls (Juan, 2026-12-28): the gray text tells them from the real
          // ones, and the icons stay crisp.
          <li key={key} className="flex *:flex-1">
            <ComingSoon
              label={t(`links.${key}`)}
              placement="above"
              className={cn(RESOURCE_ROW, 'text-muted-foreground opacity-100')}
            >
              <ResourceIcon icon={icon} />
              {t(`links.${key}`)}
            </ComingSoon>
          </li>
        ))}
      </ul>
      {discover && (
        <>
          <hr className={LINE} />
          {discover}
        </>
      )}
    </div>
  )
}
