import type { ReactNode } from 'react'

/** The welcome's texts, translated on the server: only the pages that show it carry them. */
export type BetaWelcomeTexts = {
  title: string
  what: string
  beta: string
  /** Where to report a bug: the "⋯" without a session, the profile menu with one (BT-07). */
  report: ReactNode
  ok: string
  reportBug: string
  close: string
}
