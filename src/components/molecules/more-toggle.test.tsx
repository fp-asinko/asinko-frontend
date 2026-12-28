import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { MoreToggle } from './more-toggle'

// Whether it shows (only while some item is left out, SM-01) is its container's CSS: the e2e
// (e2e/sidebar-more.spec.ts) checks it.
describe('MoreToggle (specs/sidebar-more)', () => {
  it('is a disclosure of its list, named by what it says and its section (SM-02, SM-03)', async () => {
    render(<MoreToggle controls="groups" section="Groups" more="more" less="less" />)
    const more = screen.getByRole('button', { name: 'more: Groups' })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    expect(more).toHaveAttribute('aria-controls', 'groups')
    expect(more).toHaveAttribute('data-more', 'closed')

    // With the keyboard: it opens and becomes "less", the focus stays on it.
    more.focus()
    await userEvent.keyboard('{Enter}')
    const less = screen.getByRole('button', { name: 'less: Groups' })
    expect(less).toHaveAttribute('aria-expanded', 'true')
    expect(less).toHaveAttribute('data-more', 'open')
    expect(less).toHaveFocus()

    await userEvent.click(less)
    expect(screen.getByRole('button', { name: 'more: Groups' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
