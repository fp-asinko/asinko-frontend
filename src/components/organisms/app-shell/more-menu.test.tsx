import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import { router, setPathname } from '@/test/navigation-mock'
import { MoreMenu } from './more-menu'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const saveLocale = vi.fn(async () => {})

function renderMenu(signedIn = true, logOut = vi.fn(async () => {})) {
  return renderWithIntl(
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <AuthGateProvider signedIn={signedIn} logOut={logOut} saveLocale={saveLocale}>
        <MoreMenu version="0.4.0" />
      </AuthGateProvider>
    </ThemeProvider>,
  )
}

describe('MoreMenu (HR-03)', () => {
  it('offers Report a bug as an email to the team (specs/beta BT-12)', async () => {
    window.history.pushState({}, '', '/en/hub/defi')
    renderMenu(false)
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    const item = await screen.findByRole('menuitem', { name: 'Report a bug' }, { timeout: 5000 })
    const href = item.getAttribute('href') ?? ''
    expect(href.startsWith('mailto:dev@asinko.com?')).toBe(true)
    const params = new URL(href).searchParams
    expect(params.get('subject')).toBe('Bug report — Asinko beta 0.4.0')
    expect(params.get('body')).toContain('Page: /en/hub/defi\nVersion: 0.4.0\nLanguage: en')
    window.history.pushState({}, '', '/')
  })

  it('logs out from the menu with a session, and offers no log out without one (specs/auth AU-14)', async () => {
    const logOut = vi.fn(async () => {})
    const { unmount } = renderMenu(true, logOut)
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Log out' }, { timeout: 5000 }),
    )
    expect(logOut).toHaveBeenCalledOnce()
    unmount()

    renderMenu(false)
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    await screen.findByRole('menu', {}, { timeout: 5000 })
    expect(screen.queryByRole('menuitem', { name: 'Log out' })).toBeNull()
  })

  it('opens a menu with the language and the dark mode', async () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: 'More options' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(trigger)

    // The first open downloads the lazy menu: give it time.
    expect(await screen.findByRole('menu', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.getByRole('menuitemcheckbox', { name: 'Dark mode' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    // Sign up only without a session.
    expect(screen.queryByRole('menuitem', { name: 'Sign up' })).toBeNull()
  })

  it('switches the language on the same page, keeping the filters (H-27)', async () => {
    setPathname('/')
    window.history.replaceState(null, '', '/?community=BTC')
    renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Español' }))
    expect(router.replace).toHaveBeenCalledWith('/?community=BTC', { locale: 'es' })
    // With a session, the account's emails too (specs/launch-0104 LA-56).
    expect(saveLocale).toHaveBeenCalledWith('es')
    window.history.replaceState(null, '', '/')
  })

  it('saves no language without a session', async () => {
    saveLocale.mockClear()
    setPathname('/')
    renderMenu(false)
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Português' }))
    expect(router.replace).toHaveBeenCalledWith('/', { locale: 'pt' })
    expect(saveLocale).not.toHaveBeenCalled()
  })

  it('turns the dark mode on', async () => {
    renderMenu()
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Dark mode' }))
    await vi.waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    document.documentElement.classList.remove('dark')
  })

  it('leaves Sign up out of the menu from md, where the bar shows it (HR-04)', async () => {
    const real = window.matchMedia
    window.matchMedia = (query: string) => ({ ...real(query), matches: true })
    try {
      renderMenu(false)
      await userEvent.click(screen.getByRole('button', { name: 'More options' }))
      await screen.findByRole('menu')
      expect(screen.queryByRole('menuitem', { name: 'Sign up' })).toBeNull()
    } finally {
      window.matchMedia = real
    }
  })

  it('offers Sign up without a session (HR-04)', async () => {
    renderMenu(false)
    await userEvent.click(screen.getByRole('button', { name: 'More options' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign up' }))
    expect(await screen.findByRole('dialog', { name: 'Join Asinko' })).toBeInTheDocument()
  })

  it('closes with Escape and gives the focus back to the trigger', async () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: 'More options' })
    await userEvent.click(trigger)
    await screen.findByRole('menu')
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(trigger).toHaveFocus()
  })
})
