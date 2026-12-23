import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HintBubble, HoverHint } from './hover-hint'

describe('HoverHint', () => {
  it('shows its text on hover or keyboard focus, hidden from assistive tech', () => {
    render(
      <HoverHint label="Share a short thought">
        <button type="button" aria-label="Thought">
          “
        </button>
      </HoverHint>,
    )
    // The control keeps its own name: the bubble does not add to it.
    expect(screen.getByRole('button', { name: 'Thought' })).toBeInTheDocument()
    const hint = screen.getByText('Share a short thought')
    expect(hint).toHaveAttribute('aria-hidden', 'true')
    expect(hint).toHaveClass(
      'opacity-0',
      'group-hover/hint:opacity-100',
      'group-has-[:focus-visible]/hint:opacity-100',
    )
  })

  it('goes under the control, from its end, when asked (the top bar, the right edge)', () => {
    render(
      <HoverHint label="Settings" side="bottom" align="end">
        <button type="button" aria-label="More">
          ⋯
        </button>
      </HoverHint>,
    )
    expect(screen.getByText('Settings')).toHaveClass('top-full', 'right-0')
  })

  it('steps aside while its menu is open or its "Coming soon" shows', () => {
    render(
      <HoverHint label="Settings">
        <button type="button" aria-label="More" aria-expanded="true">
          ⋯
        </button>
      </HoverHint>,
    )
    expect(screen.getByText('Settings')).toHaveClass(
      'group-has-[[aria-expanded=true]]/hint:hidden',
      'group-has-[[role=status]:not(:empty)]/hint:hidden',
    )
  })

  it('takes extra classes, as the founder dot does (specs/founder-badge)', () => {
    render(<HintBubble label="Founding cohort" className="whitespace-normal italic" />)
    expect(screen.getByText('Founding cohort')).toHaveClass('italic', 'whitespace-normal')
  })
})
