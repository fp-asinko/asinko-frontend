import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { HintCard } from './hint-card'

describe('HintCard (specs/onboarding OB3-07)', () => {
  it('says there is a resemblance, without saying with whom, and takes the focus', () => {
    renderWithIntl(<HintCard />)
    const title = screen.getByRole('heading', { name: 'You resemble a great investor' })
    expect(title).toHaveFocus()
    expect(
      screen.getByRole('region', { name: 'You resemble a great investor' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Soon you’ll be able to find out who.')).toBeInTheDocument()
    expect(screen.getByText(/it’s a game/i)).toBeInTheDocument()
    // Never a face: the portrait is a drawn "?", hidden from the screen reader.
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText(/%/)).not.toBeInTheDocument()
  })
})
