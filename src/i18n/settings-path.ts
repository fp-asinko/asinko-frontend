import type { Locale } from './routing'

/**
 * Settings, by locale (specs/profile-menu Q8): /en/settings, /es/ajustes, /pt/configuracoes. Three
 * folders draw it, as submit/publicar (submit-path.ts). Here and not in a feature: the profile
 * menu, an organism, links to it.
 */
export const SETTINGS_SEGMENT = {
  en: 'settings',
  es: 'ajustes',
  pt: 'configuracoes',
} as const satisfies Record<Locale, string>

export type SettingsSegment = (typeof SETTINGS_SEGMENT)[Locale]

export const SETTINGS_TABS = ['account', 'preferences', 'notifications'] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

/** A path without the locale: the localized Link adds it. Account, the first tab, has no `?tab=`. */
export function settingsPath(locale: Locale, tab?: SettingsTab | null): string {
  const base = `/${SETTINGS_SEGMENT[locale]}`
  return tab && tab !== 'account' ? `${base}?tab=${tab}` : base
}
