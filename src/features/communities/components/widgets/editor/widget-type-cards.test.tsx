import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { WIDGET_TYPES } from '@/lib/api/contract/widgets'
import { renderWithIntl } from '@/test/render-with-intl'
import { WidgetTypeCards } from './widget-type-cards'

describe('WidgetTypeCards (specs/edit-windows-light EL-09, EL-11)', () => {
  it('shows every type with its name and what it is for, each a button', async () => {
    const onPick = vi.fn()
    renderWithIntl(<WidgetTypeCards types={WIDGET_TYPES} onPick={onPick} firstId="first" />)
    expect(screen.getAllByRole('button')).toHaveLength(6)
    const calendar = screen.getByRole('button', { name: /^Calendar/ })
    expect(calendar).toHaveTextContent('Events for members and visitors.')
    expect(calendar).toHaveClass('min-h-11')
    expect(screen.getAllByRole('button')[0]).toHaveAttribute('id', 'first')
    expect(screen.getByRole('list')).toHaveClass('grid', 'sm:grid-cols-2')
    await userEvent.click(calendar)
    expect(onPick).toHaveBeenCalledWith('CALENDAR')
  })
})
