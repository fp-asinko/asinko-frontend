import type { Metadata } from 'next'
// By its path, not the feature's index (seo.md).
import { checkQuizSegment, QuizPage, quizMetadata } from '@/features/quiz/components/quiz-page'
import { safeLocale } from '@/i18n/safe-locale'

// The investor quiz (specs/investor-quiz Q4): /en/quiz, /es/cuestionario, /pt/questionario;
// another locale's word redirects. Outside (main) and without loading.tsx: a real 404 with the
// flag off, a real 308 and the redirect to log in before sending anything.
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/questionario'>): Promise<Metadata> {
  return quizMetadata(safeLocale((await params).locale))
}

export default async function QuizRoute({ params }: PageProps<'/[locale]/questionario'>) {
  const locale = safeLocale((await params).locale)
  checkQuizSegment('questionario', locale)
  return <QuizPage locale={locale} />
}
