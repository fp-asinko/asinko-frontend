import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { IdentityChoice } from './identity-choice'

function Choice({ onChange = vi.fn() }: { onChange?: (value: string) => void }) {
  const [value, setValue] = useState<'REAL' | 'ALIAS'>('ALIAS')
  return (
    <>
      <span id="label">How you appear</span>
      <IdentityChoice
        labelledBy="label"
        value={value}
        onChange={(next) => {
          setValue(next)
          onChange(next)
        }}
      />
    </>
  )
}

describe('IdentityChoice (specs/onboarding OB3-02, R3-12)', () => {
  it('is a named radio group of two cards, each named by its title and described by its line', () => {
    renderWithIntl(<Choice />)
    expect(screen.getByRole('radiogroup', { name: 'How you appear' })).toBeInTheDocument()
    const alias = screen.getByRole('radio', { name: 'With an alias' })
    expect(alias).toBeChecked()
    expect(alias).toHaveAccessibleDescription('Only your @username')
    expect(screen.getByRole('radio', { name: 'With your name' })).toHaveAccessibleDescription(
      'Real name and photo',
    )
  })

  it('chooses with a tap', async () => {
    const onChange = vi.fn()
    renderWithIntl(<Choice onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'With your name' }))
    expect(onChange).toHaveBeenCalledWith('REAL')
    expect(screen.getByRole('radio', { name: 'With your name' })).toBeChecked()
  })
})
