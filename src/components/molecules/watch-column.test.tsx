import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchColumn } from './watch-column'

// jsdom does not lay out: the sharing itself is fitCounts' test (src/lib/column-fit.test.ts)
// and the e2e (e2e/sidebar-priority.spec.ts).
import type React from 'react'

/** A ResizeObserver that lets the test say when the column changed size. */
function stubResizeObserver() {
  const callbacks: Array<() => void> = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        callbacks.push(callback)
      }
      observe() {}
      disconnect() {}
    },
  )
  return () => callbacks.forEach((callback) => callback())
}

/** jsdom has no layout: each item says its own column (offsetLeft). */
function place(lefts: number[]) {
  screen.getAllByRole('listitem', { hidden: true }).forEach((item, index) => {
    Object.defineProperty(item, 'offsetLeft', { configurable: true, get: () => lefts[index] })
  })
}

function Wrapped({ items }: { items: string[] }) {
  return (
    <section>
      <ul data-fit-wrap>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}

/** Renders the column and watches it, as ColumnFit does once loaded. */
function watch(ui: React.ReactElement) {
  const view = render(ui)
  watchColumn(view.container.firstElementChild as HTMLElement)
  return view
}

afterEach(() => vi.unstubAllGlobals())

describe('watchColumn (specs/sidebar-priority)', () => {
  it('outside a size container (the phone panel), marks what passes each maximum (SP-07)', () => {
    const { container } = render(
      <section>
        <ul data-fit-list data-fit-min={1} data-fit-max={1}>
          <li>a</li>
          <li>b</li>
        </ul>
      </section>,
    )
    const list = container.querySelector('ul')!
    // jsdom has no layout: the list says it is open (not collapsed), then something changes.
    Object.defineProperty(list, 'offsetHeight', { configurable: true, get: () => 80 })
    watchColumn(container.firstElementChild as HTMLElement)
    list.append(document.createElement('li'))
    return waitFor(() => {
      expect(list).toHaveAttribute('data-fitted')
      expect([...list.children].map((item) => item.hasAttribute('data-cut'))).toEqual([
        false,
        true,
        true,
      ])
    })
  })

  describe('the list that fills the rest (specs/sidebar-fill SF-02, SF-06)', () => {
    it('hides the items that wrapped out of sight, and shows them again when they fit', () => {
      const resized = stubResizeObserver()
      watch(<Wrapped items={['One', 'Two', 'Three']} />)
      place([0, 0, 260])
      resized()
      const [one, two, three] = screen.getAllByRole('listitem', { hidden: true })
      expect(one).toBeVisible()
      expect(two).toBeVisible()
      expect(three).not.toBeVisible()

      place([0, 0, 0])
      resized()
      expect(three).toBeVisible()
    })

    it('measures again when an item goes (a joined suggestion), without a resize', async () => {
      stubResizeObserver()
      const { rerender } = watch(<Wrapped items={['One', 'Two', 'Three']} />)
      // Three no longer fits; once One goes, it does.
      place([0, 0, 260])
      rerender(<Wrapped items={['Two', 'Three']} />)
      place([0, 260])
      await waitFor(() =>
        expect(screen.getAllByRole('listitem', { hidden: true })[1]).not.toBeVisible(),
      )
      place([0, 0])
      rerender(<Wrapped items={['Three']} />)
      await waitFor(() => expect(screen.getByRole('listitem')).toBeVisible())
    })
  })
})
