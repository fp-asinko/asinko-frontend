import { z } from 'zod'

/**
 * Supabase Auth over REST, from the server only (specs/auth design.md § 1, § 2): the browser never
 * talks to Supabase and never sees a token. Every answer is validated, and Supabase's messages
 * never reach the UI: they become a reason the UI translates.
 */

/** What a successful sign in, sign up, refresh or code exchange gives. */
export type AuthTokens = {
  accessToken: string
  refreshToken: string
  /** Seconds. */
  expiresIn: number
  userId: string
  /** To suggest a username to a new account (specs/auth design.md § 11). */
  email: string | null
  /** The provider's name (Google), the new account's display name (design.md § 16). */
  name?: string | null
  /**
   * The language its emails go out in (`user_metadata.locale`, specs/launch-0104 § 5): null when
   * the account has none yet, or Supabase sent something else.
   */
  locale?: AccountLocale | null
}

/** The values Supabase's email templates read (specs/launch-0104 LA-55): exact, no region. */
export const ACCOUNT_LOCALES = ['en', 'es', 'pt'] as const
export type AccountLocale = (typeof ACCOUNT_LOCALES)[number]

export type AuthFailure =
  | 'credentials'
  | 'emailTaken'
  | 'weakPassword'
  | 'invalidEmail'
  | 'rateLimited'
  | 'unavailable'
  /** A refresh token, a code or a recovery link Supabase refused: the session is over. */
  | 'expired'
  /** The new password is the one the account already had (specs/password-recovery PR-09). */
  | 'samePassword'
  /** Signing in before opening the confirmation email (specs/launch-0104 LA-43). */
  | 'emailNotConfirmed'

export type AuthResult = { ok: true; tokens: AuthTokens } | { ok: false; reason: AuthFailure }

/** An answer without tokens: asking for the recovery email, or saving a new password. */
export type AuthDone = { ok: true } | { ok: false; reason: AuthFailure }

/**
 * Signing up: signed in, or, with email confirmation on in the project (production), the account
 * waits for its link (specs/launch-0104 § 3.2).
 */
export type SignUpResult = AuthResult | { ok: true; confirm: true }

const tokensSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  user: z.object({
    id: z.uuid(),
    email: z.string().nullish(),
    // Google's name: `full_name`, or `name`; the emails' language, `locale`.
    user_metadata: z
      .object({
        full_name: z.unknown(),
        name: z.unknown(),
        locale: z.unknown(),
      })
      .partial()
      .nullish()
      .catch(null),
  }),
})

/** Supabase's error body: only the code is read, never the message. */
const errorSchema = z.object({ error_code: z.string().optional(), code: z.unknown().optional() })

/** The provider's name, trimmed, when it is text (Google's `full_name`, or `name`). */
function nameOf(metadata: { full_name?: unknown; name?: unknown } | null | undefined) {
  const name = metadata?.full_name ?? metadata?.name
  return typeof name === 'string' && name.trim() ? name.trim() : null
}

/** The account's language, when it is one the templates know (LA-55). */
function localeOf(metadata: { locale?: unknown } | null | undefined): AccountLocale | null {
  const locale = metadata?.locale
  return ACCOUNT_LOCALES.find((each) => each === locale) ?? null
}

/**
 * A sign up waiting for its confirmation: Supabase answers with the user and no tokens. Only its id
 * is checked, as the sign that it is the user and not an error.
 */
const pendingUserSchema = z.object({ id: z.uuid() })

const EMAIL_TAKEN = new Set(['user_already_exists', 'email_exists'])

export type SupabaseAuthOptions = {
  url: string
  anonKey: string
  fetch?: typeof fetch
  timeoutMs: number
  /**
   * Where Google sends back to: in a test without Supabase (API_MOCKS=true), straight to our own
   * callback with a test code (specs/auth design.md § 9).
   */
  authorizeUrl?: (input: { redirectTo: string; codeChallenge: string }) => string
}

/** GET /auth/v1/user: only the email is read. */
const emailSchema = z.object({ email: z.email() })

export function createSupabaseAuth({
  url,
  anonKey,
  fetch: fetchImpl = fetch,
  timeoutMs,
  authorizeUrl,
}: SupabaseAuthOptions) {
  async function call(
    path: string,
    body: unknown,
    accessToken?: string,
    method: 'GET' | 'POST' | 'PUT' = 'POST',
  ): Promise<{ status: number; json: unknown } | null> {
    try {
      const response = await fetchImpl(new URL(`/auth/v1/${path}`, url), {
        method,
        headers: {
          apikey: anonKey,
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: method === 'GET' ? undefined : JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      })
      const json: unknown = await response.json().catch(() => null)
      return { status: response.status, json }
    } catch {
      return null
    }
  }

  /** Supabase's refusal as a reason; `refused` for a 4xx without a code we know. */
  function failure(status: number, json: unknown, refused: AuthFailure): AuthFailure {
    if (status === 429) return 'rateLimited'
    if (status >= 500) return 'unavailable'
    const code = errorSchema.safeParse(json).data?.error_code
    if (code && EMAIL_TAKEN.has(code)) return 'emailTaken'
    if (code === 'weak_password') return 'weakPassword'
    if (code === 'same_password') return 'samePassword'
    if (code === 'email_address_invalid') return 'invalidEmail'
    if (code === 'email_not_confirmed') return 'emailNotConfirmed'
    if (status === 400 || status === 401 || status === 403 || status === 422) return refused
    return 'unavailable'
  }

  async function done(
    path: string,
    body: unknown,
    refused: AuthFailure,
    accessToken?: string,
    method?: 'POST' | 'PUT',
  ): Promise<AuthDone> {
    const answer = await call(path, body, accessToken, method)
    if (!answer) return { ok: false, reason: 'unavailable' }
    if (answer.status >= 200 && answer.status < 300) return { ok: true }
    return { ok: false, reason: failure(answer.status, answer.json, refused) }
  }

  type Answer = { status: number; json: unknown }

  /** The tokens of an answer: asked here, or one already asked (`signUp` reads it first). */
  async function tokens(
    path: string,
    body: unknown,
    refused: AuthFailure,
    asked?: Answer,
  ): Promise<AuthResult> {
    const answer = asked ?? (await call(path, body))
    if (!answer) return { ok: false, reason: 'unavailable' }
    const { status, json } = answer
    if (status >= 200 && status < 300) {
      const parsed = tokensSchema.safeParse(json)
      if (!parsed.success) return { ok: false, reason: 'unavailable' }
      const { access_token, refresh_token, expires_in, user } = parsed.data
      return {
        ok: true,
        tokens: {
          accessToken: access_token,
          refreshToken: refresh_token,
          expiresIn: expires_in,
          userId: user.id,
          email: user.email ?? null,
          name: nameOf(user.user_metadata),
          locale: localeOf(user.user_metadata),
        },
      }
    }
    return { ok: false, reason: failure(status, json, refused) }
  }

  /** `redirect_to`, when there is one, in the query: where Supabase's email link goes back to. */
  const withRedirect = (path: string, redirectTo?: string) =>
    redirectTo ? `${path}?redirect_to=${encodeURIComponent(redirectTo)}` : path

  return {
    signInWithPassword: (email: string, password: string) =>
      tokens('token?grant_type=password', { email, password }, 'credentials'),

    /**
     * Creates the account with its language (LA-55). With email confirmation off (development,
     * the mocks) it comes back signed in; on (production), it waits for the link, which goes back
     * to `redirectTo` (specs/launch-0104 § 3.2). An email that already has an account answers the
     * same as a new one: Supabase does not tell them apart, and neither do we.
     */
    signUp: async (
      email: string,
      password: string,
      options: { locale?: AccountLocale; redirectTo?: string } = {},
    ): Promise<SignUpResult> => {
      const body = { email, password, ...(options.locale && { data: { locale: options.locale } }) }
      const answer = await call(withRedirect('signup', options.redirectTo), body)
      if (!answer) return { ok: false, reason: 'unavailable' }
      const { status, json } = answer
      if (status >= 200 && status < 300 && !tokensSchema.safeParse(json).success) {
        return pendingUserSchema.safeParse(json).success
          ? { ok: true, confirm: true }
          : { ok: false, reason: 'unavailable' }
      }
      return tokens(withRedirect('signup', options.redirectTo), body, 'credentials', answer)
    },

    /** The confirmation link's token for a session (§ 3.3): spent once used. */
    verifySignup: (tokenHash: string) =>
      tokens('verify', { type: 'signup', token_hash: tokenHash }, 'expired'),

    /**
     * Sends the confirmation email again (LA-40, LA-44). As `recover`, a refusal for the email
     * itself is never said: it would tell whether it has an account.
     */
    resendConfirmation: async (email: string, redirectTo: string): Promise<AuthDone> => {
      const result = await done(
        withRedirect('resend', redirectTo),
        { type: 'signup', email },
        'credentials',
      )
      return result.ok || result.reason === 'rateLimited' || result.reason === 'unavailable'
        ? result
        : { ok: true }
    },

    /** The language of the account's emails (LA-56, LA-57): merged into its metadata. */
    updateLocale: (accessToken: string, locale: AccountLocale) =>
      done('user', { data: { locale } }, 'expired', accessToken, 'PUT'),

    refresh: (refreshToken: string) =>
      tokens('token?grant_type=refresh_token', { refresh_token: refreshToken }, 'expired'),

    /** Google's way back (PKCE): the code and the verifier kept while the person was away. */
    exchangeCode: (code: string, codeVerifier: string) =>
      tokens('token?grant_type=pkce', { auth_code: code, code_verifier: codeVerifier }, 'expired'),

    /** Revokes the refresh token. Best effort: logging out never waits on it to fail. */
    signOut: async (accessToken: string): Promise<void> => {
      await call('logout', {}, accessToken)
    },

    /**
     * Sends the email to choose a new password (specs/password-recovery design.md § 2). Supabase
     * answers the same with or without an account (PR-12): only a 429 or an outage fail.
     */
    recover: async (email: string, redirectTo: string): Promise<AuthDone> => {
      const result = await done(
        `recover?redirect_to=${encodeURIComponent(redirectTo)}`,
        { email },
        'credentials',
      )
      // A refusal for the email itself would tell whether it has an account: never said.
      return result.ok || result.reason === 'rateLimited' || result.reason === 'unavailable'
        ? result
        : { ok: true }
    },

    /** The recovery link's token for a session (design.md § 1): spent once used. */
    verifyRecovery: (tokenHash: string) =>
      tokens('verify', { type: 'recovery', token_hash: tokenHash }, 'expired'),

    /** The new password of the account the access token belongs to (PR-09). */
    updatePassword: (accessToken: string, password: string) =>
      done('user', { password }, 'expired', accessToken, 'PUT'),

    /** Closes every other session of the account (PR-18). Best effort, as signOut. */
    signOutOthers: (accessToken: string) => done('logout?scope=others', {}, 'expired', accessToken),

    /**
     * The account's email (specs/profile-menu PM-09): it is not in the session cookie. null when
     * Supabase does not answer or the token is no longer valid.
     */
    email: async (accessToken: string): Promise<string | null> => {
      const result = await call('user', null, accessToken, 'GET')
      if (!result || result.status !== 200) return null
      return emailSchema.safeParse(result.json).data?.email ?? null
    },

    /** Where to send the person to sign in with Google. */
    googleUrl: (redirectTo: string, codeChallenge: string): string => {
      if (authorizeUrl) return authorizeUrl({ redirectTo, codeChallenge })
      const target = new URL('/auth/v1/authorize', url)
      target.searchParams.set('provider', 'google')
      target.searchParams.set('redirect_to', redirectTo)
      target.searchParams.set('code_challenge', codeChallenge)
      target.searchParams.set('code_challenge_method', 's256')
      return target.toString()
    },
  }
}

export type SupabaseAuth = ReturnType<typeof createSupabaseAuth>
