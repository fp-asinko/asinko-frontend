import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { LoadMorePages } from './load-more'

const t = (key: string, values?: { count: number }) => (values ? `${key} ${values.count}` : key)
const page = (item: React.ReactNode, nextCursor: string | null) => ({
  ok: true as const,
  data: { items: <li>{item}</li>, count: 1, nextCursor },
})

/** jsdom has no IntersectionObserver: a stand-in that counts who watches the button. */
const observed = vi.fn()
let onSight: ((entries: Array<{ isIntersecting: boolean }>) => void) | undefined
class FakeObserver {
  constructor(callback: typeof onSight) {
    onSight = callback
  }
  observe = observed
  disconnect() {}
}

describe('LoadMorePages', () => {
  beforeEach(() => {
    observed.mockReset()
    vi.stubGlobal('IntersectionObserver', FakeObserver)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('appends pages until there are no more, with the cursor and the locale', async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce(page('Two', 'c2'))
      .mockResolvedValueOnce(page('Three', null))
    renderWithIntl(<LoadMorePages cursor="c1" load={load} t={t} />)

    await userEvent.click(screen.getByRole('button', { name: 'button' }))
    expect(await screen.findByText('Two')).toBeInTheDocument()
    expect(load).toHaveBeenLastCalledWith('c1', 'en')
    expect(screen.getByRole('status')).toHaveTextContent('loaded 1')

    await userEvent.click(screen.getByRole('button', { name: 'button' }))
    expect(await screen.findByText('Three')).toBeInTheDocument()
    expect(load).toHaveBeenLastCalledWith('c2', 'en')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('moves the focus to the first new item: a card, or a link that stays in the tab order', async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce(page(<article>Card</article>, 'c2'))
      .mockResolvedValueOnce(page(<a href="#x">Link</a>, null))
    renderWithIntl(<LoadMorePages cursor="c1" load={load} t={t} />)

    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByRole('article')).toHaveFocus()
    await userEvent.click(screen.getByRole('button'))
    const link = await screen.findByRole('link', { name: 'Link' })
    expect(link).toHaveFocus()
    expect(link).not.toHaveAttribute('tabindex')
  })

  it('moves it to the item when nothing in it takes the focus', async () => {
    const load = vi.fn().mockResolvedValue(page('Plain', null))
    renderWithIntl(<LoadMorePages cursor="c1" load={load} t={t} />)
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByRole('listitem')).toHaveFocus()
  })

  it('says a failure, also without a connection, and loads again from the same cursor', async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, error: 'api.errors.UNAVAILABLE' })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page('Two', null))
    renderWithIntl(<LoadMorePages cursor="c1" load={load} t={t} />)

    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByRole('alert')).toHaveTextContent('error')
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByRole('alert')).toHaveTextContent('error')
    await userEvent.click(screen.getByRole('button'))
    expect(await screen.findByText('Two')).toBeInTheDocument()
    expect(load).toHaveBeenLastCalledWith('c1', 'en')
  })

  it('loads by itself only with auto, and leaves the focus where it was', async () => {
    const { unmount } = renderWithIntl(<LoadMorePages cursor="c1" load={vi.fn()} t={t} />)
    expect(observed).not.toHaveBeenCalled()
    unmount()

    const load = vi.fn().mockResolvedValue(page(<a href="#x">Link</a>, null))
    renderWithIntl(<LoadMorePages auto cursor="c1" load={load} t={t} />)
    await act(async () => onSight!([{ isIntersecting: true }]))
    expect(await screen.findByRole('link')).not.toHaveFocus()
  })
})
