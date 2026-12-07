import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { HitsLoadMore } from './hits-load-more'

const action = vi.hoisted(() => ({
  loadMoreHits: vi.fn(async () => ({
    ok: true as const,
    data: { items: <li>#defi2</li>, count: 1, nextCursor: null },
  })),
}))
vi.mock('../actions/load-more-hits.action', () => action)

describe('HitsLoadMore (specs/search SR-18)', () => {
  it('asks for the next page of its tab and appends it', async () => {
    renderWithIntl(<HitsLoadMore tab="groups" q="de" cursor="c1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    expect(action.loadMoreHits).toHaveBeenCalledWith({
      tab: 'groups',
      q: 'de',
      cursor: 'c1',
      locale: 'en',
    })
    expect(await screen.findByText('#defi2')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
  })
})
