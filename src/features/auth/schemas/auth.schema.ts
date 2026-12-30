import { z } from 'zod'

// The forms of specs/auth (AU-05, AU-06, AU-11). Messages are translation keys (i18n.md); the
// Server Actions validate with the same schemas.

/** The backend's rule (asinko-app USERNAME_RE): 3 to 30 letters, numbers or _. */
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/
/** PO, 2026-10-29 (Q2): 8 or more. 72 is bcrypt's limit, which Supabase uses. */
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72
/** The backend's limit for a display name (P-011): 422 DISPLAY_NAME_TOO_LONG past it. */
export const DISPLAY_NAME_MAX = 50

const email = z
  .string()
  .trim()
  .pipe(z.email({ message: 'auth.fields.email.invalid' }))

export const logInSchema = z.object({
  email,
  // Any password: logging in only says whether it is right (AU-04).
  password: z.string().min(1, { message: 'auth.fields.password.required' }),
})

export const usernameSchema = z
  .string()
  .trim()
  .regex(USERNAME_PATTERN, { message: 'auth.fields.username.invalid' })

/** 18 or more, and the Terms and the Privacy (Q1). */
const accepted = z.boolean().refine((value) => value, { message: 'auth.fields.accepted.required' })

/** Only email and password: the username, the photo and the terms come next (design.md § 11). */
export const signUpSchema = z.object({
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, { message: 'auth.fields.password.short' })
    .max(PASSWORD_MAX, { message: 'auth.fields.password.long' }),
})

/**
 * What the sign-up action gets besides the form (specs/launch-0104 design.md § 3.2): where the
 * confirmation link comes back to, and where the welcome step ends (specs/signup-landing).
 */
export const signUpActionSchema = signUpSchema.extend({
  next: z.string().max(2048).optional(),
  landing: z.enum(['profile', 'page']).optional(),
})

/** Sending the confirmation link again (LA-43): where it comes back to, too. */
export const resendConfirmationSchema = signUpActionSchema.pick({
  email: true,
  next: true,
  landing: true,
})

/** Asking for the recovery email (specs/password-recovery PR-02): where it was asked from, too. */
export const recoverSchema = z.object({ email, next: z.string().max(2048).optional() })

/** The new password, with the rules of a new account (PR-06, AU-06). */
export const newPasswordSchema = signUpSchema.pick({ password: true })

/** Optional: empty, the profile is titled with the username alone (P-011, design.md § 16). */
const displayName = z
  .string()
  .trim()
  .max(DISPLAY_NAME_MAX, { message: 'auth.fields.displayName.long' })
  .optional()

/** How the profile shows (specs/onboarding OB3-02): with a name or with an alias. */
export const IDENTITIES = ['REAL', 'ALIAS'] as const

/**
 * "Complete your profile" (specs/onboarding R3-2). With your name, the name is required; with an
 * alias it is kept in the form but not sent. `isPrivate` is the switch (OB3-04b). `avatarUrl` is
 * the provider's photo from the prefill, already in our storage: the action keeps it only from our
 * images' domain. Identity and the switch are optional for the forms that do not ask them.
 */
export const profileSchema = z
  .object({
    username: usernameSchema,
    identity: z.enum(IDENTITIES).optional(),
    displayName,
    isPrivate: z.boolean().optional(),
    avatarUrl: z.string().max(2048).optional(),
    accepted,
  })
  .superRefine((value, context) => {
    if (value.identity === 'REAL' && !value.displayName) {
      context.addIssue({
        code: 'custom',
        path: ['displayName'],
        message: 'auth.fields.displayName.required',
      })
    }
  })

export type LogInInput = z.infer<typeof logInSchema>
export type SignUpInput = z.infer<typeof signUpSchema>
export type ProfileInput = z.infer<typeof profileSchema>
export type RecoverInput = z.infer<typeof recoverSchema>
export type NewPasswordInput = z.infer<typeof newPasswordSchema>
