import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { RecentPlace } from '@/lib/recent-places'
import { setPathname } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { RecentList } from './recent-list'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const macro: RecentPlace = {
  kind: 'group',
  key: 'macro',
  slug: 'macro',
  handle: '#macro',
  name: 'Macro',
  avatarUrl: null,
}
const gold: RecentPlace = {
  kind: 'asset',
  key: 'XAU/USD',
  slug: 'xau-usd',
  handle: '$XAU/USD',
  name: 'Gold',
  avatarUrl: null,
}

describe('RecentList (specs/sidebar-sections SS-01)', () => {
  it('links each place to its page, named by its handle and name', () => {
    setPathname('/')
    renderWithIntl(<RecentList id="recent" items={[gold, macro]} />)
    const [first, second] = screen.getAllByRole('link')
    expect(first).toHaveAccessibleName('XAU/USD Gold')
    expect(first).toHaveAttribute('href', '/asset/XAU%2FUSD')
    expect(second).toHaveAccessibleName('macro Macro')
    expect(second).toHaveAttribute('href', '/hub/macro')
  })

  it('marks the place you are on', () => {
    setPathname('/hub/macro')
    renderWithIntl(<RecentList items={[gold, macro]} />)
    expect(screen.getByRole('link', { name: 'macro Macro' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'XAU/USD Gold' })).not.toHaveAttribute('aria-current')
  })

  it('takes its share of the height: at least 1, up to 5, after groups (SS-10)', () => {
    renderWithIntl(<RecentList id="recent" items={[macro]} />)
    const list = screen.getByRole('list')
    expect(list).toHaveAttribute('id', 'recent')
    expect(list).toHaveAttribute('data-fit-min', '1')
    expect(list).toHaveAttribute('data-fit-max', '5')
    expect(list).toHaveAttribute('data-fit-priority', '3')
  })

  it('is one line: the handle, truncated, and the name only for the screen reader (SS-14)', () => {
    renderWithIntl(<RecentList items={[{ ...macro, name: 'M'.repeat(100) }]} />)
    expect(screen.getByText('M'.repeat(100))).toHaveClass('sr-only')
    expect(screen.getByText('macro')).toHaveClass('truncate')
  })
})
