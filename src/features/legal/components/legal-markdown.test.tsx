import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { LegalMarkdown, legalUrlTransform } from './legal-markdown'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('LegalMarkdown (specs/launch-0104 LA-08, design.md § 1.3)', () => {
  it('renders the headings as the page’s outline, and the whitelisted Markdown', () => {
    const { container } = renderWithIntl(
      <LegalMarkdown>
        {
          '# Terms of Use\n\n## 1. About\n\nSome **bold** and *italic*.\n\n- one\n- two\n\n> note\n\n---'
        }
      </LegalMarkdown>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '1. About' })).toBeInTheDocument()
    expect(screen.getByText('bold').tagName).toBe('STRONG')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(container.querySelector('blockquote')).toHaveTextContent('note')
    expect(container.querySelector('hr')).not.toBeNull()
  })

  it('gives each section its anchor from its title (specs/legal-pages-polish LP-09)', () => {
    renderWithIntl(<LegalMarkdown>{'## 9. Your **rights**\n\nText\n\n### A sub'}</LegalMarkdown>)
    expect(screen.getByRole('heading', { level: 2, name: '9. Your rights' })).toHaveAttribute(
      'id',
      'your-rights',
    )
    expect(screen.getByRole('heading', { level: 3 })).not.toHaveAttribute('id')
  })

  it('renders a table with its header row, scrolling on its own (the privacy and cookie policies)', () => {
    const { container } = renderWithIntl(
      <LegalMarkdown>
        {'| Provider | What it does |\n| --- | --- |\n| Vercel | Hosting |\n| Sentry | Errors |'}
      </LegalMarkdown>,
    )
    const table = screen.getByRole('table')
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'Provider',
      'What it does',
    ])
    expect(screen.getByRole('cell', { name: 'Vercel' })).toBeInTheDocument()
    expect(table.parentElement).toHaveClass('overflow-x-auto')
    expect(container.textContent).not.toContain('|')
  })

  it('links a bare email address to write to it', () => {
    renderWithIntl(<LegalMarkdown>{'Write to info@asinko.com.'}</LegalMarkdown>)
    expect(screen.getByRole('link', { name: 'info@asinko.com' })).toHaveAttribute(
      'href',
      'mailto:info@asinko.com',
    )
  })

  it('never renders raw HTML nor images', () => {
    const { container } = renderWithIntl(
      <LegalMarkdown>
        {'Hi <script>alert(1)</script> ![x](https://evil.example/x.png)'}
      </LegalMarkdown>,
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  it('links this site’s pages with the localized Link, and mail and the web with rel', () => {
    renderWithIntl(
      <LegalMarkdown>
        {
          'Our [Privacy Policy](/privacy), [mail](mailto:info@asinko.com) and [site](https://asinko.com).'
        }
      </LegalMarkdown>,
    )
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'mail' })).toHaveAttribute(
      'href',
      'mailto:info@asinko.com',
    )
    expect(screen.getByRole('link', { name: 'site' })).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('turns any other scheme, and a path that leaves the site, into plain text', () => {
    renderWithIntl(
      <LegalMarkdown>{'[bad](javascript:alert(1)) and [away](//evil.example)'}</LegalMarkdown>,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText(/bad/)).toBeInTheDocument()
    expect(legalUrlTransform('data:text/html,x')).toBe('')
    expect(legalUrlTransform('not a url')).toBe('')
  })
})
