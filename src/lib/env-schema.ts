import { z } from 'zod'

// Environment variable schema (specs/foundation/design.md §6). Pure: no access to process.env,
// so it can be tested in isolation. src/env.ts applies it.

export const serverEnvSchema = {
  // APP_ENV (not NODE_ENV): preview deploys also run with NODE_ENV=production.
  APP_ENV: z.enum(['development', 'preview', 'production']),
  API_BASE_URL: z.url(),
  // false: no mocks · missing: only routes the backend lacks · true: every route (CI, no backend).
  API_MOCKS: z
    .enum(['true', 'false', 'missing'])
    .default('false')
    .transform((value) => (({ true: 'all', false: 'off', missing: 'missing' }) as const)[value]),
  /**
   * How long the API client waits for a request, in ms. 10 s by default (api-integration.md);
   * raise it only in development against a slow backend (a far database), never to hide a slow
   * production API.
   */
  API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(10_000),
  SENTRY_DSN: z.url().optional(),
  /**
   * Supabase Auth (specs/auth): the project asinko-app uses, and its public (anon) key. Server-only:
   * the browser never talks to Supabase. Required in production (refineEnv, AU-20); never the
   * service_role key.
   */
  SUPABASE_URL: z.url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  /**
   * Shared secret with asinko-app (P-063, specs/rate-limit-ip): proves a request comes from this
   * front, so the backend trusts X-Asinko-Client-IP. Server-only. Required in production (refineEnv,
   * RL-05); at least 32 characters, as the backend's.
   */
  API_FRONT_KEY: z.string().min(32).optional(),
  /**
   * The investor quiz (specs/investor-quiz Q5): `true` or `false`. Without a value, on in
   * development and preview and off in production, until the PO and legal approve the content.
   * Read by src/lib/quiz-flag.ts.
   */
  QUIZ_ENABLED: z.enum(['true', 'false']).optional(),
  /**
   * The day the legal pages were published (specs/launch-0104 LA-05, LA-06), as YYYY-MM-DD.
   * Without it, a 404 in production and a preview elsewhere; with it, published, and the texts say
   * that date. Read by src/features/legal/lib/legal-published.ts.
   */
  LEGAL_PUBLISHED_ON: z.iso.date().optional(),
  /**
   * Resend's API key (specs/beta BT-20, BT-21): the bug reports are emailed from this server.
   * Server-only, never NEXT_PUBLIC_. Required in production (refineEnv); without it elsewhere, the
   * email is simulated and nothing is sent.
   */
  RESEND_API_KEY: z.string().min(1).optional(),
  /** Who the bug reports come from: an address of a domain verified in Resend (specs/beta Q3). */
  BUG_REPORT_FROM: z.string().min(3).default('Asinko beta <dev@asinko.com>'),
}

// Set by Next.js; shared by server and client.
export const sharedEnvSchema = {
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Set by Next.js in instrumentation (nodejs | edge); absent elsewhere.
  NEXT_RUNTIME: z.enum(['nodejs', 'edge']).optional(),
}

export const clientEnvSchema = {
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),
  /**
   * "Continue with Google" (specs/launch-0104 LA-50 to LA-52): `on` by default, `off` hides it and
   * /auth/google is a 404. Public: the button lives in Client Components (src/env.client.ts). A
   * change needs a new deploy, as every NEXT_PUBLIC_* one.
   */
  NEXT_PUBLIC_GOOGLE_LOGIN: z.enum(['on', 'off']).default('on'),
}

export const MOCKS_IN_PRODUCTION_ERROR = 'API_MOCKS must be false when APP_ENV is production'
export const SUPABASE_REQUIRED_ERROR =
  'SUPABASE_URL and SUPABASE_ANON_KEY are required when APP_ENV is production'

export const FRONT_KEY_REQUIRED_ERROR = 'API_FRONT_KEY is required when APP_ENV is production'

export const RESEND_REQUIRED_ERROR = 'RESEND_API_KEY is required when APP_ENV is production'

export type MocksMode = 'off' | 'missing' | 'all'

/** Cross-variable rules. On the client only client variables exist, so they are skipped. */
export function refineEnv(
  env: {
    APP_ENV?: string
    API_MOCKS?: MocksMode
    SUPABASE_URL?: string
    SUPABASE_ANON_KEY?: string
    API_FRONT_KEY?: string
    RESEND_API_KEY?: string
  },
  ctx: z.RefinementCtx,
): void {
  if (env.APP_ENV === 'production' && env.API_MOCKS !== undefined && env.API_MOCKS !== 'off') {
    ctx.addIssue({ code: 'custom', path: ['API_MOCKS'], message: MOCKS_IN_PRODUCTION_ERROR })
  }
  // Logging in is not optional in production (specs/auth AU-20).
  if (env.APP_ENV === 'production' && (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY)) {
    ctx.addIssue({ code: 'custom', path: ['SUPABASE_URL'], message: SUPABASE_REQUIRED_ERROR })
  }
  // Without it, every visitor shares one rate-limit counter at the backend (RL-05).
  if (env.APP_ENV === 'production' && !env.API_FRONT_KEY) {
    ctx.addIssue({ code: 'custom', path: ['API_FRONT_KEY'], message: FRONT_KEY_REQUIRED_ERROR })
  }
  // Without it, a bug report would look sent and never arrive (specs/beta BT-21).
  if (env.APP_ENV === 'production' && !env.RESEND_API_KEY) {
    ctx.addIssue({ code: 'custom', path: ['RESEND_API_KEY'], message: RESEND_REQUIRED_ERROR })
  }
}

/** Full schema used by tests and by src/env.ts on the server. */
export const envSchema = z
  .object({ ...serverEnvSchema, ...sharedEnvSchema, ...clientEnvSchema })
  .superRefine(refineEnv)
