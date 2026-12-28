import { render, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ColumnFit } from './column-fit'

describe('ColumnFit (specs/sidebar-priority)', () => {
  it('draws nothing a person can see or reach', () => {
    const { container } = render(<ColumnFit />)
    expect(container.firstElementChild).toHaveAttribute('hidden')
    expect(container.firstElementChild).toBeEmptyDOMElement()
  })

  it("loads the watcher after the page and marks its container's lists", async () => {
    const { container } = render(
      <section>
        <ul data-fit-list data-fit-min={1} data-fit-max={1}>
          <li>a</li>
          <li>b</li>
        </ul>
        <ColumnFit />
      </section>,
    )
    const list = container.querySelector('ul')!
    // jsdom has no layout: the list says it is open (not collapsed).
    Object.defineProperty(list, 'offsetHeight', { configurable: true, get: () => 80 })
    await waitFor(() => expect(list).toHaveAttribute('data-fitted'))
  })
})
