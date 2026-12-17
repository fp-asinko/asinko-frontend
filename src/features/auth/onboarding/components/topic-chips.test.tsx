import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { TopicChips } from './topic-chips'

describe('TopicChips', () => {
  it('names each topic as the backend does, and checks the picked ones (backend-answer-1215 BA-04)', () => {
    renderWithIntl(
      <TopicChips
        topics={[
          { slug: 'crypto', name: 'Cripto' },
          { slug: 'unknown-topic', name: 'Tema nuevo' },
        ]}
        picked={['crypto']}
        name="topics"
      />,
    )
    expect(screen.getByRole('group', { name: 'Topics' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Cripto' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Tema nuevo' })).not.toBeChecked()
  })

  it('wraps a long name from the backend, so it never widens the page at 360 px', () => {
    const name = 'A'.repeat(80)
    renderWithIntl(<TopicChips topics={[{ slug: 'long', name }]} picked={[]} name="topics" />)
    expect(screen.getByText(name)).toHaveClass('wrap-anywhere')
    expect(screen.getByRole('checkbox', { name })).toBeInTheDocument()
  })
})
