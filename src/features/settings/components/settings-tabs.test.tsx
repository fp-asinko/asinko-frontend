import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SettingsTabs } from './settings-tabs'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('SettingsTabs (specs/profile-menu PM-08)', () => {
  it('links the three tabs and marks the current one', () => {
    renderWithIntl(<SettingsTabs locale="es" active="preferences" />, { locale: 'es' })
    const nav = screen.getByRole('navigation', { name: 'Secciones de ajustes' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((each) => each.getAttribute('href'))).toEqual([
      '/ajustes',
      '/ajustes?tab=preferences',
      '/ajustes?tab=notifications',
    ])
    expect(links[1]).toHaveAttribute('aria-current', 'page')
    expect(links[0]).not.toHaveAttribute('aria-current')
  })
})
