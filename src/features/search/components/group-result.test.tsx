import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import type { GroupHit } from '../search.types'
import { GroupResult } from './group-result'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))

const DEFI: GroupHit = {
  kind: 'group',
  slug: 'defi',
  name: 'Decentralized finance',
  avatarUrl: null,
  memberCount: 12880,
  description: 'Protocols, yields and risks.\nNo shilling.',
  colorKey: 'defi',
  href: '/hub/defi',
  viewerMembership: null,
}

function renderRow(
  hit: GroupHit,
  { variant = 'full', signedIn = true }: { variant?: 'full' | 'compact'; signedIn?: boolean } = {},
) {
  return renderWithIntl(
    <AuthGateProvider signedIn={signedIn}>
      <ul>
        <GroupResult hit={hit} signedIn={signedIn} variant={variant} />
      </ul>
    </AuthGateProvider>,
  )
}

describe('GroupResult (specs/search-groups)', () => {
  it('links to the group with its handle, description and members (R-01, R-09)', () => {
    renderRow(DEFI)
    const link = screen.getByRole('link', {
      name: /^#defi Protocols, yields and risks\.\s+No shilling\. 12,880 members · Decentralized finance$/,
    })
    expect(link).toHaveAttribute('href', '/hub/defi')
  })

  it('cuts the description in the compact row, the whole of it still read (R-02)', () => {
    renderRow(DEFI, { variant: 'compact' })
    const description = screen.getByText(/Protocols, yields and risks/)
    expect(description).toHaveClass('line-clamp-2')
  })

  it('keeps the whole description in the full row (R-01)', () => {
    renderRow(DEFI)
    expect(screen.getByText(/Protocols, yields and risks/)).not.toHaveClass('line-clamp-2')
  })

  it('leaves the line out without a description (R-04)', () => {
    renderRow({ ...DEFI, description: null, name: 'DeFi' })
    expect(screen.getByRole('link', { name: /^#defi 12,880 members$/ })).toBeInTheDocument()
  })

  it('shows the description as plain text, links and Markdown included (R-05)', () => {
    renderRow({ ...DEFI, description: 'See **this** at https://evil.example/x' })
    expect(screen.getByText('See **this** at https://evil.example/x')).toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByText('this', { selector: 'strong' })).toBeNull()
  })

  it('wraps a long name without spaces, so it never widens the row', () => {
    const name = 'A'.repeat(80)
    renderRow({ ...DEFI, name })
    expect(screen.getByText(`12,880 members · ${name}`)).toHaveClass('wrap-anywhere')
  })

  it('lights the whole row on hover, Join included; the pill gray only on a gray card', () => {
    const { unmount } = renderRow(DEFI, { variant: 'compact' })
    expect(screen.getByRole('link').parentElement).toHaveClass('hover:bg-surface')
    unmount()
    renderWithIntl(
      <AuthGateProvider signedIn>
        <ul>
          <GroupResult hit={DEFI} signedIn variant="compact" onSurface />
        </ul>
      </AuthGateProvider>,
    )
    expect(screen.getByRole('link').parentElement).toHaveClass('hover:bg-muted')
  })

  it('puts Join apart from the link: two keyboard stops (R-09)', async () => {
    renderRow(DEFI)
    await userEvent.tab()
    expect(screen.getByRole('link')).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: /join #defi/i })).toHaveFocus()
  })

  it('offers Join only to a known non-member, or to a guest (P-060)', () => {
    const member = renderRow({ ...DEFI, viewerMembership: 'MEMBER' })
    expect(screen.queryByRole('button', { name: /join/i })).toBeNull()
    member.unmount()

    const unknown = renderRow({ ...DEFI, viewerMembership: undefined })
    expect(screen.queryByRole('button', { name: /join/i })).toBeNull()
    unknown.unmount()

    renderRow({ ...DEFI, viewerMembership: 'MEMBER' }, { signedIn: false })
    expect(screen.getByRole('button', { name: /join #defi/i })).toBeInTheDocument()
  })
})
