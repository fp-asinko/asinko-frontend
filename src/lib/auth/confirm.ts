import { z } from 'zod'
import { parseLanding, type Landing } from './landing'
import { safeNext } from './next'

/**
 * The confirmation link of a new account (specs/launch-0104 design.md § 3). As the recovery link,
 * /auth/confirm keeps its token in this cookie and sends to the page without it: the token is only
 * spent when the person taps Continue, so a mail scanner that opens the link first does not spend
 * it.
 */
export const CONFIRM_COOKIE = 'asinko-confirm'

/** As long as Supabase keeps the link alive. */
export const CONFIRM_MAX_AGE = 60 * 60

/**
 * Supabase's token hash (letters, digits, `-` and `_`), and the simulated one's, which carries the
 * email (`mock-confirm:ana@asinko.dev`, design.md § 3.4). Nothing that could break out of a cookie
 * or a JSON body.
 */
const tokenHashSchema = z.string().regex(/^[\w.:@+-]{8,320}$/)

/** The token of a link from the email, or null when the link is not one. */
export function confirmToken(params: URLSearchParams): string | null {
  if (params.get('type') !== 'signup') return null
  const parsed = tokenHashSchema.safeParse(params.get('token_hash'))
  return parsed.success ? parsed.data : null
}

/**
 * What the cookie keeps: the token, and where the welcome step goes once it is spent, so Continue
 * needs nothing from the page.
 */
export type KeptConfirm = { token: string; next: string; landing: Landing }

const keptSchema = z.object({ token: tokenHashSchema, next: z.string(), landing: z.unknown() })

export function serializeConfirm(kept: KeptConfirm): string {
  return JSON.stringify(kept)
}

/** What the cookie keeps, checked again: the cookie also comes from the browser. */
export function keptConfirm(value: string | undefined): KeptConfirm | null {
  if (!value) return null
  let json: unknown
  try {
    json = JSON.parse(value)
  } catch {
    return null
  }
  const parsed = keptSchema.safeParse(json)
  if (!parsed.success) return null
  const { token, next, landing } = parsed.data
  return { token, next: safeNext(next), landing: parseLanding(landing) }
}

/**
 * Where the email's link goes back to (design.md § 3.2): Supabase adds the token after it. `next`
 * and `landing` say where the welcome step ends once confirmed (specs/signup-landing).
 */
export function confirmRedirect(origin: string, next: string, landing: Landing): string {
  const params = new URLSearchParams({ next: safeNext(next), landing })
  return `${origin}/auth/confirm?${params.toString()}`
}

/** The page the link goes back to and where the welcome step ends, from the link's query. */
export function confirmTarget(params: URLSearchParams): { next: string; landing: Landing } {
  return { next: safeNext(params.get('next')), landing: parseLanding(params.get('landing')) }
}
