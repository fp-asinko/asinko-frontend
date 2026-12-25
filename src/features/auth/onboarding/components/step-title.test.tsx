import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepTitle } from './step-title'

describe('StepTitle (specs/onboarding OB-02)', () => {
  it('is the page h1 and takes the focus, so each step is announced', () => {
    render(<StepTitle>Join your groups</StepTitle>)
    const title = screen.getByRole('heading', { level: 1, name: 'Join your groups' })
    expect(title).toHaveFocus()
    expect(title).toHaveAttribute('tabindex', '-1')
  })
})
