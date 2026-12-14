import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { OnboardingFrame } from './onboarding-frame'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/complete-onboarding.action', () => ({ completeOnboarding: vi.fn() }))

// What every step has (specs/onboarding OB-02).
const NEXT = '/en/user/ana'

describe('OnboardingFrame', () => {
  it('says the step with its bar, and puts the focus on the title', () => {
    renderWithIntl(
      <OnboardingFrame step="interests" topics={[]} next={NEXT}>
        <p>content</p>
      </OnboardingFrame>,
    )
    const bar = screen.getByRole('progressbar', { name: 'Your progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '1')
    expect(bar).toHaveAttribute('aria-valuetext', 'Step 1 of 3')
    expect(screen.getByRole('heading', { level: 1, name: 'What are you into?' })).toHaveFocus()
    expect(screen.getByText('content')).toBeInTheDocument()
  })

  it('has no Back on the first step', () => {
    renderWithIntl(
      <OnboardingFrame step="interests" topics={[]} next={NEXT}>
        {null}
      </OnboardingFrame>,
    )
    expect(screen.queryByRole('link', { name: 'Back' })).not.toBeInTheDocument()
  })

  it('goes back to the previous step with the topics and where it ends', () => {
    renderWithIntl(
      <OnboardingFrame step="people" topics={['crypto', 'macro']} next={NEXT}>
        {null}
      </OnboardingFrame>,
    )
    const back = screen.getByRole('link', { name: 'Back' })
    const href = new URL(back.getAttribute('href') ?? '', 'http://x')
    expect(href.pathname).toBe('/onboarding')
    expect(Object.fromEntries(href.searchParams)).toEqual({
      step: 'groups',
      topics: 'crypto,macro',
      next: NEXT,
    })
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3')
  })

  it('skips all with a form that keeps where it ends', () => {
    renderWithIntl(
      <OnboardingFrame step="groups" topics={[]} next={NEXT}>
        {null}
      </OnboardingFrame>,
    )
    const skip = screen.getByRole('button', { name: 'Skip all' })
    const form = skip.closest('form')!
    expect(new FormData(form).get('next')).toBe(NEXT)
  })
})
