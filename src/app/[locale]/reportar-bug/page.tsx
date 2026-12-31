import type { Metadata } from 'next'
// By its path, not the feature's index (seo.md).
import {
  bugReportMetadata,
  BugReportPage,
  checkBugReportSegment,
  parseFrom,
} from '@/features/bug-report/components/bug-report-page'
import { safeLocale } from '@/i18n/safe-locale'

// Report a bug (specs/beta BT-13): /en/report-bug, /es/reportar-bug, /pt/reportar-bug; another
// locale's word redirects. Outside (main) and without loading.tsx: a real 308.
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/reportar-bug'>): Promise<Metadata> {
  return bugReportMetadata(safeLocale((await params).locale))
}

export default async function BugReportRoute({
  params,
  searchParams,
}: PageProps<'/[locale]/reportar-bug'>) {
  const locale = safeLocale((await params).locale)
  const raw = await searchParams
  checkBugReportSegment('reportar-bug', locale, raw)
  return <BugReportPage from={parseFrom(raw)} />
}
