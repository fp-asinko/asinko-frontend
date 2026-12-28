import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { identityIndex } from '@/lib/identity-color'
import { renderWithIntl } from '@/test/render-with-intl'
import { GroupList } from './group-list'

// Its stars call a Server Action, which needs the env: not here (testing.md § Mocks).
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const group = {
  handle: '#trading',
  slug: 'trading',
  path: '/hub/trading',
  name: 'Trading',
  description: 'On-chain flows',
  topPostTitle: null,
  memberCount: 12,
  avatarUrl: null,
  isModerator: false,
  favorite: false,
}

describe('GroupList (H-07)', () => {
  it('links each group to the Home filtered by it, in one line: no description (specs/sidebar-sections SS-14)', () => {
    renderWithIntl(<GroupList groups={[{ ...group, topPostTitle: '0DTE SPY calls into FOMC' }]} />)
    const link = screen.getByRole('link', { name: 'trading' })
    expect(link).toHaveAttribute('href', '/hub/trading')
    expect(screen.queryByText('MOD')).toBeNull()
    expect(screen.queryByText('On-chain flows')).toBeNull()
    expect(screen.queryByText('0DTE SPY calls into FOMC')).toBeNull()
  })

  it('labels the groups the viewer moderates, also in the link name', () => {
    renderWithIntl(<GroupList groups={[{ ...group, isModerator: true }]} />)
    expect(screen.getByRole('link')).toHaveAccessibleName('trading MOD')
  })

  it('colors the avatar by the slug, like the feed does (FC-01)', () => {
    renderWithIntl(
      <GroupList
        groups={[{ ...group, name: 'On-chain', slug: 'onchain', path: '/hub/onchain' }]}
      />,
    )
    expect(screen.getByTestId('user-avatar')).toHaveAttribute(
      'data-color',
      String(identityIndex('onchain')),
    )
  })

  it('takes up to 10 groups by ColumnFit, by height steps until it runs, all with "more" open (specs/sidebar-priority)', () => {
    renderWithIntl(<GroupList groups={[group]} id="groups-list" />)
    const list = screen.getByRole('list')
    expect(list).toHaveAttribute('data-fit-min', '3')
    expect(list).toHaveAttribute('data-fit-max', '10')
    expect(list).toHaveClass(
      '[&>li:nth-child(n+11)]:hidden',
      '[&>li[data-cut]]:hidden',
      'not-data-fitted:[&>li:nth-child(n+7)]:hidden',
      'not-data-fitted:column-tall:[&>li:nth-child(n+5)]:hidden',
      'not-data-fitted:column-short:[&>li:nth-child(n+4)]:hidden',
      'group-has-data-[more=open]/section:[&>li]:flex!',
    )
  })
})
