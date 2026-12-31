'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { usePathname } from '@/i18n/navigation'
import type { BetaWelcomeTexts } from './beta-welcome.types'

// The window comes after the page, only for whoever hasn't seen it (BT-11, seo.md).
const BetaWelcomeDialog = dynamic(
  () => import('./beta-welcome-dialog').then((mod) => mod.BetaWelcomeDialog),
  { ssr: false },
)

/** What the page may already show on arrival: the account modal or the onboarding (BT-09). */
function anotherWindowOpen() {
  return document.querySelector('[role="dialog"], [role="alertdialog"]') !== null
}

/**
 * The beta's welcome (specs/beta BT-06 to BT-11). The layout draws it only without its cookie.
 * It waits for the page to settle and never opens over another window, nor on /onboarding: then it
 * waits for the next page that loads without them, without writing the cookie.
 */
export function BetaWelcome({ version, texts }: { version: string; texts: BetaWelcomeTexts }) {
  const pathname = usePathname()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (show || pathname.startsWith('/onboarding')) return
    // A moment after the page: an account modal opened from the URL is already there.
    const timer = window.setTimeout(() => {
      if (!anotherWindowOpen()) setShow(true)
    }, 600)
    return () => window.clearTimeout(timer)
  }, [pathname, show])

  return show ? <BetaWelcomeDialog version={version} texts={texts} /> : null
}
