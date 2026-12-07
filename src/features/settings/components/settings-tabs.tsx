import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { SETTINGS_TABS, settingsPath, type SettingsTab } from '@/i18n/settings-path'
import { cn } from '@/lib/utils'

/** Settings' tabs (specs/profile-menu PM-08): links, each its own URL, as the search's. */
export function SettingsTabs({ locale, active }: { locale: Locale; active: SettingsTab }) {
  const t = useTranslations('settings.tabs')
  return (
    <nav
      aria-label={t('label')}
      className="-mx-4 [scrollbar-width:none] overflow-x-auto px-4 md:mx-0 md:px-0"
    >
      <ul className="flex w-max gap-2 py-1">
        {SETTINGS_TABS.map((tab) => (
          <li key={tab}>
            <Link
              href={settingsPath(locale, tab)}
              aria-current={tab === active ? 'page' : undefined}
              className={cn(
                'inline-flex h-9 tap items-center rounded-full px-4 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                tab === active
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-foreground hover:bg-muted-hover',
              )}
            >
              {t(tab)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
