import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { StepProgress } from './step-progress'

describe('StepProgress', () => {
  it('says the step in words and as the bar’s value', () => {
    renderWithIntl(<StepProgress current={3} total={4} />)
    const bar = screen.getByRole('progressbar', { name: 'Your progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '3')
    expect(bar).toHaveAttribute('aria-valuetext', 'Step 3 of 4')
  })
})
