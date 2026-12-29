import 'server-only'
import type { Locale } from 'next-intl'
import { getTranslations } from 'next-intl/server'

/** The `shareImage` messages of a page's card and its text, in the link's language (SC-02, SC-21). */
export async function shareMessages(locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'shareImage' })
  return {
    stat: (key: 'accuracy' | 'resolved' | 'followers' | 'members', count: number) =>
      t(`stat.${key}`, { count }),
    noResolved: t('noResolved'),
    accuracy: (rate: string) => t('accuracy', { rate }),
  }
}
