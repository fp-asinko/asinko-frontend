import { useNow, useTranslations } from 'next-intl'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { APP_VERSION } from '@/lib/app-version'
import { cn } from '@/lib/utils'

const LINKS = ['rules', 'privacy', 'terms', 'accessibility', 'about', 'careers', 'press'] as const

/**
 * The legal and company links of the prototype (RC-03), now the "Resources" section at the end of
 * the left column (specs/sidebar-resources RS-02). None of those pages exists yet: each one is a
 * "Coming soon" control (H-26), opening upwards because it sits at the end of the column. Then the
 * copyright and the version running. Only the content: the section brings its title and spacing.
 */
export function SiteFooter({ className }: { className?: string }) {
  const t = useTranslations('siteFooter')
  const year = useNow().getUTCFullYear()

  return (
    <div className={cn('px-1', className)}>
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {LINKS.map((key) => (
          <li key={key}>
            <ComingSoon
              label={t(`links.${key}`)}
              placement="above"
              className="inline-flex min-h-6 tap items-center type-meta text-muted-foreground hover:text-foreground"
            >
              {t(`links.${key}`)}
            </ComingSoon>
          </li>
        ))}
      </ul>
      <p className="mt-3 type-meta text-muted-foreground">{t('copyright', { year })}</p>
      {/* Which version is running (PO, 2026-10-21). */}
      <p className="mt-1 type-meta text-muted-foreground tabular-nums">
        {t('version', { version: APP_VERSION })}
      </p>
    </div>
  )
}
