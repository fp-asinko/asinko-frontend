import { z } from 'zod'
import { SETTINGS_TABS } from '@/i18n/settings-path'

/** `?tab=` (specs/profile-menu Q8): an unknown one is Account, never a 404. */
export const settingsTabSchema = z.enum(SETTINGS_TABS).catch('account')
