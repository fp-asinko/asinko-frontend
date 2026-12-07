'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { useId, useTransition } from 'react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { usePathname, useRouter } from '@/i18n/navigation'
import { routing, type Locale } from '@/i18n/routing'

/**
 * Settings' Preferences (specs/profile-menu PM-10): the language, which reloads this same tab in
 * the new one, and dark mode, the same as the account menu's.
 */
export function PreferencesSection() {
  const t = useTranslations('settings.preferences')
  const tCommon = useTranslations('common')
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [, startTransition] = useTransition()
  const languageId = useId()
  const themeId = useId()

  return (
    <div className="flex flex-col divide-y rounded-xl border">
      <section aria-labelledby={languageId} className="flex flex-col gap-2 px-4 py-4">
        <h2 id={languageId} className="type-ui font-semibold">
          {t('language')}
        </h2>
        <RadioGroup
          aria-labelledby={languageId}
          value={locale}
          onValueChange={(value) =>
            // Another locale's word for Settings redirects to its own (Q8).
            startTransition(() =>
              router.replace(`${pathname}${window.location.search}`, { locale: value as Locale }),
            )
          }
          className="gap-0"
        >
          {routing.locales.map((each) => (
            <label
              key={each}
              lang={each}
              className="flex min-h-11 cursor-pointer items-center gap-3 type-ui"
            >
              <RadioGroupItem value={each} />
              {tCommon(`locale.names.${each}`)}
            </label>
          ))}
        </RadioGroup>
      </section>
      <div className="flex items-center justify-between gap-4 px-4 py-4">
        <span className="flex flex-col">
          <label htmlFor={themeId} className="type-ui font-semibold">
            {t('theme')}
          </label>
          <span className="type-meta text-muted-foreground">{t('themeHint')}</span>
        </span>
        <Switch
          id={themeId}
          checked={resolvedTheme === 'dark'}
          onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
        />
      </div>
    </div>
  )
}
