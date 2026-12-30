import {
  AccessibilityIcon,
  BookOpenTextIcon,
  BriefcaseIcon,
  InfoIcon,
  MicIcon,
  type LucideIcon,
} from 'lucide-react'
import { useNow, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { Link } from '@/i18n/navigation'
import { APP_VERSION } from '@/lib/app-version'
import { cn } from '@/lib/utils'
import { LEGAL_LINKS } from './legal-links'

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
const LEGAL = LEGAL_LINKS.map((key) => [key, BookOpenTextIcon] as const)
const ACCESSIBILITY = [['accessibility', AccessibilityIcon]] as const

/** The line between blocks, the column's own. */
const LINE = 'mx-1 my-2 shrink-0 border-border/60'

/**
 * The site's links (RC-03), now the "Resources" section at the end of the left column, in
 * Reddit's three blocks (specs/sidebar-resources RS-09): the company, what to discover, and the
 * legal ones. The company pages do not exist yet, and the legal ones until published (specs/launch-0104
 * LA-13): each is a "Coming soon" control (H-26),
 * opening upwards at the end of the column. What to discover comes from the page (`discover`): the
 * real links, which know the routes (RS-10). Then the copyright and the version running. Only the
 * content: the section brings its title and spacing.
 */
export function SiteFooter({
  discover,
  legalPublished = false,
  className,
}: {
  discover?: ReactNode
  /** The legal pages are published: links to them, otherwise "Coming soon" (specs/launch-0104 LA-12, LA-13). */
  legalPublished?: boolean
  className?: string
}) {
  const t = useTranslations('siteFooter')
  const year = useNow().getUTCFullYear()

  type Key = 'about' | 'careers' | 'press' | 'accessibility' | (typeof LEGAL_LINKS)[number]
  // The control fills the row (ComingSoon wraps it in its own span). Not dimmed as other "Coming
  // soon" controls (Juan, 2026-12-28): the gray text tells them from the real ones, and the icons
  // stay crisp.
  const soonRow = ([key, icon]: readonly [Key, LucideIcon]) => (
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
  )
  // A published legal page: its link (specs/launch-0104 LA-12).
  const linkRow = ([key, icon]: readonly [(typeof LEGAL_LINKS)[number], LucideIcon]) => (
    <li key={key} className="flex">
      <Link href={`/${key}`} className={RESOURCE_ROW}>
        <ResourceIcon icon={icon} />
        {t(`links.${key}`)}
      </Link>
    </li>
  )

  return (
    // Air under the version, at the very end of the column.
    <div className={cn('pb-4', className)}>
      <ul className="flex flex-col">{COMPANY.map(soonRow)}</ul>
      {discover && (
        <>
          <hr className={LINE} />
          {discover}
        </>
      )}
      <hr className={LINE} />
      <ul className="flex flex-col">
        {LEGAL.map(legalPublished ? linkRow : soonRow)}
        {ACCESSIBILITY.map(soonRow)}
      </ul>
      <p className="mt-3 px-1 type-meta text-muted-foreground">{t('copyright', { year })}</p>
      {/* Which version is running (PO, 2026-10-21). */}
      <p className="mt-1 px-1 type-meta text-muted-foreground tabular-nums">
        {t('version', { version: APP_VERSION })}
      </p>
    </div>
  )
}
