import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepSkeleton } from './step-skeleton'

describe('StepSkeleton (specs/onboarding R3-12)', () => {
  it('holds the questions’ place as pills, hidden from the screen reader', () => {
    const { container } = render(<StepSkeleton step="questions" />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.grid-cols-2')).toHaveLength(2)
  })

  it('holds a list’s place as rows, round for people', () => {
    const { container } = render(<StepSkeleton step="people" />)
    expect(container.querySelectorAll('.size-10.rounded-full')).toHaveLength(4)
    expect(container.querySelectorAll('.grid-cols-2')).toHaveLength(0)
  })
})
