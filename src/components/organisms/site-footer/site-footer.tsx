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
import { APP_VERSION } from '@/lib/app-version'

/**
 * A row of Resources, as Reddit's (specs/sidebar-resources RS-09): 40px, the icon where the
 * column's avatars go, so icons, avatars and texts line up.
 */
export const RESOURCE_ROW =
  'flex min-h-10 w-full tap items-center gap-2 rounded-md px-1 type-small outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-muted'

/**
 * Its icon, 20px at the avatars' left edge, in their 32px width: icons and avatars start on the same
 * line, and the text where the groups' and people's names do.
 */
export function ResourceIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span aria-hidden className="flex w-8 shrink-0 items-center">
      <Icon className="size-5" strokeWidth={1.75} />
    </span>
  )
}

const COMPANY = [
  ['about', InfoIcon],
  ['careers', BriefcaseIcon],
  ['press', MicIcon],
] as const
const LEGAL = [
  ['rules', BookOpenTextIcon],
  ['privacy', BookOpenTextIcon],
  ['terms', BookOpenTextIcon],
  ['accessibility', AccessibilityIcon],
] as const

/** The line between blocks, the column's own. */
const LINE = 'mx-1 my-2 shrink-0 border-border/60'

/**
 * The site's links (RC-03), now the "Resources" section at the end of the left column, in
 * Reddit's three blocks (specs/sidebar-resources RS-09): the company, what to discover, and the
 * legal ones. The company and legal pages do not exist yet: each is a "Coming soon" control (H-26),
 * opening upwards at the end of the column. What to discover comes from the page (`discover`): the
 * real links, which know the routes (RS-10). Then the copyright and the version running. Only the
 * content: the section brings its title and spacing.
 */
export function SiteFooter({ discover, className }: { discover?: ReactNode; className?: string }) {
  const t = useTranslations('siteFooter')
  const year = useNow().getUTCFullYear()

  const soon = (links: typeof COMPANY | typeof LEGAL) => (
    <ul className="flex flex-col">
      {links.map(([key, icon]) => (
        // The control fills the row (ComingSoon wraps it in its own span).
        <li key={key} className="flex *:flex-1">
          <ComingSoon label={t(`links.${key}`)} placement="above" className={RESOURCE_ROW}>
            <ResourceIcon icon={icon} />
            {t(`links.${key}`)}
          </ComingSoon>
        </li>
      ))}
    </ul>
  )

  return (
    <div className={className}>
      {soon(COMPANY)}
      {discover && (
        <>
          <hr className={LINE} />
          {discover}
        </>
      )}
      <hr className={LINE} />
      {soon(LEGAL)}
      <p className="mt-3 px-1 type-meta text-muted-foreground">{t('copyright', { year })}</p>
      {/* Which version is running (PO, 2026-10-21). */}
      <p className="mt-1 px-1 type-meta text-muted-foreground tabular-nums">
        {t('version', { version: APP_VERSION })}
      </p>
    </div>
  )
}
