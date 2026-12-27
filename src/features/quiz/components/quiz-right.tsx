import { getViewer } from '@/lib/session'
import { isQuizEnabled } from '@/lib/quiz-flag'
// By its path: the column's index also brings "Recently viewed" (seo.md).
import { RightColumn } from '@/components/organisms/right-column/right-column'
import { getQuizProgressOf } from '../lib/quiz-api'
import { initialScreen } from '../lib/quiz-progress'
import { QuizAside } from './quiz-aside'

/**
 * The quiz's right column (specs/investor-quiz § 5): the panel with the preview, then the footer.
 * The progress is the page's own request (`cache`). Without the flag, a session or the progress,
 * only the footer: the page itself says what happens.
 */
export async function QuizRight() {
  const viewer = isQuizEnabled() ? await getViewer() : null
  const progress = viewer ? await getQuizProgressOf(viewer.id) : null
  if (!progress?.ok) return <RightColumn />
  const { preview, answered, total } = progress.data
  return (
    <RightColumn>
      <QuizAside initial={{ preview, answered, total, screen: initialScreen(progress.data) }} />
    </RightColumn>
  )
}
