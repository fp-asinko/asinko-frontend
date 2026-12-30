import { QuizRight } from '@/features/quiz/components/quiz-right'
import { PromoCarousel } from '@/features/promos/components/promo-carousel'
import { SeasonTokensBanner } from '@/features/season-tokens/components/season-tokens-banner'

// The quiz's right column (specs/investor-quiz QZ-22): the banners, as on the Home
// (specs/promo-carousel PC-11),
// goes in from here (a feature does not import another), by path (seo.md). Without its text and
// its button for now (specs/season-tokens-banner ST-17), as on the Home.
export default function QuizRightPage() {
  return <QuizRight banner={<PromoCarousel tokens={<SeasonTokensBanner />} />} />
}
