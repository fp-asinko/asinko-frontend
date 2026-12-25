import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { OnboardingFrame } from './onboarding-frame'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/complete-onboarding.action', () => ({ completeOnboarding: vi.fn() }))

// What every step has (specs/onboarding OB-02).
const NEXT = '/en/user/ana'

describe('OnboardingFrame', () => {
  it('says the step of four with its bar, and puts the focus on the title', () => {
    renderWithIntl(
      <OnboardingFrame step="questions" identity="ALIAS" next={NEXT}>
        <p>content</p>
      </OnboardingFrame>,
    )
    const bar = screen.getByRole('progressbar', { name: 'Your progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '2')
    expect(bar).toHaveAttribute('aria-valuetext', 'Step 2 of 4')
    expect(screen.getByRole('heading', { level: 1, name: 'Tell us about you' })).toHaveFocus()
    expect(screen.getByText('content')).toBeInTheDocument()
  })

  it('has no Back on the questions', () => {
    renderWithIntl(
      <OnboardingFrame step="questions" identity="REAL" next={NEXT}>
        {null}
      </OnboardingFrame>,
    )
    expect(screen.queryByRole('link', { name: 'Back' })).not.toBeInTheDocument()
  })

  it('goes back in the identity’s order: with your name, people come before groups', () => {
    renderWithIntl(
      <OnboardingFrame step="groups" identity="REAL" next={NEXT}>
        {null}
      </OnboardingFrame>,
    )
    const back = screen.getByRole('link', { name: 'Back' })
    const href = new URL(back.getAttribute('href') ?? '', 'http://x')
    expect(href.pathname).toBe('/onboarding')
    expect(Object.fromEntries(href.searchParams)).toEqual({ step: 'people', next: NEXT })
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '4')
  })

  it('skips all with a form that keeps where it ends', () => {
    renderWithIntl(
      <OnboardingFrame step="groups" identity="ALIAS" next={NEXT}>
        {null}
      </OnboardingFrame>,
    )
    const skip = screen.getByRole('button', { name: 'Skip all' })
    const form = skip.closest('form')!
    expect(new FormData(form).get('next')).toBe(NEXT)
  })
})
