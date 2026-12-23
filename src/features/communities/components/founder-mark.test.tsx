import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FounderMark } from './founder-mark'

const LABEL = 'This member was part of the founding cohort'

describe('FounderMark (specs/founder-badge)', () => {
  it('names the dot with the sentence for assistive tech (FB-08)', () => {
    render(<FounderMark label={LABEL} />)
    expect(screen.getByRole('button', { name: LABEL })).toBeInTheDocument()
    // The bubble repeats it for the eye only, in italics (FB-06).
    const bubble = screen.getByText(LABEL)
    expect(bubble).toHaveAttribute('aria-hidden', 'true')
    expect(bubble).toHaveClass('italic', 'group-hover/hint:opacity-100')
  })

  it('opens the bubble on a tap and closes it on the next one (FB-07)', async () => {
    const user = userEvent.setup()
    render(<FounderMark label={LABEL} />)
    const button = screen.getByRole('button', { name: LABEL })
    const mark = button.parentElement!

    await user.click(button)
    expect(mark).toHaveAttribute('data-open', 'true')
    await user.click(button)
    expect(mark).not.toHaveAttribute('data-open')
  })

  it('closes with Escape or when the focus leaves (FB-07)', async () => {
    const user = userEvent.setup()
    render(
      <>
        <FounderMark label={LABEL} />
        <button type="button">Elsewhere</button>
      </>,
    )
    const button = screen.getByRole('button', { name: LABEL })
    const mark = button.parentElement!

    await user.click(button)
    await user.keyboard('{Escape}')
    expect(mark).not.toHaveAttribute('data-open')

    await user.click(button)
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(mark).not.toHaveAttribute('data-open')
  })
})
