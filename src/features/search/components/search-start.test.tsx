import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SearchStart } from './search-start'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/preview-search.action', () => ({ previewSearchAction: vi.fn() }))

describe('SearchStart (specs/search SR-21)', () => {
  it('draws the focused field with what can be searched', () => {
    renderWithIntl(<SearchStart />)
    expect(screen.getByRole('combobox', { name: 'Search' })).toHaveFocus()
    expect(screen.getByText('Search assets ($), groups (#), people (@) and posts')).toBeVisible()
  })
})
