import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Tabs } from '@/components/ui/tabs'
import { renderWithIntl } from '@/test/render-with-intl'
import { FormatTabs } from './format-tabs'

describe('FormatTabs (specs/thesis-create TC-01)', () => {
  it('offers the post formats, the poll and the thesis, last, in each language', async () => {
    const onValueChange = vi.fn()
    renderWithIntl(
      <Tabs value="TEXT" onValueChange={onValueChange}>
        <FormatTabs />
      </Tabs>,
      { locale: 'es' },
    )
    expect(screen.getByRole('tablist', { name: 'Tipo de post' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Thought',
      'Texto',
      'Link',
      'Imagen',
      // Between Image and Thesis (specs/poll-create PL-01).
      'Encuesta',
      'Tesis',
    ])
    await userEvent.click(screen.getByRole('tab', { name: 'Tesis' }))
    expect(onValueChange.mock.calls[0]?.[0]).toBe('THESIS')
    await userEvent.click(screen.getByRole('tab', { name: 'Encuesta' }))
    expect(onValueChange.mock.calls[1]?.[0]).toBe('POLL')
  })
})

/** jsdom has no IntersectionObserver: a stand-in that lets the test say whether the last tab shows. */
class FakeObserver {
  static last: FakeObserver | null = null
  target: Element | null = null
  constructor(readonly callback: IntersectionObserverCallback) {
    FakeObserver.last = this
  }
  observe(target: Element) {
    this.target = target
  }
  disconnect() {}
  show(visible: boolean) {
    this.callback(
      [{ isIntersecting: visible, target: this.target } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    )
  }
}

describe('FormatTabs in a narrow row (specs/poll-create PL-01b)', () => {
  afterEach(() => vi.unstubAllGlobals())

  const renderRow = () =>
    renderWithIntl(
      <Tabs value="TEXT">
        <FormatTabs />
      </Tabs>,
    )

  it('fades its edge while the last format is hidden, and not once it shows', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    renderRow()
    const row = screen.getByRole('tablist')
    // It watches the last one, Thesis.
    expect(FakeObserver.last?.target).toBe(screen.getByRole('tab', { name: 'Thesis' }))
    act(() => FakeObserver.last?.show(false))
    expect(row).not.toHaveAttribute('data-end')
    act(() => FakeObserver.last?.show(true))
    expect(row).toHaveAttribute('data-end')
    act(() => FakeObserver.last?.show(false))
    expect(row).not.toHaveAttribute('data-end')
  })

  it('does not fade without IntersectionObserver: nothing is hidden by it', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    renderRow()
    expect(screen.getByRole('tablist')).toHaveAttribute('data-end')
  })
})
