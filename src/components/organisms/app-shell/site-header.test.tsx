import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { ComposeContext } from '@/components/organisms/compose'
import { renderWithIntl } from '@/test/render-with-intl'
import { SiteHeader } from './site-header'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

function renderHeader(signedIn = true, version?: string) {
  return renderWithIntl(
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <AuthGateProvider signedIn={signedIn}>
        <SiteHeader
          menu={<button type="button">menu</button>}
          bell={<button type="button">Notifications, 3 unread</button>}
          profileName={signedIn ? 'maria' : null}
          search={<button type="button">Search tickers</button>}
          searchIcon={<button type="button">Search</button>}
          version={version}
        />
      </AuthGateProvider>
    </ThemeProvider>,
  )
}

describe('SiteHeader (H-05)', () => {
  it('is the banner landmark with the logo linking home', () => {
    renderHeader()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    const logo = screen.getByRole('img', { name: 'Asinko, go to home' })
    expect(logo.closest('a')).toHaveAttribute('href', '/')
  })

  it('says beta and the version by the logo, outside its link (specs/beta BT-01, BT-04)', () => {
    renderHeader(true, '0.4.0')
    const label = screen.getByText('beta 0.4.0')
    expect(label.closest('a')).toBeNull()
    const logo = screen.getByRole('img', { name: 'Asinko, go to home' })
    expect(logo.closest('a')).toHaveAccessibleName('Asinko, go to home')
  })

  it('has no beta label without a version', () => {
    renderHeader()
    expect(screen.queryByText(/^beta/)).toBeNull()
  })

  it('has the search given by the layout, without tokens (specs/search SR-01, HR-02)', () => {
    renderHeader()
    expect(screen.queryByRole('button', { name: 'Tokens' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Search tickers' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
  })

  it('has the notifications’ bell with a session (specs/notifications-center NC-01)', () => {
    renderHeader()
    expect(screen.getByRole('button', { name: 'Notifications, 3 unread' })).toBeInTheDocument()
  })

  it('opens your account\'s menu from your photo, without the "⋯" (specs/profile-menu PM-01, PM-05)', () => {
    renderHeader()
    const account = screen.getByRole('button', { name: 'Profile: your account menu' })
    expect(account).toHaveAttribute('aria-haspopup', 'menu')
    expect(account).not.toContainElement(screen.queryByTestId('user-avatar'))
    expect(screen.queryByRole('button', { name: 'More options' })).toBeNull()
    expect(screen.getByRole('button', { name: 'menu' })).toBeInTheDocument()
  })

  it('shows your photo in place of the icon when you have one (HR-02)', () => {
    renderWithIntl(
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <AuthGateProvider signedIn>
          <SiteHeader
            menu={<button type="button">menu</button>}
            profileName="maria"
            profileAvatarUrl="/avatars/maria.png"
          />
        </AuthGateProvider>
      </ThemeProvider>,
    )
    const account = screen.getByRole('button', { name: 'Profile: your account menu' })
    expect(within(account).getByTestId('user-avatar').querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('maria.png'),
    )
  })

  it('keeps language and dark mode in "⋯" without a session (HR-03, PM-05)', () => {
    renderHeader(false)
    expect(screen.getByRole('button', { name: 'More options' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    )
  })

  it('offers Log in and Sign up instead of the profile without a session (G-02)', async () => {
    renderHeader(false)
    expect(screen.queryByRole('button', { name: 'Profile' })).toBeNull()
    // No notifications without an account (Q2).
    expect(screen.queryByRole('button', { name: /Notifications/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Sign up' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('dialog', { name: 'Log in to Asinko' })).toBeInTheDocument()
  })
})

describe('SiteHeader: Create (specs/submit-page SU-02)', () => {
  it('goes to the page to create a post from "+ Create", only with a session (PO, 2026-10-21)', () => {
    for (const signedIn of [true, false]) {
      const { unmount } = renderWithIntl(
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <AuthGateProvider signedIn={signedIn}>
            <ComposeContext value={{ scope: null, setScope: vi.fn() }}>
              <SiteHeader menu={<button type="button">menu</button>} />
            </ComposeContext>
          </AuthGateProvider>
        </ThemeProvider>,
      )
      if (signedIn) {
        expect(screen.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/submit')
      } else {
        // Sign up and Log in say the way in.
        expect(screen.queryByRole('link', { name: 'Create' })).toBeNull()
      }
      unmount()
    }
  })
})
