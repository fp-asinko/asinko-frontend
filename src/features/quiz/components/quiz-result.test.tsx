import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizResult } from './quiz-result'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const result = {
  investor: {
    name: 'Warren',
    description: 'Patient.',
    photoUrl: 'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/quiz/w.jpg',
    photoLicense: 'CC BY 2.0',
  },
  pct: 88,
  you: { risk: 70 },
  investorProfile: { risk: 80 },
  ranking: [{ slug: 'w', name: 'Warren', pct: 88 }],
}
const dimensions = [{ slug: 'risk', name: 'Risk', leftLabel: 'L', rightLabel: 'R' }]

function renderResult(onRedo = vi.fn().mockResolvedValue(true)) {
  renderWithIntl(
    <QuizResult result={result} dimensions={dimensions} profilePath="/user/ana" onRedo={onRedo} />,
  )
  return onRedo
}

describe('QuizResult (specs/investor-quiz QZ-11 to QZ-13)', () => {
  it('shows the investor, the photo with its license, the dimensions and the ranking', () => {
    renderResult()
    expect(screen.getByRole('heading', { level: 1, name: 'Warren' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Warren' })).toBeInTheDocument()
    expect(screen.getByText('Photo: CC BY 2.0')).toBeInTheDocument()
    expect(screen.getAllByText('88% alike')).toHaveLength(2)
    expect(screen.getByText('You: 70. Warren: 80.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See my profile' })).toHaveAttribute(
      'href',
      '/user/ana',
    )
  })

  it('asks before redoing, and redoes', async () => {
    const onRedo = renderResult()
    await userEvent.click(screen.getByRole('button', { name: 'Redo the quiz' }))
    expect(await screen.findByRole('alertdialog', { name: 'Redo the quiz?' })).toBeInTheDocument()
    expect(onRedo).not.toHaveBeenCalled()
    await userEvent.click(await screen.findByRole('button', { name: 'Redo' }))
    expect(onRedo).toHaveBeenCalledOnce()
  })

  it('keeps the confirmation with the error when redoing fails', async () => {
    renderResult(vi.fn().mockResolvedValue(false))
    await userEvent.click(screen.getByRole('button', { name: 'Redo the quiz' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Redo' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We couldn’t start the quiz again. Try again.',
    )
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})
