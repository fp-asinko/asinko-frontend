import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { OnboardingPrompt } from './onboarding-prompt'

const { openOnboarding } = vi.hoisted(() => ({ openOnboarding: vi.fn() }))
vi.mock('@/components/organisms/auth-gate', () => ({ useAuthGate: () => ({ openOnboarding }) }))

describe('OnboardingPrompt', () => {
  it('opens the onboarding in the modal on its step', async () => {
    renderWithIntl(<OnboardingPrompt step="people">Find people</OnboardingPrompt>)
    await userEvent.click(screen.getByRole('button', { name: 'Find people' }))
    expect(openOnboarding).toHaveBeenCalledExactlyOnceWith('people')
  })
})
