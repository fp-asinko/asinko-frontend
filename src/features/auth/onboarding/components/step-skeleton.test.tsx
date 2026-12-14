import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepSkeleton } from './step-skeleton'

describe('StepSkeleton', () => {
  it('holds the list’s place, hidden from the screen reader', () => {
    const { container } = render(<StepSkeleton />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0)
  })
})
