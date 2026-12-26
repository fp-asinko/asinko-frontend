import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { OnboardingPanel } from './onboarding-panel'

describe('OnboardingPanel (specs/onboarding R3-6, R3-12)', () => {
  it('is a named, always dark panel with the wordmark hidden from the screen reader', () => {
    renderWithIntl(
      <OnboardingPanel label="Your preview">
        <p>Inside</p>
      </OnboardingPanel>,
    )
    const panel = screen.getByRole('complementary', { name: 'Your preview' })
    expect(panel).toHaveClass('dark')
    expect(panel).toHaveTextContent('Inside')
    expect(panel.querySelector('svg')?.closest('[aria-hidden]')).not.toBeNull()
  })
})
