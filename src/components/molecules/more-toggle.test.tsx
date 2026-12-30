import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

describe('MoreToggle animation (specs/sidebar-more SM-06)', () => {
  function setup(reduced: boolean) {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: reduced, addEventListener() {}, removeEventListener() {} })),
    )
    const animate = vi.fn(() => {
      const animation = new EventTarget() as unknown as Animation
      animation.cancel = () => {}
      return animation
    })
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate']
    render(
      <>
        <ul id="assets">
          <li>BTC</li>
        </ul>
        <MoreToggle controls="assets" section="Assets" more="more" less="less" />
      </>,
    )
    return animate
  }

  afterEach(() => {
    vi.unstubAllGlobals()
    // @ts-expect-error -- jsdom has no animate: put it back as it was
    delete HTMLElement.prototype.animate
  })

  it('animates its list as it opens and closes', async () => {
    const animate = setup(false)
    await userEvent.click(screen.getByRole('button', { name: 'more: Assets' }))
    expect(animate).toHaveBeenCalledWith(
      [
        expect.objectContaining({ overflow: 'hidden' }),
        expect.objectContaining({ overflow: 'hidden' }),
      ],
      expect.objectContaining({ duration: 200 }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'less: Assets' }))
    expect(animate).toHaveBeenLastCalledWith(
      expect.any(Array),
      expect.objectContaining({ duration: 150 }),
    )
  })

  it('does not move with reduced motion, and still opens', async () => {
    const animate = setup(true)
    await userEvent.click(screen.getByRole('button', { name: 'more: Assets' }))
    expect(animate).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'less: Assets' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })
})
