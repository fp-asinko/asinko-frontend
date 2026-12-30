'use client'

import dynamic from 'next/dynamic'
import { arriving } from '@/components/molecules/arriving'
import { useLocale } from 'next-intl'
import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { communityPath } from '@/lib/communities/paths'
import { FormSkeleton } from './form-skeleton'
import { rememberedEmail, rememberEmail } from '../lib/recover-email'

// After the page, with a skeleton in their place: they bring zod (seo.md § Zod, AU-19).
const LogInForm = dynamic(() => import('./log-in-form').then((mod) => arriving(mod.LogInForm)), {
  ssr: false,
  loading: () => <FormSkeleton fields={2} />,
})
const SignUpForm = dynamic(() => import('./sign-up-form').then((mod) => arriving(mod.SignUpForm)), {
  ssr: false,
  loading: () => <FormSkeleton fields={2} />,
})
// The two recovery forms in one deferred module, the same the account modal loads: every deferred
// module costs on every route (seo.md, password-recovery § 12).
const RecoveryStep = dynamic(
  () => import('./recovery-step').then((mod) => arriving(mod.RecoveryStep)),
  { ssr: false, loading: () => <FormSkeleton fields={1} /> },
)
// "Check your email", in the same chunk (specs/launch-0104 design.md § 3.3).
const CheckEmail = dynamic(
  () => import('./recovery-step').then((mod) => arriving(mod.CheckEmail)),
  { ssr: false, loading: () => <FormSkeleton fields={1} /> },
)
const ProfileForm = dynamic(
  () => import('./profile-form').then((mod) => arriving(mod.ProfileForm)),
  {
    ssr: false,
    loading: () => <FormSkeleton fields={2} />,
  },
)

/**
 * `next` is a path of this site, with its locale (safeNext on the server): a full navigation, so
 * the page comes with the session from the start.
 */
function goTo(next: string) {
  window.location.assign(next)
}

/**
 * The forms of the login page (specs/auth AU-03): back to `next` when done. `recover` asks for
 * the email to choose a new password (specs/password-recovery PR-01), with the one written.
 */
export function LoginPageForm({
  mode,
  next,
  hasNext = true,
}: {
  mode: 'login' | 'signup' | 'recover'
  next: string
  /** `next` came in the URL (specs/signup-landing): the welcome step gets it only then. */
  hasNext?: boolean
}) {
  const router = useRouter()
  // Once off the mode the page loaded with, each form replaces another one (focus on its first
  // field), back to log in too.
  const [loaded] = useState(mode)
  const [switched, setSwitched] = useState(false)
  if (!switched && mode !== loaded) setSwitched(true)
  // Where the confirmation link went (specs/launch-0104 LA-40), sent from here after a login (LA-44).
  const [unconfirmed, setUnconfirmed] = useState<{ email: string; sendNow: boolean } | null>(null)
  const landing = hasNext ? 'page' : 'profile'
  function done({ needsProfile }: { needsProfile: boolean }) {
    if (needsProfile) router.replace({ pathname: '/welcome', query: hasNext ? { next } : {} })
    else goTo(next)
  }
  if (mode === 'recover') {
    return (
      <RecoveryStep
        step="recover"
        defaultEmail={rememberedEmail()}
        next={next}
        focusFirst={switched}
      />
    )
  }
  if (unconfirmed) {
    return (
      <CheckEmail
        key={unconfirmed.email}
        email={unconfirmed.email}
        sendNow={unconfirmed.sendNow}
        next={next}
        landing={landing}
        onUseAnother={() => {
          setUnconfirmed(null)
          router.replace({ pathname: '/login', query: { mode: 'signup', next } })
        }}
      />
    )
  }
  if (mode === 'signup') {
    return (
      <SignUpForm
        onDone={done}
        next={next}
        landing={landing}
        onCheckEmail={(email) => setUnconfirmed({ email, sendNow: false })}
        focusFirst={switched}
      />
    )
  }
  return (
    <LogInForm
      onDone={done}
      focusFirst={switched}
      onUnconfirmed={(email) => setUnconfirmed({ email, sendNow: true })}
      onForgot={(email) => {
        rememberEmail(email)
        router.replace({ pathname: '/login', query: { mode: 'recover', next } })
      }}
    />
  )
}

/** Choosing the new password, from the email's link (specs/password-recovery PR-06). */
export function ResetPasswordPageForm({ next, hasLink }: { next: string; hasLink: boolean }) {
  return <RecoveryStep step="reset" next={next} hasLink={hasLink} />
}

/**
 * Choosing the username (specs/auth AU-11), then the onboarding (specs/onboarding OB-01), which
 * ends in `next`, or in the new profile when none was asked for (specs/signup-landing SL-01).
 */
export function WelcomePageForm({
  next,
  hasNext = true,
  suggestion,
  suggestedName = null,
}: {
  next: string
  hasNext?: boolean
  suggestion: string | null
  suggestedName?: string | null
}) {
  const locale = useLocale()
  return (
    <ProfileForm
      suggestion={suggestion}
      suggestedName={suggestedName}
      onDone={(username) => {
        const destination = hasNext ? next : `/${locale}${communityPath('user', username)}`
        // Then the onboarding, which ends there (specs/onboarding OB-01).
        goTo(`/${locale}/onboarding?next=${encodeURIComponent(destination)}`)
      }}
    />
  )
}
