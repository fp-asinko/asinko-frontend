import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { BUG_REPORT_SEGMENT, bugReportPath, type BugReportSegment } from '@/i18n/bug-report-path'
import { permanentRedirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getViewer } from '@/lib/session'
import { fromPathSchema, HAPPENED_MIN, TEXT_MAX } from '../schemas/bug-report.schema'
import type { BugReportTexts } from '../bug-report.types'
import { BugReportLoader } from './bug-report-loader'

type RawSearchParams = Record<string, string | string[] | undefined>

/** The page someone came from, if it is an internal path (BT-18). */
export function parseFrom(raw: RawSearchParams): string | undefined {
  return fromPathSchema.parse(raw.from)
}

/** The locale's word passes; another one redirects to it, keeping `from` (BT-13). */
export function checkBugReportSegment(
  segment: BugReportSegment,
  locale: Locale,
  raw: RawSearchParams,
) {
  if (BUG_REPORT_SEGMENT[locale] === segment) return
  permanentRedirect({ href: bugReportPath(locale, parseFrom(raw)), locale })
}

/** "Report a bug", never indexed, with its URL in each locale (BT-13). */
export async function bugReportMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'bugReport' })
  const pathOf = (each: Locale) => `/${each}${bugReportPath(each)}`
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
 * Report a bug (specs/beta BT-13 to BT-17): the heading and the form, loaded after the page (zod, seo.md). Its texts are translated here and go down by props:
 * only this page carries them (design § 7).
 */
export async function BugReportPage({ from }: { from?: string }) {
  const t = await getTranslations('bugReport')
  const viewer = await getViewer()
  const texts: BugReportTexts = {
    happened: t('happened'),
    happenedHint: t('happenedHint', { min: HAPPENED_MIN }),
    expected: t('expected'),
    email: t('email'),
    emailHint: t('emailHint'),
    // With a session the username goes too, and it says so (BT-14, BT-15).
    context: viewer ? t('contextSignedIn') : t('context'),
    send: t('send'),
    sending: t('sending'),
    thanks: t('thanks'),
    thanksBody: viewer ? t('thanksBodySignedIn') : t('thanksBody'),
    back: t('back'),
    errors: {
      happened: t('errors.happened', { min: HAPPENED_MIN, max: TEXT_MAX }),
      expected: t('errors.expected', { max: TEXT_MAX }),
      email: t('errors.email'),
      send: t('errors.send'),
    },
  }

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-8 md:px-0 md:pt-0">
      <div className="flex flex-col gap-1">
        <h1 className="type-page-title">{t('title')}</h1>
        <p className="type-post-body text-muted-foreground">{t('intro')}</p>
      </div>
      <BugReportLoader texts={texts} from={from} askEmail={!viewer} />
    </div>
  )
}
