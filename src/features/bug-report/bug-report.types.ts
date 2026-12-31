/** The form's texts, translated on the server (specs/beta design § 7). */
export type BugReportTexts = {
  happened: string
  happenedHint: string
  expected: string
  email: string
  emailHint: string
  /** What is sent besides the answers, seen before sending (BT-14). */
  context: string
  send: string
  sending: string
  thanks: string
  thanksBody: string
  back: string
  errors: { happened: string; expected: string; email: string; send: string }
}
