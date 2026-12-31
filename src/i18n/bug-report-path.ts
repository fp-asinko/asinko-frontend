import type { Locale } from './routing'

/**
 * Report a bug, by locale (specs/beta BT-13): /en/report-bug, /es/reportar-bug, /pt/reportar-bug.
 * Two folders draw it (es and pt share a word), as Settings (settings-path.ts). Here and not in a
 * feature: the menus and the welcome, organisms, link to it.
 */
export const BUG_REPORT_SEGMENT = {
  en: 'report-bug',
  es: 'reportar-bug',
  pt: 'reportar-bug',
} as const satisfies Record<Locale, string>

export type BugReportSegment = (typeof BUG_REPORT_SEGMENT)[Locale]

/** A path without the locale (the localized Link adds it), with the page someone came from. */
export function bugReportPath(locale: Locale, from?: string): string {
  const base = `/${BUG_REPORT_SEGMENT[locale]}`
  return from ? `${base}?${new URLSearchParams({ from })}` : base
}
