'use server'

import { redirect } from '@/i18n/navigation'
import { splitLocale } from '@/i18n/locale-path'
import { safeNext } from '@/lib/auth/next'
import { getViewer } from '@/lib/session'
import { markOnboardingDone } from '../lib/onboarding-api'

/**
 * Finish or Skip all (specs/onboarding OB-11), as the action of a form, so it works without
 * JavaScript. A public endpoint: `next` comes from the form, so it is checked (only a path of this
 * site, security.md § 5), and the session is checked here, its userId the only one sent. A failed
 * mark does not stop anyone: the client of the API already reported it, and what was joined and
 * followed on the way is saved (OB-12).
 */
export async function completeOnboarding(formData: FormData): Promise<void> {
  const next = safeNext(formData.get('next'), '/')
  const viewer = await getViewer()
  if (!viewer) {
    const { locale } = splitLocale(next)
    redirect({ href: { pathname: '/login', query: { next } }, locale })
    return
  }
  await markOnboardingDone(viewer.id)
  redirect(splitLocale(next))
}
