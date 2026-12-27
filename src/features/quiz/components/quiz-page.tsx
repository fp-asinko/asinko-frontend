import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { LeftColumnScope } from '@/components/organisms/app-shell/left-column-toggle'
import { PageColumns } from '@/components/organisms/app-shell/page-columns'
import { permanentRedirect, redirect } from '@/i18n/navigation'
import { QUIZ_SEGMENT, quizPath, type QuizSegment } from '@/i18n/quiz-path'
import type { Locale } from '@/i18n/routing'
import { LEFT_COLUMN_SUBMIT_COOKIE, submitOpen } from '@/lib/left-column'
import { isQuizEnabled } from '@/lib/quiz-flag'
import { getAccountState, getViewer } from '@/lib/session'
import { QuizView } from './quiz-view'

/**
 * Off, the page does not exist (QZ-01, Q5): a 404. On, the locale's word passes and another one
 * redirects to it (308), as Settings.
 */
export function checkQuizSegment(segment: QuizSegment, locale: Locale) {
  if (!isQuizEnabled()) notFound()
  if (QUIZ_SEGMENT[locale] !== segment) permanentRedirect({ href: quizPath(locale), locale })
}

/** Personal, and while the flag is off it does not exist: never indexed. */
export async function quizMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'quiz' })
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * The quiz's page (specs/investor-quiz § 4): only with an account, back here after logging in
 * (QZ-02). Inside the shell, the left column folded as to write a post (it shares that choice).
 */
export async function QuizPage({ locale }: { locale: Locale }) {
  const state = await getAccountState()
  const viewer = state === 'ready' ? await getViewer() : null
  if (!viewer) {
    redirect({
      href: {
        pathname: state === 'guest' ? '/login' : '/welcome',
        query: { next: `/${locale}${quizPath(locale)}` },
      },
      locale,
    })
    return null
  }
  return (
    <PageColumns>
      <LeftColumnScope
        initialOpen={submitOpen((await cookies()).get(LEFT_COLUMN_SUBMIT_COOKIE)?.value)}
      />
      {/* As tall as the screen under the top bar from md, as the onboarding's modal: the question in
          the middle, Previous and Next at the bottom. Without the main's own padding (24 px on top,
          32 below), which would make the page scroll with room to spare. From lg it starts level
          with the right column's first card, 14 px under the top bar (Juan, 2026-12-27). */}
      <div className="mx-auto flex w-full max-w-xl flex-col px-4 py-6 md:min-h-[calc(100dvh-3.75rem-1px-3.5rem)] md:py-10 lg:-mt-2.5 lg:min-h-[calc(100dvh-3.75rem-1px-2.875rem)] lg:pt-0">
        <QuizView viewer={viewer} />
      </div>
    </PageColumns>
  )
}
