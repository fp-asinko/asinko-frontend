import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addRecent, RECENT_COOKIE, RECENT_EVENT, type RecentPlace } from '@/lib/recent-places'
import { renderWithIntl } from '@/test/render-with-intl'
import { RecentList } from './recent-list'
import { RecentLive } from './recent-live'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const macro: RecentPlace = {
  kind: 'group',
  key: 'macro',
  slug: 'macro',
  handle: '#macro',
  name: 'Macro',
  avatarUrl: null,
}
const btc: RecentPlace = {
  ...macro,
  kind: 'asset',
  key: 'BTC',
  slug: 'btc',
  handle: '$BTC',
  name: 'Bitcoin',
}

afterEach(() => {
  document.cookie = `${RECENT_COOKIE}=; path=/; max-age=0`
})

describe('RecentLive (specs/sidebar-sections SS-03)', () => {
  it("shows the server's list, then the cookie's after a visit, without a reload", async () => {
    renderWithIntl(
      <RecentLive owner="u1" id="recent">
        <RecentList id="recent" items={[macro]} />
      </RecentLive>,
    )
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/hub/macro',
    ])

    document.cookie = `${RECENT_COOKIE}=${addRecent(addRecent(undefined, 'u1', macro), 'u1', btc)}; path=/`
    await act(async () => {
      window.dispatchEvent(new Event(RECENT_EVENT))
    })
    await waitFor(() =>
      expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        '/asset/BTC',
        '/hub/macro',
      ]),
    )
    expect(screen.getByRole('list')).toHaveAttribute('id', 'recent')
  })
})
