import type { Metadata } from 'next'
// By their paths, not the features' index: the index also brings what other pages use (seo.md).
import { NotificationSettingsLoader } from '@/features/notifications/components/notification-settings-loader'
import {
  checkSettingsSegment,
  parseSettingsTab,
  SettingsPage,
  settingsMetadata,
} from '@/features/settings/components/settings-page'
import { safeLocale } from '@/i18n/safe-locale'

// Settings (specs/profile-menu PM-08): /en/settings, /es/ajustes, /pt/configuracoes; another
// locale's word redirects (Q8). Outside (main) and without loading.tsx: a real 308.
export async function generateMetadata({
  params,
  searchParams,
}: PageProps<'/[locale]/configuracoes'>): Promise<Metadata> {
  const { locale } = await params
  return settingsMetadata(safeLocale(locale), await searchParams)
}

export default async function SettingsRoute({
  params,
  searchParams,
}: PageProps<'/[locale]/configuracoes'>) {
  const locale = safeLocale((await params).locale)
  const raw = await searchParams
  checkSettingsSegment('configuracoes', locale, raw)
  // The page joins both features: Settings and the notifications' preferences (design § 1).
  return (
    <SettingsPage
      locale={locale}
      tab={parseSettingsTab(raw)}
      notifications={<NotificationSettingsLoader />}
    />
  )
}
