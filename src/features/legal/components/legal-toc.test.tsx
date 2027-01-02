import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { LegalToc } from './legal-toc'

const SECTIONS = [
  { id: 'who-we-are', title: '1. Who we are' },
  { id: 'your-rights', title: '9. Your rights' },
]

describe('LegalToc (specs/legal-pages-polish LP-08, LP-10)', () => {
  it('starts closed and opens to a link to each section (Q1)', async () => {
    renderWithIntl(<LegalToc sections={SECTIONS} />)
    const trigger = screen.getByRole('button', { name: 'On this page' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link')).toBeNull()

    await userEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const list = screen.getByRole('list')
    expect(list).toHaveAttribute('lang', 'en')
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['1. Who we are', '#who-we-are'],
      ['9. Your rights', '#your-rights'],
    ])
  })

  it('names itself in the URL’s language', () => {
    renderWithIntl(<LegalToc sections={SECTIONS} />, { locale: 'pt' })
    expect(screen.getByRole('button', { name: 'Nesta página' })).toBeInTheDocument()
  })

  it('is not there without sections', () => {
    const { container } = renderWithIntl(<LegalToc sections={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
