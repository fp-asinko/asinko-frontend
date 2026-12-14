'use client'

import type { ReactNode } from 'react'
import { type OnboardingStart, useAuthGate } from '@/components/organisms/auth-gate'

/**
 * "Join groups" and "Follow people" in "Complete your profile" (specs/onboarding OB-13 rev. 2):
 * open the onboarding in the account modal, over the profile, on that step.
 */
export function OnboardingPrompt({
  step,
  className,
  children,
}: {
  step: OnboardingStart
  className?: string
  children: ReactNode
}) {
  const { openOnboarding } = useAuthGate()
  return (
    <button type="button" className={className} onClick={() => openOnboarding(step)}>
      {children}
    </button>
  )
}
