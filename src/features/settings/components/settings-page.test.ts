// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { checkSettingsSegment, parseSettingsTab, settingsMetadata } from './settings-page'

vi.mock('@/i18n/navigation', () => ({
  Link: () => null,
  permanentRedirect: ({ href, locale }: { href: string; locale: string }) => {
    throw new Error(`REDIRECT ${locale}${href}`)
  },
}))
vi.mock('next-intl/server', () => ({ getTranslations: async () => (key: string) => key }))
vi.mock('@/lib/session', () => ({ getViewer: vi.fn() }))
vi.mock('@/lib/auth/account-email', () => ({ getAccountEmail: vi.fn() }))
vi.mock('./account-actions', () => ({ ChangePasswordButton: () => null, LogOutButton: () => null }))
vi.mock('./preferences-section', () => ({ PreferencesSection: () => null }))

describe('Settings: its URL (specs/profile-menu PM-08, PM-12, Q8)', () => {
  it('reads the tab, an unknown one is Account', () => {
    expect(parseSettingsTab({ tab: 'notifications' })).toBe('notifications')
    expect(parseSettingsTab({ tab: 'privacy' })).toBe('account')
    expect(parseSettingsTab({})).toBe('account')
  })

  it("lets the locale's word through and redirects the others, with the tab", () => {
    expect(() => checkSettingsSegment('ajustes', 'es', {})).not.toThrow()
    expect(() => checkSettingsSegment('settings', 'es', { tab: 'preferences' })).toThrow(
      'REDIRECT es/ajustes?tab=preferences',
    )
    expect(() => checkSettingsSegment('configuracoes', 'en', {})).toThrow('REDIRECT en/settings')
  })

  it('is never indexed, with its URL in each locale', async () => {
    const metadata = await settingsMetadata('pt', { tab: 'notifications' })
    expect(metadata.robots).toEqual({ index: false, follow: false })
    expect(metadata.alternates).toEqual({
      canonical: '/pt/configuracoes?tab=notifications',
      languages: {
        en: '/en/settings?tab=notifications',
        es: '/es/ajustes?tab=notifications',
        pt: '/pt/configuracoes?tab=notifications',
        'x-default': '/en/settings?tab=notifications',
      },
    })
  })
})
