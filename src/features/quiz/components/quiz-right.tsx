import type { ReactNode } from 'react'
import { getViewer } from '@/lib/session'
import { isQuizEnabled } from '@/lib/quiz-flag'
// By its path: the column's index also brings "Recently viewed" (seo.md).
import { RightColumn } from '@/components/organisms/right-column/right-column'
import { getQuizContent, getQuizProgressOf, getQuizStats } from '../lib/quiz-api'
import { initialScreen } from '../lib/quiz-progress'
import { QuizAside } from './quiz-aside'
import { QuizInvestorsCard } from './quiz-investors-card'
import { QuizStatsCard } from './quiz-stats-card'
import { QuizTipsCard } from './quiz-tips-card'

/**
 * The quiz's right column (specs/investor-quiz § 4, QZ-22). On the cover, `banner` (the Season
 * Tokens one, which the route brings: a feature does not import another), "Which one are you?" and
 * who has taken it; on the questions, the panel with the preview and "How to answer" (the banner
 * made it scroll); with the result, its ranking and who
 * has taken it. The content and the progress are the page's own
 * requests (`cache`). Without the flag, a session or
 * the progress, only the footer: the page itself says what happens. A card whose data fails is left
 * out (a secondary section).
 */
export async function QuizRight({ banner }: { banner?: ReactNode }) {
  const viewer = isQuizEnabled() ? await getViewer() : null
  if (!viewer) return <RightColumn />
  const [progress, content, stats] = await Promise.all([
    getQuizProgressOf(viewer.id),
    getQuizContent(),
    getQuizStats(),
  ])
  if (!progress.ok) return <RightColumn />
  const { preview, answered, total } = progress.data
  const investors = content.ok ? content.data.investorCount : 0
  return (
    <RightColumn>
      <QuizAside
        initial={{
          preview,
          answered,
          total,
          ranking: progress.data.result?.ranking ?? null,
          screen: initialScreen(progress.data),
        }}
        cover={
          <>
            {banner}
            {investors > 0 && <QuizInvestorsCard count={investors} />}
            {stats.ok && <QuizStatsCard {...stats.data} />}
          </>
        }
        question={<QuizTipsCard total={total} />}
        result={stats.ok && <QuizStatsCard {...stats.data} />}
      />
    </RightColumn>
  )
}
