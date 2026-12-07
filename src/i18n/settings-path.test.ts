// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { SETTINGS_SEGMENT, settingsPath } from './settings-path'

describe('settingsPath (specs/profile-menu Q8)', () => {
  it("uses each locale's word, the tab in the URL but Account's", () => {
    expect(SETTINGS_SEGMENT).toEqual({ en: 'settings', es: 'ajustes', pt: 'configuracoes' })
    expect(settingsPath('es')).toBe('/ajustes')
    expect(settingsPath('en', 'account')).toBe('/settings')
    expect(settingsPath('pt', 'notifications')).toBe('/configuracoes?tab=notifications')
  })
})
