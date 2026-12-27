import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ChoiceGroup } from './choice-group'

const OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'HIGH', label: 'High' },
] as const

function Group({
  onChange = vi.fn(),
  invalid = false,
  required = false,
  size,
}: {
  onChange?: (value: string) => void
  invalid?: boolean
  required?: boolean
  size?: 'md' | 'sm' | 'grid' | 'list'
}) {
  const [value, setValue] = useState<'LOW' | 'HIGH' | undefined>(undefined)
  return (
    <>
      <span id="label">Conviction</span>
      <ChoiceGroup
        labelledBy="label"
        describedBy="help"
        options={OPTIONS}
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
        invalid={invalid}
        required={required}
        size={size}
      />
      <p id="help">How sure you are</p>
    </>
  )
}

describe('ChoiceGroup (specs/thesis-create TC-05, TC-07)', () => {
  it('is a named radio group, none chosen at first, chosen with a tap', async () => {
    const onChange = vi.fn()
    render(<Group onChange={onChange} />)
    const group = screen.getByRole('radiogroup', { name: 'Conviction' })
    expect(group).toHaveAccessibleDescription('How sure you are')
    expect(screen.getByRole('radio', { name: 'Low' })).not.toBeChecked()

    await userEvent.click(screen.getByText('High'))
    expect(onChange).toHaveBeenCalledWith('HIGH')
    expect(screen.getByRole('radio', { name: 'High' })).toBeChecked()
  })

  it('moves with the arrows', async () => {
    const onChange = vi.fn()
    render(<Group onChange={onChange} />)
    await userEvent.click(screen.getByText('Low'))
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith('HIGH')
  })

  it('says it is invalid, and required', () => {
    render(<Group invalid required />)
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('radiogroup')).toBeRequired()
  })

  it('lays the pills in two columns, still a radio group (specs/onboarding R3-12)', async () => {
    const onChange = vi.fn()
    render(<Group onChange={onChange} size="grid" />)
    expect(screen.getByRole('radiogroup', { name: 'Conviction' })).toHaveClass('grid-cols-2')
    await userEvent.click(screen.getByText('Low'))
    expect(screen.getByRole('radio', { name: 'Low' })).toBeChecked()
  })

  it('is still a radio group as a list of boxes (specs/investor-quiz)', async () => {
    render(<Group size="list" />)
    await userEvent.click(screen.getByText('High'))
    expect(screen.getByRole('radio', { name: 'High' })).toBeChecked()
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getByRole('radio', { name: 'Low' })).toBeChecked()
  })
})
