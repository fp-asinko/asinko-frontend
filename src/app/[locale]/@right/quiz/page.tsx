import { Suspense } from 'react'
import { QuizRight } from '@/features/quiz/components/quiz-right'
import { SeasonTokensBanner } from '@/features/season-tokens/components/season-tokens-banner'
import {
  NotifyLaunchSkeleton,
  WaitlistNotify,
} from '@/features/season-tokens/components/waitlist-notify'

// The quiz's right column (specs/investor-quiz QZ-22): the Season Tokens banner, as on the Home,
// goes in from here (a feature does not import another), by path (seo.md).
export default function QuizRightPage() {
  return (
    <QuizRight
      banner={
        <SeasonTokensBanner
          notify={
            <Suspense fallback={<NotifyLaunchSkeleton />}>
              <WaitlistNotify />
            </Suspense>
          }
        />
      }
    />
  )
}
