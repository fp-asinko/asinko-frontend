'use client'

import dynamic from 'next/dynamic'
import { arriving } from '@/components/molecules/arriving'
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
// The email confirmation's views, in the recovery's chunk (specs/launch-0104 design.md § 3.3).
const CheckEmail = dynamic(
  () => import('./recovery-step').then((mod) => arriving(mod.CheckEmail)),
  { ssr: false, loading: () => <FormSkeleton fields={1} /> },
)
const ConfirmEmailStep = dynamic(
  () => import('./recovery-step').then((mod) => arriving(mod.ConfirmEmailStep)),
  { ssr: false, loading: () => <FormSkeleton fields={1} /> },
)
// In the wide modal, as the onboarding's first step (specs/onboarding R3-12): its frame meanwhile.
const ProfileForm = dynamic(
  () => import('./profile-form').then((mod) => arriving(mod.ProfileForm)),
  {
    ssr: false,
    loading: () => <FormSkeleton fields={2} wide />,
  },
)
// Same import as the profile's form: one chunk for both (specs/onboarding R2-5). While it arrives
// (opened from the profile), the modal names itself (auth-gate-dialog). The forms' skeleton, not
// the step's: this module loads on every page, and the step's cost 0.1 KB more on each, with the
// profile at 243.0 (JS budget, seo.md). Nothing from the dialog here either: it is deferred.
const OnboardingDialog = dynamic(
  () => import('./profile-form').then((mod) => arriving(mod.OnboardingDialog)),
  { ssr: false, loading: () => <FormSkeleton fields={2} wide /> },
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
  // From the step just done; the layout's (from the session) when back from Google.
  const [suggested, setSuggested] = useState<string | null>(null)
  // The username just created, for where the onboarding ends.
  const [created, setCreated] = useState<string | null>(null)
  // What the log in form had in its email, for the recovery form (password-recovery PR-02).
  const [email, setEmail] = useState('')
  // Where the confirmation link went (specs/launch-0104 LA-40), and whether to send it from here:
  // a login before confirming (LA-44).
  const [unconfirmed, setUnconfirmed] = useState<{ email: string; sendNow: boolean } | null>(null)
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
    // Then the onboarding, in this same modal (specs/onboarding OB-01 rev. 2).
    const finish = (username: string) => {
      setCreated(username)
      dialog.setView('onboarding')
    }
    return (
      <ProfileForm
        suggestion={suggested ?? suggestion}
        suggestedName={suggestedName}
        onDone={finish}
        inModal
      />
    )
  }
  if (dialog.view === 'onboarding') {
    // Ended or closed (R2-4): the new profile when nothing was pending (specs/signup-landing
    // SL-01, SL-02); otherwise this page, rendered again with what was joined and followed, to
    // finish the action (SL-03) or, from "Complete your profile", to update its card (OB-13).
    // The profile's path is written here: an import would add its chunk to the modal's list on
    // every page (JS budget, seo.md).
    const toProfile = created && (dialog.action === 'login' || dialog.action === 'signup')
    return (
      <OnboardingDialog
        start={dialog.onboardingStart}
        onDone={() => {
          if (toProfile) router.push(`/user/${encodeURIComponent(created)}`)
          else router.refresh()
          dialog.close()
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
  // As Google's way back (auth-gate-dialog): the new profile when nothing was pending.
  const landing = dialog.action === 'login' || dialog.action === 'signup' ? 'profile' : 'page'
  if (dialog.view === 'checkEmail' && unconfirmed) {
    return (
      <CheckEmail
        key={unconfirmed.email}
        email={unconfirmed.email}
        sendNow={unconfirmed.sendNow}
        next={dialog.next}
        landing={landing}
        onUseAnother={() => dialog.setView('signup')}
      />
    )
  }
  if (dialog.view === 'confirm') {
    return (
      <ConfirmEmailStep
        next={dialog.next}
        landing={landing}
        onLogIn={() => dialog.setView('login')}
      />
    )
  }
  if (dialog.view === 'signup') {
    return (
      <SignUpForm
        onDone={done}
        next={dialog.next}
        landing={landing}
        onCheckEmail={(sentTo) => {
          setUnconfirmed({ email: sentTo, sendNow: false })
          dialog.setView('checkEmail')
        }}
        focusFirst={switched}
      />
    )
  }
  return (
    <LogInForm
      onDone={done}
      focusFirst={switched}
      onForgot={(written) => {
        setEmail(written)
        dialog.setView('recover')
      }}
      onUnconfirmed={(written) => {
        setUnconfirmed({ email: written, sendNow: true })
        dialog.setView('checkEmail')
      }}
    />
  )
}
