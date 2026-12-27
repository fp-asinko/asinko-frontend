import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizCover } from './quiz-cover'

describe('QuizCover (specs/investor-quiz QZ-03)', () => {
  it('says how long it takes with the backend total, and starts', async () => {
    const onStart = vi.fn()
    renderWithIntl(<QuizCover total={50} dimensions={[]} onStart={onStart} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Which great investor are you?' }))
    expect(screen.getByText('50 questions · about 10 minutes')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(onStart).toHaveBeenCalledOnce()
  })

  it('counts the example content too', () => {
    renderWithIntl(<QuizCover total={12} dimensions={[]} onStart={vi.fn()} />, { locale: 'es' })
    expect(screen.getByText('12 preguntas · unos 3 minutos')).toBeInTheDocument()
  })

  it('lists what you will find out: each dimension with its two ends', () => {
    renderWithIntl(
      <QuizCover
        total={12}
        onStart={vi.fn()}
        dimensions={[
          { slug: 'risk', name: 'Risk', leftLabel: 'Careful', rightLabel: 'Bold' },
          { slug: 'horizon', name: 'Horizon', leftLabel: 'Short', rightLabel: 'Long' },
        ]}
      />,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'What you’ll find out' }))
    const items = screen.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Careful to Bold'),
      expect.stringContaining('Short to Long'),
    ])
    expect(items[0]).toHaveTextContent(/^Risk/)
  })

  it('leaves the list out without dimensions', () => {
    renderWithIntl(<QuizCover total={12} dimensions={[]} onStart={vi.fn()} />)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
