'use client'

import { useLocale, useTranslations } from 'next-intl'
import { GoogleMark } from '@/components/ui/brand-marks'
import { usePathname } from '@/i18n/navigation'
import type { Landing } from '@/lib/auth/landing'
import { googleLoginEnabled } from '@/lib/google-login'

const PILL =
  'flex h-11 w-full tap items-center justify-center gap-2.5 rounded-full border bg-background type-ui font-semibold hover:bg-muted'

/**
 * Google (specs/auth AU-10): a plain link to our Route Handler, so it works without JavaScript and
 * comes back to `next` (this page by default). Reddit left (AU-12): the backend cannot make an
 * account without an email (specs/backend-answer-1223 BA-15). Shared by the modal, the login page and the Join card. `landing` travels with Google
 * to the welcome step of a new account (specs/signup-landing SL-05). Nothing while Google is
 * turned off (specs/launch-0104 LA-50): the places that show it need no change.
 */
export function SocialLogins({ next, landing }: { next?: string; landing: Landing }) {
  const t = useTranslations('authGate')
  const locale = useLocale()
  const pathname = usePathname()
  const back = next ?? `/${locale}${pathname === '/' ? '' : pathname}`
  const google = t('continueWith', { provider: 'Google' })
  if (!googleLoginEnabled()) return null

  return (
    <div className="flex flex-col gap-2">
      {/* A Route Handler, not a page: a plain anchor, not the localized Link. */}
      <a href={`/auth/google?next=${encodeURIComponent(back)}&landing=${landing}`} className={PILL}>
        <GoogleMark className="size-4.5 shrink-0" />
        {google}
      </a>
    </div>
  )
}
