'use client'

import dynamic from 'next/dynamic'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

/** What the visitor was about to do: the modal says it (G-05) and auth comes back to it (G-09). */
export type GatedAction =
  | 'vote-post'
  | 'vote-poll'
  | 'post'
  | 'comment'
  | 'join'
  // "Notify me at launch" on the Season Tokens banner (specs/season-tokens-banner ST-08).
  | 'notify'
  | 'login'
  | 'signup'
  // "Complete your profile" opening the onboarding on a step (specs/onboarding OB-13 rev. 2).
  | 'onboarding'

/** The pending action and where to come back after logging in (a relative path, security.md). */
export type GateRequest = { action: GatedAction; next: string }

/**
 * What the modal shows: the invitation, one of the forms (specs/auth AU-01), the second step of
 * an account without a username (AU-11): its username, photo and terms, asking for the email
 * to choose a new password (specs/password-recovery PR-01), or choosing it from the email's link
 * (PR-06, design.md § 12), or the onboarding after the second step (specs/onboarding R2-1).
 */
export type GateView =
  | 'invite'
  | 'login'
  | 'signup'
  | 'profile'
  | 'recover'
  | 'reset'
  | 'onboarding'
  // Waiting for the email's link, and back from it (specs/launch-0104 LA-40, LA-42).
  | 'checkEmail'
  | 'confirm'

/**
 * Where the onboarding starts (specs/onboarding OB-13, OB3-19): the questions for a new account,
 * or the step the profile offers.
 */
export type OnboardingStart = 'questions' | 'groups' | 'people'

/**
 * Back from Google without a username, the page opens the second step (design.md § 12). Its value
 * says where that step ends: `profile`, or anything else for back here (specs/signup-landing SL-05).
 */
export const WELCOME_PARAM = 'welcome'

/** Back from the email's link, the page opens "Choose a new password" (password-recovery § 12). */
export const RESET_PARAM = 'reset'

/** Back from the confirmation email's link, "Confirm your email" (specs/launch-0104 LA-42). */
export const CONFIRM_PARAM = 'confirm'

type AuthGate = {
  signedIn: boolean
  /** Signed in, but still without a username (specs/auth AU-11). */
  needsProfile: boolean
  /**
   * The viewer's avatar, rendered on the server (FC-24: on their poll vote). A node, not a name:
   * the avatar code never reaches the browser (JS budget, seo.md).
   */
  viewerAvatar: ReactNode
  /** The viewer's username: a reply on its way already shows it (null without one). */
  viewerName: string | null
  /** true when there is a session; otherwise opens the modal for `action` and returns false. */
  requireAccount: (action: GatedAction) => boolean
  /** Opens the modal directly: the Log in and Sign up buttons. */
  openGate: (action: GatedAction) => void
  /** Logs out (specs/auth AU-14); the layout passes the Server Action. */
  logOut: () => Promise<unknown>
  /** Opens the onboarding in the modal, over this page (specs/onboarding OB-13 rev. 2). */
  openOnboarding: (step: OnboardingStart) => void
  /** The legal pages are published: the terms' links go to them (specs/launch-0104 LA-11). */
  legalPublished: boolean
  /**
   * The account's emails in this language, after the site changes to it (specs/launch-0104 LA-56):
   * the layout passes the Server Action. Never awaited.
   */
  saveLocale: (locale: string) => Promise<unknown>
}

// Without a provider (isolated component tests) everything behaves as signed in, like before.
const AuthGateContext = createContext<AuthGate>({
  signedIn: true,
  needsProfile: false,
  viewerAvatar: null,
  viewerName: null,
  requireAccount: () => true,
  openGate: () => {},
  logOut: async () => {},
  openOnboarding: () => {},
  legalPublished: false,
  saveLocale: async () => {},
})

/** For the forms inside the modal: which one, switching, closing and where to come back. */
export type GateDialog = {
  view: GateView
  setView: (view: GateView) => void
  next: string
  /** What opened it: where its welcome step ends depends on it (specs/signup-landing). */
  action: GatedAction
  close: () => void
  /** The onboarding's first step: the profile can open it on people (OB-13). */
  onboardingStart: OnboardingStart
  /**
   * What closing does while a view needs it (specs/onboarding D-09: closing the onboarding skips
   * it). Set by that view, null to close as usual; the handler calls `close` when it is done.
   */
  setCloseHandler: (handler: (() => void) | null) => void
}

const GateDialogContext = createContext<GateDialog | null>(null)

// Loaded the first time it opens (G-10): visitors who only read never download it.
const AuthGateDialog = dynamic(
  () => import('./auth-gate-dialog').then((mod) => mod.AuthGateDialog),
  {
    ssr: false,
  },
)

const viewFor = (action: GatedAction): GateView =>
  action === 'login' ? 'login' : action === 'signup' ? 'signup' : 'invite'

/**
 * Who can act (specs/guest-experience § 1, specs/auth § 8). The layout passes the account's state
 * from the session; the Server Actions still check it themselves (security.md § 5). For an account
 * without a username, the modal is its second step (AU-11), and it opens by itself back from Google.
 */
export function AuthGateProvider({
  signedIn,
  needsProfile = false,
  viewerAvatar = null,
  viewerName = null,
  forms = null,
  logOut = async () => {},
  legalPublished = false,
  saveLocale = async () => {},
  children,
}: {
  legalPublished?: boolean
  saveLocale?: (locale: string) => Promise<unknown>
  signedIn: boolean
  needsProfile?: boolean
  viewerAvatar?: ReactNode
  viewerName?: string | null
  /** The log in and sign up forms, from the auth feature: the modal shows them (AU-01). */
  forms?: ReactNode
  logOut?: () => Promise<unknown>
  children: ReactNode
}) {
  const [request, setRequest] = useState<GateRequest | null>(null)
  // Stays mounted after the first open, so closing can animate and reopening is instant.
  const [last, setLast] = useState<GateRequest | null>(null)
  const [view, setView] = useState<GateView>('invite')
  const [onboardingStart, setOnboardingStart] = useState<OnboardingStart>('questions')
  // A function in state is set with an updater, never called by React.
  const [closeHandler, setCloseHandlerState] = useState<(() => void) | null>(null)
  const setCloseHandler = useCallback(
    (handler: (() => void) | null) => setCloseHandlerState(() => handler),
    [],
  )

  const openGate = useCallback(
    (action: GatedAction) => {
      const next = `${window.location.pathname}${window.location.search}`
      const gate = { action, next }
      setView(needsProfile ? 'profile' : viewFor(action))
      // A new account's onboarding starts with the questions, whatever the profile opened before.
      setOnboardingStart('questions')
      setRequest(gate)
      setLast(gate)
    },
    [needsProfile],
  )

  const openOnboarding = useCallback((step: OnboardingStart) => {
    const gate: GateRequest = {
      action: 'onboarding',
      next: `${window.location.pathname}${window.location.search}`,
    }
    setOnboardingStart(step)
    setView('onboarding')
    setRequest(gate)
    setLast(gate)
  }, [])

  const value = useMemo<AuthGate>(
    () => ({
      signedIn,
      needsProfile,
      viewerAvatar: signedIn ? viewerAvatar : null,
      viewerName: signedIn ? viewerName : null,
      openGate,
      logOut,
      openOnboarding,
      legalPublished,
      saveLocale,
      requireAccount: (action) => {
        if (signedIn) return true
        openGate(action)
        return false
      },
    }),
    [
      signedIn,
      needsProfile,
      viewerAvatar,
      viewerName,
      openGate,
      logOut,
      openOnboarding,
      legalPublished,
      saveLocale,
    ],
  )

  // Back from Google without a username, the second step; back from the email's link, "Choose a
  // new password" (password-recovery § 12). Over the page the person was on, after its first
  // paint; the mark leaves the address at once, before any Server Action renders the page again.
  useEffect(() => {
    const url = new URL(window.location.href)
    const reset = url.searchParams.has(RESET_PARAM)
    const confirm = url.searchParams.has(CONFIRM_PARAM)
    const welcome = url.searchParams.get(WELCOME_PARAM)
    if (!reset && !confirm && !(needsProfile && welcome !== null)) return
    // Where the welcome step ends (specs/signup-landing SL-05): `profile` opens it as Sign up does,
    // anything else as an action, back here. The email's link too: it names the page it was asked on.
    const link = reset || confirm
    const action: GatedAction = !link && welcome === 'profile' ? 'signup' : 'post'
    const frame = requestAnimationFrame(() => {
      url.searchParams.delete(RESET_PARAM)
      url.searchParams.delete(CONFIRM_PARAM)
      url.searchParams.delete(WELCOME_PARAM)
      // null, as Next's guide: its router takes the new address, and a refresh does not bring the
      // mark back (it did with its own state, specs/signup-landing SL-05).
      window.history.replaceState(null, '', url)
      openGate(action)
      if (reset) setView('reset')
      else if (confirm) setView('confirm')
    })
    return () => cancelAnimationFrame(frame)
  }, [needsProfile, openGate])

  const close = useCallback(() => {
    setCloseHandlerState(null)
    setRequest(null)
  }, [])
  // Esc, the backdrop or ×: the view's handler when it has one (D-09).
  const requestClose = useCallback(() => (closeHandler ?? close)(), [closeHandler, close])
  const dialog = useMemo<GateDialog | null>(() => {
    if (!last) return null
    const { next, action } = request ?? last
    return { view, setView, next, action, close, onboardingStart, setCloseHandler }
  }, [last, request, view, close, onboardingStart, setCloseHandler])

  return (
    <AuthGateContext.Provider value={value}>
      {children}
      {last && dialog && (
        <GateDialogContext.Provider value={dialog}>
          <AuthGateDialog
            request={request ?? last}
            view={view}
            open={request !== null}
            onClose={requestClose}
            onViewChange={setView}
            forms={forms}
          />
        </GateDialogContext.Provider>
      )}
    </AuthGateContext.Provider>
  )
}

export function useAuthGate(): AuthGate {
  return useContext(AuthGateContext)
}

/** Inside the modal only; null elsewhere. */
export function useGateDialog(): GateDialog | null {
  return useContext(GateDialogContext)
}
