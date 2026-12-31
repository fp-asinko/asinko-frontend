'use client'

import { useLocale } from 'next-intl'
import { BUG_REPORT_SEGMENT, bugReportPath } from '@/i18n/bug-report-path'
import type { Locale } from '@/i18n/routing'

/**
 * Where "Report a bug" leads (specs/beta BT-12): its page, with the page someone is on as `from`.
 * The address bar's path, with its locale and translated route, not next-intl's internal one. Read
 * when the menu or the welcome renders, which happens only in the browser. On the bug report page
 * itself, no `from`: going back there would lead to the same page.
 */
export function useBugReportPath(): string {
  const locale = useLocale() as Locale
  const path = typeof window === 'undefined' ? undefined : window.location.pathname
  const here = path?.endsWith(`/${BUG_REPORT_SEGMENT[locale]}`)
  return bugReportPath(locale, here ? undefined : path)
}
