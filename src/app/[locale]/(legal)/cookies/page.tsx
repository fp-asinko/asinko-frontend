import type { Metadata } from 'next'
// By its path, not the feature's index (seo.md).
import { LegalPage, legalMetadata } from '@/features/legal/components/legal-page'
import { safeLocale } from '@/i18n/safe-locale'

// specs/launch-0104 LA-01: the same path in every language, outside (main) and without
// loading.tsx, so a page not yet published is a real 404 (i18n.md § 404).
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/cookies'>): Promise<Metadata> {
  return legalMetadata('cookies', safeLocale((await params).locale))
}

export default function Page() {
  return <LegalPage slug="cookies" />
}
