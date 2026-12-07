import { UserRoundCogIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { GateButtons } from '@/components/organisms/auth-gate'
import { EmptyState } from '@/components/organisms/empty-state'
import { permanentRedirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import {
  SETTINGS_SEGMENT,
  settingsPath,
  type SettingsSegment,
  type SettingsTab,
} from '@/i18n/settings-path'
import { getAccountEmail } from '@/lib/auth/account-email'
import { getViewer } from '@/lib/session'
import { settingsTabSchema } from '../schemas/settings-params.schema'
import { ChangePasswordButton, LogOutButton } from './account-actions'
import { PreferencesSection } from './preferences-section'
import { SettingsTabs } from './settings-tabs'

type RawSearchParams = Record<string, string | string[] | undefined>

export function parseSettingsTab(raw: RawSearchParams): SettingsTab {
  return settingsTabSchema.parse(raw.tab)
}

/** The locale's word passes; another one redirects to it with its tab (Q8), as the search. */
export function checkSettingsSegment(
  segment: SettingsSegment,
  locale: Locale,
  raw: RawSearchParams,
) {
  if (SETTINGS_SEGMENT[locale] === segment) return
  permanentRedirect({ href: settingsPath(locale, parseSettingsTab(raw)), locale })
}

/** "Settings", never indexed, with its URL in each locale (PM-12). */
export async function settingsMetadata(locale: Locale, raw: RawSearchParams): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'settings' })
  const tab = parseSettingsTab(raw)
  const pathOf = (each: Locale) => `/${each}${settingsPath(each, tab)}`
  return {
    title: t('title'),
    robots: { index: false, follow: false },
    alternates: {
      canonical: pathOf(locale),
      languages: {
        en: pathOf('en'),
        es: pathOf('es'),
        pt: pathOf('pt'),
        'x-default': pathOf('en'),
      },
    },
  }
}

/**
 * Settings (specs/profile-menu PM-08 to PM-11): the heading, the tabs and the active tab. Without
 * a session, how to get in. Notifications is the notifications feature's: the page hands it in.
 */
export async function SettingsPage({
  locale,
  tab,
  notifications,
}: {
  locale: Locale
  tab: SettingsTab
  notifications: ReactNode
}) {
  const t = await getTranslations('settings')
  const viewer = await getViewer()

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 md:px-0 md:pt-0">
      <h1 className="type-page-title">{t('title')}</h1>
      {!viewer ? (
        <EmptyState
          icon={<UserRoundCogIcon />}
          title={t('gateTitle')}
          description={t('gateBody')}
          action={<GateButtons className="justify-center" />}
        />
      ) : (
        <>
          <SettingsTabs locale={locale} active={tab} />
          {tab === 'account' && <AccountSection />}
          {tab === 'preferences' && <PreferencesSection />}
          {tab === 'notifications' && (
            // Its title for the outline: the panel's sections are h3 (WCAG 1.3.1).
            <section aria-labelledby="settings-notifications" className="rounded-xl border p-2">
              <h2 id="settings-notifications" className="sr-only">
                {t('tabs.notifications')}
              </h2>
              {notifications}
            </section>
          )}
        </>
      )}
    </div>
  )
}

/** Account (PM-09): the email, changing the password and logging out. */
async function AccountSection() {
  const t = await getTranslations('settings.account')
  const email = await getAccountEmail()
  return (
    <div className="flex flex-col divide-y rounded-xl border">
      <Row title={t('email')}>
        <p className={email ? 'type-ui break-all' : 'type-meta text-muted-foreground'}>
          {email ?? t('emailUnavailable')}
        </p>
      </Row>
      <Row title={t('password')} hint={t('passwordHint')}>
        <ChangePasswordButton />
      </Row>
      <Row title={t('session')}>
        <LogOutButton />
      </Row>
    </div>
  )
}

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 px-4 py-4">
      <h2 className="type-ui font-semibold">{title}</h2>
      {hint && <p className="type-meta text-muted-foreground">{hint}</p>}
      {children}
    </section>
  )
}
