import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ThesisDisclaimer } from './thesis-disclaimer'

describe('ThesisDisclaimer (specs/launch-0104 LA-16, LA-18, Q6)', () => {
  it('says a thesis is its author’s opinion', () => {
    renderWithIntl(<ThesisDisclaimer />)
    expect(
      screen.getByText(
        'This is the author’s opinion, not financial advice. The author may hold a position in this asset.',
      ),
    ).toBeInTheDocument()
  })

  it('says it of all of them on an asset’s page, in English in every language', () => {
    renderWithIntl(<ThesisDisclaimer scope="asset" />, { locale: 'pt' })
    // Marked English, so a screen reader uses an English voice (WCAG 3.1.2).
    expect(
      screen.getByText('Theses here are their authors’ opinions, not financial advice.'),
    ).toHaveAttribute('lang', 'en')
  })

  it('needs no language mark on an English page', () => {
    renderWithIntl(<ThesisDisclaimer />)
    expect(screen.getByText(/not financial advice/)).not.toHaveAttribute('lang')
  })
})
