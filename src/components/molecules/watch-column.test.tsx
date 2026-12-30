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

  it('gives the height left by data-fit-priority, not by page order (specs/sidebar-sections SS-10)', () => {
    const { container } = render(
      // Each list in its own section, as in the column: its sibling is its "more", not a list.
      <section>
        <div>
          <ul data-fit-list data-fit-min={1} data-fit-max={2} data-fit-priority={2}>
            <li>a</li>
            <li>b</li>
          </ul>
        </div>
        <div>
          <ul data-fit-list data-fit-min={1} data-fit-max={3} data-fit-priority={1}>
            <li>c</li>
            <li>d</li>
            <li>e</li>
          </ul>
        </div>
      </section>,
    )
    const column = container.firstElementChild as HTMLElement
    const lists = [...container.querySelectorAll('ul')]
    // jsdom has no layout: a 180px size container, 40px items, no gap and no "more" row yet.
    const real = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
      element === column
        ? ({ ...real(element), containerType: 'size' } as CSSStyleDeclaration)
        : real(element),
    )
    const height = (element: Element, value: number) =>
      Object.defineProperty(element, 'offsetHeight', { configurable: true, get: () => value })
    for (const list of lists) {
      height(list, 80)
      for (const item of list.children) height(item, 40)
    }
    Object.defineProperty(column, 'clientHeight', { configurable: true, get: () => 180 })
    Object.defineProperty(column, 'scrollHeight', { configurable: true, get: () => 200 })
    watchColumn(column)
    // 180px: both minimums with their "more" (136), then 44 left: one more of the second list
    // (its priority comes first), none of the first, though its last item costs only 12.
    const cut = (list: Element) => [...list.children].map((item) => item.hasAttribute('data-cut'))
    expect(cut(lists[0]!)).toEqual([false, true])
    expect(cut(lists[1]!)).toEqual([false, false, true])
    vi.restoreAllMocks()
  })

  it('measures again when a section finishes folding or unfolding, not on other transitions (SS-09)', () => {
    stubResizeObserver()
    render(<Wrapped items={['One', 'Two']} />)
    place([0, 0])
    const column = document.querySelector('section')!
    watchColumn(column)
    place([0, 260])
    const end = (propertyName: string) => {
      const event = new Event('transitionend', { bubbles: true }) as TransitionEvent
      Object.defineProperty(event, 'propertyName', { value: propertyName })
      column.querySelector('li')!.dispatchEvent(event)
    }
    end('background-color')
    expect(screen.getAllByRole('listitem', { hidden: true })[1]).toBeVisible()
    end('height')
    expect(screen.getAllByRole('listitem', { hidden: true })[1]).not.toBeVisible()
  })

  it('measures every frame while a section folds, not only at its end (SP-11)', () => {
    stubResizeObserver()
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    render(<Wrapped items={['One', 'Two']} />)
    place([0, 0])
    const column = document.querySelector('section')!
    watchColumn(column)
    const fire = (type: string) => {
      const event = new Event(type, { bubbles: true }) as TransitionEvent
      Object.defineProperty(event, 'propertyName', { value: 'height' })
      column.querySelector('li')!.dispatchEvent(event)
    }
    fire('transitionrun')
    // Mid-fold, the room shrank: the next frame already hides what no longer fits.
    place([0, 260])
    frames.shift()!(0)
    expect(screen.getAllByRole('listitem', { hidden: true })[1]).not.toBeVisible()
    // Once it ends, no more frames.
    fire('transitionend')
    frames.shift()?.(0)
    expect(frames).toHaveLength(0)
  })

  it('fades in what comes into sight after the first measure (SP-11)', () => {
    stubResizeObserver()
    const animate = vi.fn()
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate']
    // jsdom has no layout: an item shows while it is not hidden.
    const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get(this: HTMLElement) {
        return this.hidden ? 0 : 40
      },
    })
    try {
      render(<Wrapped items={['One', 'Two']} />)
      place([0, 260])
      const column = document.querySelector('section')!
      watchColumn(column)
      expect(animate).not.toHaveBeenCalled()
      place([0, 0])
      const event = new Event('transitionend', { bubbles: true }) as TransitionEvent
      Object.defineProperty(event, 'propertyName', { value: 'height' })
      column.dispatchEvent(event)
      expect(animate).toHaveBeenCalledTimes(1)
      expect(animate).toHaveBeenCalledWith(
        [{ opacity: 0 }, { opacity: 1 }],
        expect.objectContaining({ duration: 200 }),
      )
    } finally {
      if (height) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', height)
      // @ts-expect-error -- jsdom has no animate: put it back as it was
      delete HTMLElement.prototype.animate
    }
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
