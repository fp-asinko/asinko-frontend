/** Where bug reports go while Asinko is a beta (specs/beta BT-12). */
export const BUG_REPORT_EMAIL = 'dev@asinko.com'

export type BugReport = {
  /** Already translated, with the version in it: "Bug report — Asinko beta 0.4.0". */
  subject: string
  /** The two questions to fill in, in the page's language (BT-14). */
  happened: string
  expected: string
  /** The page's path, with its locale prefix. */
  path: string
  version: string
  locale: string
  userAgent: string
}

/** Only the path: a query or a hash may carry what someone searched for (security.md § 7). */
function pathOnly(path: string) {
  return path.split(/[?#]/)[0] || '/'
}

/**
 * A `mailto:` that opens a new email to the team with what's needed to reproduce the bug
 * (BT-12 to BT-14). Nothing is sent: the person sees and edits it all first. The details below
 * the line stay in English, for the team, and carry nothing about the account.
 */
export function bugReportHref(report: BugReport) {
  const body = [
    report.happened,
    '',
    '',
    report.expected,
    '',
    '',
    '---',
    `Page: ${pathOnly(report.path)}`,
    `Version: ${report.version}`,
    `Language: ${report.locale}`,
    `Browser: ${report.userAgent}`,
  ].join('\n')
  return `mailto:${BUG_REPORT_EMAIL}?subject=${encodeURIComponent(report.subject)}&body=${encodeURIComponent(body)}`
}
