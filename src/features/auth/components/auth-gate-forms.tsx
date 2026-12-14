'use client'

import dynamic from 'next/dynamic'
import { arriving } from '@/components/molecules/arriving'
import { useLocale } from 'next-intl'
import { useState } from 'react'
import { useGateDialog } from '@/components/organisms/auth-gate'
import { useRouter } from '@/i18n/navigation'
import { FormSkeleton } from './form-skeleton'

// Loaded when the modal shows them: they bring zod to the browser (seo.md § Zod, AU-19).
const LogInForm = dynamic(() => import('./log-in-form').then((mod) => arriving(mod.LogInForm)), {
  ssr: false,
  loading: () => <FormSkeleton fields={2} />,
})
const SignUpForm = dynamic(() => import('./sign-up-form').then((mod) => arriving(mod.SignUpForm)), {
  ssr: false,
  loading: () => <FormSkeleton fields={2} />,
})
// Asking for the email and choosing the new password, in one deferred chunk (password-recovery § 12).
const RecoveryStep = dynamic(
  () => import('./recovery-step').then((mod) => arriving(mod.RecoveryStep)),
  { ssr: false, loading: () => <FormSkeleton fields={1} /> },
)
const ProfileForm = dynamic(
  () => import('./profile-form').then((mod) => arriving(mod.ProfileForm)),
  {
    ssr: false,
    loading: () => <FormSkeleton fields={2} />,
  },
)
// Same import as the profile's form: one chunk for both (specs/onboarding R2-5).
const OnboardingDialog = dynamic(
  () => import('./profile-form').then((mod) => arriving(mod.OnboardingDialog)),
  { ssr: false, loading: () => <FormSkeleton fields={2} /> },
)

/**
 * The forms of the account modal (specs/auth AU-01, AU-02, AU-07, AU-11): the layout gives them
 * to the modal, which knows nothing of features. Creating the account (or logging in to one
 * without a username) goes on to the second step in the same modal: the username, already
 * suggested, the photo and the terms (design.md § 12). Done, the modal closes over the page,
 * rendered again with the session.
 */
export function AuthGateForms({
  suggestion = null,
  suggestedName = null,
  hasRecoveryLink = false,
}: {
  suggestion?: string | null
  /** Google's name, for the display name (design.md § 16). */
  suggestedName?: string | null
  /** The email's link left its cookie (password-recovery PR-08): without it, the form says so. */
  hasRecoveryLink?: boolean
}) {
  const dialog = useGateDialog()
  const router = useRouter()
  const locale = useLocale()
  // From the step just done; the layout's (from the session) when back from Google.
  const [suggested, setSuggested] = useState<string | null>(null)
  // What the log in form had in its email, for the recovery form (password-recovery PR-02).
  const [email, setEmail] = useState('')
  // Once the modal moved off the view it opened with, each form replaces another one: its first
  // field takes the focus (back to log in, too).
  const [opened] = useState(dialog?.view)
  const [switched, setSwitched] = useState(false)
  if (!switched && dialog && dialog.view !== opened) setSwitched(true)
  if (!dialog) return null

  function done(result: { needsProfile: boolean; suggestion?: string | null }) {
    if (!result.needsProfile) {
      dialog?.close()
      return
    }
    setSuggested(result.suggestion ?? null)
    dialog?.setView('profile')
  }

  if (dialog.view === 'profile') {
    // Then the onboarding (specs/onboarding OB-01), which ends in the new profile when nothing was
    // pending (specs/signup-landing SL-01, SL-02), or in this page to finish the action (SL-03).
    // Then the modal goes.
    const finish = (username: string) => {
      // Nothing pending when it opened as Log in or Sign up. Written here, the onboarding's and the
      // profile's paths: an import would add its chunk to the modal's list on every page (JS
      // budget, seo.md).
      const destination =
        dialog.action === 'login' || dialog.action === 'signup'
          ? `/${locale}/user/${encodeURIComponent(username)}`
          : dialog.next
      router.push(`/onboarding?next=${encodeURIComponent(destination)}`)
      dialog.close()
    }
    return (
      <ProfileForm
        suggestion={suggested ?? suggestion}
        suggestedName={suggestedName}
        onDone={finish}
      />
    )
  }
  if (dialog.view === 'onboarding') {
    // Ended, the page renders again with what was joined and followed (R2-4).
    return (
      <OnboardingDialog
        start={dialog.onboardingStart}
        onDone={() => {
          dialog.close()
          router.refresh()
        }}
      />
    )
  }
  if (dialog.view === 'reset') {
    // Saved: the page is already rendered with the session, and the modal goes; an account without
    // a username goes on to its second step here (PR-07, PR-10). A new link starts over (PR-08).
    return (
      <RecoveryStep
        step="reset"
        next={dialog.next}
        hasLink={hasRecoveryLink}
        onDone={done}
        onRequestNew={() => {
          setEmail('')
          dialog.setView('recover')
        }}
      />
    )
  }
  if (dialog.view === 'recover') {
    return (
      <RecoveryStep step="recover" defaultEmail={email} next={dialog.next} focusFirst={switched} />
    )
  }
  if (dialog.view === 'signup') return <SignUpForm onDone={done} focusFirst={switched} />
  return (
    <LogInForm
      onDone={done}
      focusFirst={switched}
      onForgot={(written) => {
        setEmail(written)
        dialog.setView('recover')
      }}
    />
  )
}
