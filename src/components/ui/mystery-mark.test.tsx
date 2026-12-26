import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MysteryMark } from './mystery-mark'

describe('MysteryMark', () => {
  it('draws a "?" hidden from screen readers, sized by its caller', () => {
    const { container } = render(<MysteryMark className="size-16" />)
    const mark = container.querySelector('[data-slot="mystery-mark"]')
    expect(mark).toHaveTextContent('?')
    expect(mark).toHaveAttribute('aria-hidden', 'true')
    expect(mark).toHaveClass('size-16', 'font-serif')
  })
})
