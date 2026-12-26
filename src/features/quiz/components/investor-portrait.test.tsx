import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InvestorPortrait } from './investor-portrait'

const PHOTO = 'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/quiz/a.jpg'

describe('InvestorPortrait (specs/investor-quiz Q3)', () => {
  it('draws the sepia "?" without a photo, hidden from screen readers', () => {
    const { container } = render(<InvestorPortrait photoUrl={null} alt="Warren" size={168} />)
    expect(container.querySelector('[data-slot="mystery-mark"]')).toHaveTextContent('?')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows the photo, named in the result and decorative in the preview', () => {
    const { rerender, container } = render(
      <InvestorPortrait photoUrl={PHOTO} alt="Warren" size={168} />,
    )
    expect(screen.getByRole('img', { name: 'Warren' })).toHaveClass('sepia', 'rounded-full')
    rerender(<InvestorPortrait photoUrl={PHOTO} size={56} />)
    expect(screen.queryByRole('img', { name: 'Warren' })).not.toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })
})
