import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SearchSurface } from './search-surface'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/preview-search.action', () => ({ previewSearchAction: vi.fn() }))

function renderSurface(open: boolean) {
  const onOpenChange = vi.fn()
  const trigger = document.createElement('button')
  document.body.append(trigger)
  renderWithIntl(
    <SearchSurface
      mode="panel"
      open={open}
      initialText="bt"
      onOpenChange={onOpenChange}
      returnFocusTo={{ current: trigger }}
    />,
  )
  return { onOpenChange, trigger }
}

describe('SearchSurface (specs/search SR-01, SR-04)', () => {
  it('draws nothing while closed', () => {
    renderSurface(false)
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('opens the panel with what was typed on the pill', () => {
    renderSurface(true)
    expect(screen.getByRole('combobox', { name: 'Search' })).toHaveValue('bt')
  })

  it('closes on the second Esc, giving the focus back to the pill', async () => {
    const { onOpenChange, trigger } = renderSurface(true)
    await userEvent.keyboard('{Escape}{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(trigger).toHaveFocus()
  })
})
