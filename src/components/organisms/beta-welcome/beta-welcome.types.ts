import type { ReactNode } from 'react'

/** The welcome's texts, translated on the server: only the pages that show it carry them. */
export type BetaWelcomeTexts = {
  title: string
  /** "beta 0.4.0", the pill by the logo in the header (BT-26). */
  badge: string
  whatTitle: string
  what: string
  betaTitle: string
  beta: string
  reportTitle: string
  /** Where to report a bug: the "⋯" without a session, the profile menu with one (BT-07). */
  report: ReactNode
  ok: string
  reportBug: string
  close: string
}
