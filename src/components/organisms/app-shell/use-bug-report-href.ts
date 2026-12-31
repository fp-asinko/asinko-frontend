'use client'

import { useLocale, useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { bugReportHref } from '@/lib/bug-report'

/**
 * The "Report a bug" email for the page you are on (specs/beta BT-12 to BT-14), for the "⋯" and
 * the profile menu. The menus are only drawn in the browser, so the user agent is there.
 */
export function useBugReportHref(version: string) {
  const t = useTranslations('common.bugReport')
  const locale = useLocale()
  const pathname = usePathname()
  return bugReportHref({
    subject: t('subject', { version }),
    happened: t('happened'),
    expected: t('expected'),
    path: `/${locale}${pathname === '/' ? '' : pathname}`,
    version,
    locale,
    userAgent: typeof navigator === 'undefined' ? '' : navigator.userAgent,
  })
}
