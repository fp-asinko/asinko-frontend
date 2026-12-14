import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { TopicChips } from './topic-chips'

describe('TopicChips', () => {
  it('names each topic from messages, or the backend’s name, and checks the picked ones', () => {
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
    expect(screen.getByRole('checkbox', { name: 'Crypto' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Tema nuevo' })).not.toBeChecked()
  })
})
