import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepProgress } from './step-progress'

describe('StepProgress', () => {
  it('says the step in words and as the bar’s value', () => {
    render(<StepProgress current={3} total={4} label="Your progress" valueText="Step 3 of 4" />)
    const bar = screen.getByRole('progressbar', { name: 'Your progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '3')
    expect(bar).toHaveAttribute('aria-valuemax', '4')
    expect(bar).toHaveAttribute('aria-valuetext', 'Step 3 of 4')
    expect(screen.getByText('Step 3 of 4')).toBeInTheDocument()
  })

  it('draws an empty bar without steps', () => {
    render(<StepProgress current={0} total={0} label="Progress" valueText="0 of 0" />)
    expect(screen.getByRole('progressbar', { name: 'Progress' })).toBeInTheDocument()
  })
})
