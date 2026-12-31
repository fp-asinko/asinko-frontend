import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { router, setPathname } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { ProfileMenu } from './profile-menu'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const saveLocale = vi.fn(async () => {})

function renderMenu(logOut = vi.fn(async () => {})) {
  renderWithIntl(
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <AuthGateProvider signedIn logOut={logOut} saveLocale={saveLocale}>
        <ProfileMenu variant="icon" username="maria" avatarUrl={null} version="0.4.0" />
      </AuthGateProvider>
    </ThemeProvider>,
  )
  return { logOut, trigger: screen.getByRole('button', { name: 'Profile: your account menu' }) }
}

async function openMenu() {
  const result = renderMenu()
  await userEvent.click(result.trigger)
  return { ...result, menu: await screen.findByRole('menu') }
}

afterEach(() => vi.clearAllMocks())

describe('ProfileMenu (specs/profile-menu PM-01 to PM-04)', () => {
  it('is a button for a menu, loaded on the first open', async () => {
    const { trigger } = renderMenu()
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menu')).toBeNull()
    await userEvent.click(trigger)
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('has your profile on top, then what is yours, Settings and Log out (PM-02, PM-03)', async () => {
    const { menu } = await openMenu()
    expect(within(menu).getByRole('menuitem', { name: 'View profile @maria' })).toHaveAttribute(
      'href',
      '/user/maria',
    )
    const href = (name: string) => within(menu).getByRole('menuitem', { name }).getAttribute('href')
    expect(href('Edit profile')).toBe('/user/maria?edit=1')
    expect(href('Drafts')).toBe('/submit?drafts=1')
    expect(href('Achievements')).toBe('/user/maria/achievements')
    expect(href('Settings')).toBe('/settings')
    expect(within(menu).getByRole('menuitemradio', { name: 'English' })).toBeChecked()
    expect(within(menu).getByRole('menuitemcheckbox', { name: 'Dark mode' })).not.toBeChecked()
    expect(within(menu).getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument()
  })

  it('changes the language on the same page', async () => {
    setPathname('/hub/defi')
    const { menu } = await openMenu()
    await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'Español' }))
    expect(router.replace).toHaveBeenCalledWith('/hub/defi', { locale: 'es' })
    // The account's emails too (specs/launch-0104 LA-56).
    expect(saveLocale).toHaveBeenCalledWith('es')
  })

  it('logs out', async () => {
    const logOut = vi.fn(async () => {})
    renderMenu(logOut)
    await userEvent.click(screen.getByRole('button', { name: 'Profile: your account menu' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Log out' }))
    expect(logOut).toHaveBeenCalled()
  })

  it('closes with Esc and gives the focus back to the photo (PM-04)', async () => {
    const { trigger } = await openMenu()
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveFocus()
  })
})

describe('ProfileMenu on a phone (specs/profile-menu PM-06)', () => {
  function renderPanel() {
    renderWithIntl(
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <AuthGateProvider signedIn>
          <ProfileMenu variant="bar" username="maria" avatarUrl={null} version="0.4.0" />
        </AuthGateProvider>
      </ThemeProvider>,
    )
    return screen.getByRole('button', { name: 'Profile: your account menu' })
  }

  afterEach(() => vi.restoreAllMocks())

  it('opens a panel with the same options, on a history entry of its own', async () => {
    const push = vi.spyOn(window.history, 'pushState')
    const trigger = renderPanel()
    expect(trigger).toHaveTextContent('Profile')
    await userEvent.click(trigger)
    const panel = await screen.findByRole('dialog', { name: 'Profile: your account menu' })
    expect(within(panel).getByRole('link', { name: 'View profile @maria' })).toHaveAttribute(
      'href',
      '/user/maria',
    )
    expect(within(panel).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    )
    expect(within(panel).getByRole('radio', { name: 'English' })).toBeChecked()
    expect(within(panel).getByRole('switch', { name: 'Dark mode' })).not.toBeChecked()
    expect(push).toHaveBeenCalledTimes(1)
  })

  it("closes with the system's Back", async () => {
    vi.spyOn(window.history, 'pushState').mockImplementation(() => {})
    await userEvent.click(renderPanel())
    await screen.findByRole('dialog', { name: 'Profile: your account menu' })
    window.dispatchEvent(new PopStateEvent('popstate'))
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('Report a bug in the profile menu (specs/beta BT-12)', () => {
  it('is in the dropdown', async () => {
    const { menu } = await openMenu()
    const item = within(menu).getByRole('menuitem', { name: 'Report a bug' })
    expect(item.getAttribute('href')).toMatch(/^mailto:dev@asinko\.com\?subject=/)
  })

  it('is in the phone panel too', async () => {
    renderWithIntl(
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <AuthGateProvider signedIn>
          <ProfileMenu variant="bar" username="maria" avatarUrl={null} version="0.4.0" />
        </AuthGateProvider>
      </ThemeProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Profile: your account menu' }))
    const panel = await screen.findByRole('dialog', { name: 'Profile: your account menu' })
    expect(within(panel).getByRole('link', { name: 'Report a bug' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^mailto:dev@asinko\.com\?/),
    )
  })
})
