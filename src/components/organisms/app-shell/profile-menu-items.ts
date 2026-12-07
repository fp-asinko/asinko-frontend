import { FileTextIcon, PencilIcon, SettingsIcon, TrophyIcon, type LucideIcon } from 'lucide-react'
import type { Locale } from '@/i18n/routing'
import { settingsPath } from '@/i18n/settings-path'
import { submitPath } from '@/i18n/submit-path'

export type ProfileLink = {
  key: 'editProfile' | 'drafts' | 'achievements' | 'settings'
  href: string
  icon: LucideIcon
}

/**
 * The menu's links (specs/profile-menu PM-03), the same for the dropdown and the phone's panel.
 * Edit profile and Drafts open their window on arrival (§ 4). Paths without the locale: the
 * localized Link adds it.
 */
export function profileLinks(
  locale: Locale,
  username: string,
): { profile: string; links: ProfileLink[] } {
  const profile = `/user/${encodeURIComponent(username)}`
  return {
    profile,
    links: [
      { key: 'editProfile', href: `${profile}?edit=1`, icon: PencilIcon },
      { key: 'drafts', href: `${submitPath(locale)}?drafts=1`, icon: FileTextIcon },
      { key: 'achievements', href: `${profile}/achievements`, icon: TrophyIcon },
      { key: 'settings', href: settingsPath(locale), icon: SettingsIcon },
    ],
  }
}
