import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import type { AssetHit, GroupHit, Hit, UserHit } from '../search.types'
import { HitItems } from './hit-list'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))

const BTC: AssetHit = {
  kind: 'asset',
  symbol: 'BTC',
  exchange: null,
  name: 'Bitcoin',
  logoUrl: null,
  price: 97430.12,
  priceChangePct: 2.14,
  href: '/asset/BTC',
}
const group = (viewerMembership?: GroupHit['viewerMembership']): GroupHit => ({
  kind: 'group',
  slug: 'defi',
  name: 'DeFi',
  avatarUrl: null,
  memberCount: 12880,
  description: 'Protocols, yields and risks of decentralized finance.',
  colorKey: 'defi',
  href: '/hub/defi',
  ...(viewerMembership !== undefined && { viewerMembership }),
})
const ANA: UserHit = {
  kind: 'user',
  username: 'btcana',
  displayName: null,
  avatarUrl: null,
  accuracyRate: null,
  href: '/user/btcana',
}

function renderRows(hits: Hit[], signedIn = true, groupVariant?: 'full' | 'compact') {
  return renderWithIntl(
    <AuthGateProvider signedIn={signedIn}>
      <ul>
        <HitItems hits={hits} signedIn={signedIn} groupVariant={groupVariant} />
      </ul>
    </AuthGateProvider>,
  )
}

describe('HitItems (specs/search SR-18)', () => {
  it('links each row to its page, an asset with its price and its day', () => {
    renderRows([BTC, ANA])
    const asset = screen.getByRole('link', { name: /\$BTC Bitcoin 97,430\.12/ })
    expect(asset).toHaveAttribute('href', '/asset/BTC')
    expect(screen.getByRole('link', { name: '@btcana' })).toHaveAttribute('href', '/user/btcana')
  })

  it('offers Join only to a group the viewer is known not to belong to (P-060)', () => {
    const { unmount } = renderRows([group(null)])
    expect(screen.getByRole('button', { name: /join #defi/i })).toBeInTheDocument()
    unmount()

    const member = renderRows([group('MEMBER')])
    expect(screen.queryByRole('button', { name: /join/i })).toBeNull()
    member.unmount()

    // The backend does not say: no Join rather than a wrong one.
    renderRows([group(undefined)])
    expect(screen.queryByRole('button', { name: /join/i })).toBeNull()
  })

  it('draws a group with its whole description by default (specs/search-groups R-01)', () => {
    renderRows([group(null)])
    expect(
      screen.getByRole('link', { name: /^#defi Protocols, yields and risks of decentralized/ }),
    ).toHaveAttribute('href', '/hub/defi')
    expect(screen.getByText(/Protocols, yields/)).not.toHaveClass('line-clamp-2')
  })

  it("cuts a group's description in All (R-03)", () => {
    renderRows([group(null)], true, 'compact')
    expect(screen.getByText(/Protocols, yields/)).toHaveClass('line-clamp-2')
  })

  it("offers Join to a guest, whatever the demo's membership", () => {
    renderRows([group('MEMBER')], false)
    expect(screen.getByRole('button', { name: /join #defi/i })).toBeInTheDocument()
  })
})
