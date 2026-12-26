import { UserRoundIcon } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { EmptyState } from '@/components/organisms/empty-state'
import { Link } from '@/i18n/navigation'
import { getOrThrow } from '@/lib/api'
import { getQuizContent, getQuizProgressOf } from '../lib/quiz-api'
import type { QuizProgress } from '../quiz.types'
import { PRIMARY_PILL } from './pills'
import { QuizRunner } from './quiz-runner'

/**
 * The quiz's page content (specs/investor-quiz § 4): the content and the progress in parallel.
 * Without content, the page's error; empty, it says so. Without progress, it starts as if nothing
 * were answered: the first save brings it back.
 */
export async function QuizView({ viewer }: { viewer: { id: string; username: string } }) {
  const [content, progress] = await Promise.all([getQuizContent(), getQuizProgressOf(viewer.id)])
  const data = getOrThrow(content)
  const profilePath = `/user/${viewer.username}`

  if (data.questions.length === 0) {
    const t = await getTranslations('quiz')
    // EmptyState's title is a paragraph: the page keeps its h1.
    return (
      <>
        <h1 className="sr-only">{t('metaTitle')}</h1>
        <EmptyState
          icon={<UserRoundIcon />}
          title={t('empty.title')}
          description={t('empty.body')}
          action={
            <Link href={profilePath} className={PRIMARY_PILL}>
              {t('result.profile')}
            </Link>
          }
        />
      </>
    )
  }

  const empty: QuizProgress = {
    answered: 0,
    total: data.questions.length,
    answers: {},
    preview: null,
    result: null,
  }
  return (
    <QuizRunner
      content={data}
      initialProgress={progress.ok ? progress.data : empty}
      profilePath={profilePath}
    />
  )
}
