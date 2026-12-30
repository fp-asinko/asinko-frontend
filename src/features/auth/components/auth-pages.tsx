import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { SocialLogins } from '@/components/organisms/auth-gate'
import { Link } from '@/i18n/navigation'
import { LoginPageForm, ResetPasswordPageForm, WelcomePageForm } from './page-forms'
import { LogOutButton } from './log-out-button'
import { googleLoginEnabled } from '@/lib/google-login'

function AuthCard({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 px-4 py-8 md:py-12">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-[1.375rem] leading-tight font-bold">{title}</h1>
        {intro && <p className="type-ui text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </div>
  )
}

/**
 * The login page (specs/auth AU-03): the modal's forms as a page, for direct links and when
 * there is no JavaScript to open the modal. `mode` switches between logging in, signing up and
 * asking for the email to choose a new password (specs/password-recovery PR-01).
 */
export async function LoginView({
  mode,
  next,
  hasNext = true,
  googleFailed,
}: {
  mode: 'login' | 'signup' | 'recover'
  next: string
  /** `next` came in the URL; without it a new account lands on its profile (specs/signup-landing). */
  hasNext?: boolean
  googleFailed: boolean
}) {
  const t = await getTranslations('authGate')
  const other = mode === 'login' ? 'signup' : 'login'
  // Switching forms keeps `next` only if it was asked for: the default one is not a pending page.
  const keep = hasNext ? { next } : {}

  if (mode === 'recover') {
    return (
      <AuthCard title={t('title.recover')} intro={t('recoverValue')}>
        <LoginPageForm mode="recover" next={next} hasNext={hasNext} />
        <Link
          href={{ pathname: '/login', query: keep }}
          className="mx-auto inline-flex min-h-6 items-center type-ui font-semibold text-foreground underline underline-offset-2"
        >
          {t('backToLogin')}
        </Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t(`title.${mode}`)}>
      {googleFailed && (
        <p role="alert" className="type-ui text-destructive">
          {(await getTranslations('auth.errors'))('google')}
        </p>
      )}
      <LoginPageForm mode={mode} next={next} hasNext={hasNext} />
      <p className="text-center type-ui text-muted-foreground">
        {t.rich(mode === 'login' ? 'switch.toSignup' : 'switch.toLogin', {
          link: (chunks) => (
            <Link
              href={{ pathname: '/login', query: { mode: other, ...keep } }}
              className="font-semibold text-foreground underline underline-offset-2"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
      {/* Without Google, no "or" with nothing after it (specs/launch-0104 LA-50). */}
      {googleLoginEnabled() && (
        <>
          <div className="flex items-center gap-3 type-meta text-muted-foreground">
            <span aria-hidden className="h-px flex-1 bg-border" />
            {t('or')}
            <span aria-hidden className="h-px flex-1 bg-border" />
          </div>
          <SocialLogins next={next} landing={hasNext ? 'page' : 'profile'} />
        </>
      )}
    </AuthCard>
  )
}

/** The welcome screen (specs/auth AU-11, AU-21), with the way out: logging out. */
export async function WelcomeView({
  next,
  hasNext = true,
  suggestion,
  suggestedName = null,
}: {
  next: string
  /** `next` came in the URL; without it the step ends on the new profile (specs/signup-landing). */
  hasNext?: boolean
  suggestion: string | null
  /** Google's name, for the display name (design.md § 16). */
  suggestedName?: string | null
}) {
  const t = await getTranslations('auth.welcome')
  return (
    <AuthCard title={t('title')} intro={t('intro')}>
      <WelcomePageForm
        next={next}
        hasNext={hasNext}
        suggestion={suggestion}
        suggestedName={suggestedName}
      />
      <LogOutButton />
    </AuthCard>
  )
}

/**
 * Choosing a new password from the email's link (specs/password-recovery PR-06, PR-08).
 * `hasLink`: /auth/reset left the link's cookie; without it, the page says it expired.
 */
export async function ResetPasswordView({ next, hasLink }: { next: string; hasLink: boolean }) {
  const t = await getTranslations('auth.reset')
  return (
    <AuthCard title={t('title')} intro={hasLink ? t('intro') : undefined}>
      <ResetPasswordPageForm next={next} hasLink={hasLink} />
    </AuthCard>
  )
}
