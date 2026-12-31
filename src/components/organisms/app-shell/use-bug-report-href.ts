'use client'

import { useLocale, useTranslations } from 'next-intl'
import { bugReportHref } from '@/lib/bug-report'

/**
 * The "Report a bug" email for the page you are on (specs/beta BT-12 to BT-14), for the "⋯" and
 * the profile menu. The menus are only drawn in the browser, so the user agent is there.
 */
export function useBugReportHref(version: string) {
  const t = useTranslations('common.bugReport')
  const locale = useLocale()
  return bugReportHref({
    subject: t('subject', { version }),
    happened: t('happened'),
    expected: t('expected'),
    // The address as the person sees it (/es/ajustes, not the internal /settings).
    path: typeof window === 'undefined' ? '' : window.location.pathname,
    version,
    locale,
    userAgent: typeof navigator === 'undefined' ? '' : navigator.userAgent,
  })
}
