'use client'

import type { ComponentProps } from 'react'
import { RecoverForm } from './recover-form'
import { ResetPasswordForm } from './reset-password-form'

/**
 * The two recovery forms of the account modal in one deferred chunk (specs/password-recovery
 * design.md § 12): asking for the email, or choosing the new password from its link. Each deferred
 * module costs on every route (seo.md), and the modal's group page has almost no room left.
 */
export function RecoveryStep(
  props:
    | ({ step: 'recover' } & ComponentProps<typeof RecoverForm>)
    | ({ step: 'reset' } & ComponentProps<typeof ResetPasswordForm>),
) {
  if (props.step === 'reset') {
    const { step: _step, ...reset } = props
    return <ResetPasswordForm {...reset} />
  }
  const { step: _step, ...recover } = props
  return <RecoverForm {...recover} />
}
