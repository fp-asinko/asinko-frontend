export const BUG_REPORT_TO = 'dev@asinko.com'

type Details = {
  happened: string
  expected: string
  from?: string
  version: string
  locale: string
  userAgent: string
  username?: string
}

/** One line, at most 300 characters: what the browser says it is. */
export function cleanUserAgent(raw: string | null): string {
  return (raw ?? '').replace(/[\r\n]+/g, ' ').slice(0, 300) || 'unknown'
}

/**
 * The email the team gets (specs/beta BT-15, BT-20): plain text, labels in English for the team,
 * the answers as written.
 */
export function bugReportEmail(details: Details): { subject: string; text: string } {
  const subject = ['Bug report', `Asinko beta ${details.version}`, details.from]
    .filter(Boolean)
    .join(' — ')
  const lines = [
    'What happened?',
    details.happened,
    '',
    'What did you expect?',
    details.expected || '—',
    '',
    '---',
    `Page: ${details.from ?? 'unknown'}`,
    `Version: ${details.version}`,
    `Language: ${details.locale}`,
    `Browser: ${details.userAgent}`,
    ...(details.username ? [`User: @${details.username}`] : []),
  ]
  return { subject, text: lines.join('\n') }
}
