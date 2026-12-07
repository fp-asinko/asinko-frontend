import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'next-themes'
import { describe, expect, it, vi } from 'vitest'
import { router, setPathname } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { PreferencesSection } from './preferences-section'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

function renderSection() {
  renderWithIntl(
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <PreferencesSection />
    </ThemeProvider>,
  )
}

describe('PreferencesSection (specs/profile-menu PM-10)', () => {
  it('changes the language on this same tab', async () => {
    setPathname('/settings')
    window.history.replaceState(null, '', '/en/settings?tab=preferences')
    renderSection()
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Português' }))
    expect(router.replace).toHaveBeenCalledWith('/settings?tab=preferences', { locale: 'pt' })
  })

  it('turns dark mode on', async () => {
    renderSection()
    const toggle = screen.getByRole('switch', { name: 'Dark mode' })
    expect(toggle).not.toBeChecked()
    await userEvent.click(toggle)
    await vi.waitFor(() => expect(toggle).toBeChecked())
  })
})
