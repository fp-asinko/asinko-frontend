import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { AssetHit, GroupHit, UserHit } from '../search.types'
import { HitRow, hitHandle } from './hit-rows'

const asset: AssetHit = {
  kind: 'asset',
  symbol: 'BTC',
  exchange: null,
  name: 'Bitcoin',
  logoUrl: null,
  price: 97430.12,
  priceChangePct: -1.5,
  href: '/asset/BTC',
}
const group: GroupHit = {
  kind: 'group',
  slug: 'defi',
  name: 'Decentralized finance',
  avatarUrl: null,
  memberCount: 1,
  description: null,
  colorKey: 'defi',
  href: '/hub/defi',
  // A member: these rows are about the link, not Join.
  viewerMembership: 'MEMBER',
}
const user: UserHit = {
  kind: 'user',
  username: 'maria',
  displayName: 'María Ruiz',
  avatarUrl: null,
  accuracyRate: 0.714,
  href: '/user/maria',
}

describe('HitRow (specs/search SR-06, SR-18)', () => {
  it('names each kind by its handle', () => {
    expect([asset, group, user].map(hitHandle)).toEqual(['$BTC', '#defi', '@maria'])
  })

  it('shows an asset with its name; the big row adds its price and its day', () => {
    const { unmount } = renderWithIntl(<HitRow hit={asset} />)
    expect(screen.getByText('$BTC')).toBeInTheDocument()
    expect(screen.queryByText('97,430.12')).toBeNull()
    unmount()
    renderWithIntl(<HitRow hit={asset} size="lg" />)
    expect(screen.getByText('97,430.12')).toBeInTheDocument()
    expect(screen.getByText('1.5%')).toBeInTheDocument()
  })

  it('shows a group with its name when it says more, and its members', () => {
    renderWithIntl(<HitRow hit={group} />)
    expect(screen.getByText('Decentralized finance · 1 member')).toBeInTheDocument()
  })

  it('shows a person by their name, with the handle and the accuracy', () => {
    const { unmount } = renderWithIntl(<HitRow hit={user} />)
    expect(screen.getByText('María Ruiz')).toBeInTheDocument()
    expect(screen.getByText('@maria · 71% accuracy')).toBeInTheDocument()
    unmount()
    renderWithIntl(<HitRow hit={{ ...user, displayName: null, accuracyRate: null }} />)
    expect(screen.getByText('@maria')).toBeInTheDocument()
    expect(screen.queryByText(/accuracy/)).toBeNull()
  })
})
