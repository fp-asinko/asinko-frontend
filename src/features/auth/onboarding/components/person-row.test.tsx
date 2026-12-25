import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import { MembershipRow } from './membership-row'
import { PersonRow } from './person-row'

vi.mock('@/lib/communities/join-community.action', () => ({
  joinCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const PERSON = {
  id: '6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b11',
  username: 'ana',
  handle: '@ana',
  path: '/user/ana',
  displayName: null,
  headline: null,
  avatarUrl: null,
  accuracyRate: 0.41,
  channelSlug: 'ana',
  identity: 'REAL' as const,
  verified: false,
  resolvedTheses: 0,
  communities: [],
  latestPost: null,
}

type Person = Parameters<typeof PersonRow>[0]['person']

function renderRow(person: Partial<Person> = {}, extra: React.ReactNode = null) {
  renderWithIntl(
    <JoinedProvider>
      <ul>
        {extra}
        <PersonRow person={{ ...PERSON, ...person }} />
      </ul>
    </JoinedProvider>,
  )
  return screen.getByRole('button', { name: 'Follow @ana' })
}

describe('PersonRow (specs/onboarding OB3-15)', () => {
  it('is one button that follows, with only the @username for an alias', async () => {
    const row = renderRow()
    expect(row).toHaveTextContent('@ana')
    expect(row).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(row)
    expect(row).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows the name with your name, and the LinkedIn badge in words', () => {
    const row = renderRow({ displayName: 'Ana Ruiz', verified: true })
    expect(row).toHaveTextContent('Ana Ruiz')
    expect(row).toHaveAccessibleDescription(/Verified with LinkedIn/)
  })

  it('gives the accuracy in context from five resolved theses, in its tier', () => {
    const row = renderRow({ accuracyRate: 0.79, resolvedTheses: 212 })
    expect(row).toHaveAccessibleDescription(/79% accuracy · 212 theses/)
    expect(screen.getByText('79%')).toHaveAttribute('data-tier', 'high')
  })

  it('says New with fewer, without the accuracy', () => {
    const row = renderRow({ accuracyRate: 1, resolvedTheses: 3 })
    expect(row).toHaveAccessibleDescription(/New · 3 resolved theses/)
    expect(screen.queryByText('100%')).toBeNull()
  })

  it('says why: their two main groups, or the one in common once joined', async () => {
    const group = (
      <MembershipRow slug="macro" handle="#macro" kind="join" avatar={null}>
        #macro
      </MembershipRow>
    )
    const row = renderRow({ communities: ['btc', 'macro'] }, group)
    expect(row).toHaveAccessibleDescription(/Posts in #btc and #macro$/)
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(row).toHaveAccessibleDescription(/Posts in #macro, like you$/)
  })

  it('says nothing of why without groups', () => {
    const row = renderRow()
    expect(row).not.toHaveAccessibleDescription(/Posts in/)
  })
})
