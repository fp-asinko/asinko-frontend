import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { OnboardingView } from '@/features/auth/onboarding/components/onboarding-view'
import { redirect } from '@/i18n/navigation'
import { safeLocale } from '@/i18n/safe-locale'
import { safeNext } from '@/lib/auth/next'
import { getAccountState } from '@/lib/session'

// The guided onboarding (specs/onboarding): three steps after the welcome step. Outside (main) and
// without loading.tsx, as /welcome: it redirects a guest and an account without a username before
// sending anything (OB-03).
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('onboarding')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

export default async function OnboardingRoute({
  params,
  searchParams,
}: PageProps<'/[locale]/onboarding'>) {
  const locale = safeLocale((await params).locale)
  const query = await searchParams
  // Where it ends (specs/signup-landing): the profile or the page, as the welcome step decided.
  const next = safeNext(query.next, `/${locale}`)

  const state = await getAccountState()
  if (state !== 'ready') {
    // Back here afterwards, with the step and the topics.
    const here = `/${locale}/onboarding?${new URLSearchParams(
      Object.entries(query).flatMap(([key, value]) =>
        typeof value === 'string' ? [[key, value]] : [],
      ),
    )}`
    redirect({
      href: { pathname: state === 'guest' ? '/login' : '/welcome', query: { next: here } },
      locale,
    })
  }

  return <OnboardingView query={query} next={next} />
}
