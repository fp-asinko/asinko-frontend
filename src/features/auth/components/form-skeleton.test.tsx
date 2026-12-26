import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormSkeleton } from './form-skeleton'

describe('FormSkeleton', () => {
  it('holds a form’s place, hidden from the screen reader', () => {
    const { container } = render(<FormSkeleton fields={2} />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('.dark')).toBeNull()
  })

  it('wide, keeps the onboarding’s frame with its dark panel (specs/onboarding R3-12)', () => {
    const { container } = render(<FormSkeleton fields={2} wide />)
    const panel = container.querySelector('.dark')
    expect(panel).toHaveAttribute('aria-hidden', 'true')
    expect(panel).toHaveClass('w-85')
  })
})
