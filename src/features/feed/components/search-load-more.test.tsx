import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SearchLoadMore } from './search-load-more'

const action = vi.hoisted(() => ({
  loadMoreSearch: vi.fn(async () => ({
    ok: true as const,
    data: { items: <li>A post</li>, count: 1, nextCursor: null },
  })),
}))
vi.mock('../actions/load-more-search.action', () => action)

describe('SearchLoadMore (specs/search SR-18, SR-19)', () => {
  it("asks for the next posts of an asset's results and appends them", async () => {
    renderWithIntl(<SearchLoadMore asset="a1" cursor="c1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    expect(action.loadMoreSearch).toHaveBeenCalledWith({
      q: undefined,
      asset: 'a1',
      cursor: 'c1',
      locale: 'en',
    })
    expect(await screen.findByText('A post')).toBeInTheDocument()
  })
})
