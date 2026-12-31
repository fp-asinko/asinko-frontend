import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { PersonRow } from './person-row'

const maria = { userId: 'u1', username: 'maria', displayName: 'María Ruiz', avatarUrl: null }

describe('PersonRow (specs/message-compose NM-06)', () => {
  it('shows the name with the handle under it, read as one', async () => {
    const onPick = vi.fn()
    renderWithIntl(<PersonRow person={maria} onPick={onPick} />)
    const row = screen.getByRole('button', { name: 'María Ruiz, @maria' })
    expect(row).toHaveTextContent('María Ruiz')
    expect(row).toHaveTextContent('@maria')
    await userEvent.click(row)
    expect(onPick).toHaveBeenCalledWith(maria)
  })

  it('shows only the handle without a name', () => {
    renderWithIntl(<PersonRow person={{ ...maria, displayName: null }} onPick={vi.fn()} />)
    expect(screen.getByRole('button', { name: '@maria' })).toBeInTheDocument()
    // Once, as the title: no second line repeating it.
    expect(screen.getAllByText('@maria')).toHaveLength(1)
  })
})
