import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { ComposeContext } from '@/components/organisms/compose'
import { renderWithIntl } from '@/test/render-with-intl'
import { BottomNav } from './bottom-nav'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const ITEMS = [{ href: '/', label: 'Home', icon: <svg /> }]
// The layout passes the search's launcher (specs/search SR-05).
const SEARCH = <button type="button">Search</button>

describe('BottomNav', () => {
  it('has the five items of the prototype in a labelled navigation', () => {
    renderWithIntl(<BottomNav items={ITEMS} search={SEARCH} />)
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(nav).getAllByRole('listitem')).toHaveLength(5)
  })

  it('links the registered destinations and marks the active one', () => {
    renderWithIntl(<BottomNav items={ITEMS} search={SEARCH} />)
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('puts the search second, as given by the layout (specs/search SR-05)', () => {
    renderWithIntl(<BottomNav items={ITEMS} search={SEARCH} />)
    expect(screen.getAllByRole('listitem')[1]).toContainElement(
      screen.getByRole('button', { name: 'Search' }),
    )
  })

  it('has the notifications’ bell with a session (specs/notifications-center NC-01)', () => {
    renderWithIntl(
      <BottomNav
        items={ITEMS}
        search={SEARCH}
        profileName="maria"
        bell={<button type="button">Bell</button>}
      />,
    )
    expect(screen.getAllByRole('listitem')[3]).toContainElement(
      screen.getByRole('button', { name: 'Bell' }),
    )
  })

  it("opens your account's menu from Profile (specs/profile-menu PM-06)", () => {
    renderWithIntl(<BottomNav items={ITEMS} search={SEARCH} profileName="maria" />)
    const profile = screen.getByRole('button', { name: 'Profile: your account menu' })
    expect(profile).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.getAllByRole('listitem').at(-1)).toContainElement(profile)
  })

  it('shows your photo in place of the icon when you have one (HR-02)', () => {
    renderWithIntl(
      <BottomNav
        items={ITEMS}
        search={SEARCH}
        profileName="maria"
        profileAvatarUrl="/avatars/maria.png"
      />,
    )
    const link = screen.getByRole('button', { name: 'Profile: your account menu' })
    expect(within(link).getByTestId('user-avatar').querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('maria.png'),
    )
  })

  it.each(['Profile', 'Notif'])(
    'asks to log in from %s without a session (HR-02, NC-04)',
    async (name) => {
      renderWithIntl(
        <AuthGateProvider signedIn={false}>
          <BottomNav items={ITEMS} search={SEARCH} />
        </AuthGateProvider>,
      )
      await userEvent.click(screen.getByRole('button', { name }))
      expect(await screen.findByRole('dialog', { name: 'Log in to Asinko' })).toBeVisible()
    },
  )

  it('goes to the page to create a post from Create, between Search and Notif (specs/submit-page SU-02)', () => {
    renderWithIntl(
      <ComposeContext
        value={{
          scope: { id: 'd1', slug: 'defi', handle: '#defi', name: 'DeFi' },
          setScope: vi.fn(),
        }}
      >
        <BottomNav items={ITEMS} search={SEARCH} />
      </ComposeContext>,
    )
    expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute(
      'href',
      '/submit?community=defi',
    )
    const names = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(names.slice(1)).toEqual(['Search', 'Create', 'Notif', 'Profile'])
  })

  it('has no Create without a session (PO, 2026-10-21)', () => {
    renderWithIntl(
      <AuthGateProvider signedIn={false}>
        <BottomNav items={ITEMS} search={SEARCH} />
      </AuthGateProvider>,
    )
    expect(screen.queryByRole('link', { name: 'Create' })).toBeNull()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Home',
      'Search',
      'Notif',
      'Profile',
    ])
  })

  it('passes the version to the profile panel, for Report a bug (specs/beta BT-12)', async () => {
    renderWithIntl(
      <AuthGateProvider signedIn>
        <BottomNav items={ITEMS} search={SEARCH} profileName="maria" version="0.4.0" />
      </AuthGateProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Profile: your account menu' }))
    const panel = await screen.findByRole('dialog', { name: 'Profile: your account menu' })
    const href = within(panel).getByRole('link', { name: 'Report a bug' }).getAttribute('href')
    expect(new URL(href ?? '').searchParams.get('subject')).toBe('Bug report — Asinko beta 0.4.0')
  })
})
