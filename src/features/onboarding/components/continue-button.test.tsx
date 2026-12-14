import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContinueButton } from './continue-button'

const HINT = 'Pick at least one topic.'

function renderForm(checked: boolean) {
  const submit = vi.fn((event: SubmitEvent) => event.preventDefault())
  render(
    <form>
      <input type="checkbox" name="topics" aria-label="Crypto" defaultChecked={checked} />
      <ContinueButton label="Continue" hint={HINT} field="topics" initialCount={checked ? 1 : 0} />
    </form>,
  )
  screen.getByRole('button').closest('form')!.addEventListener('submit', submit)
  return submit
}

describe('ContinueButton (specs/onboarding OB-05)', () => {
  it('stays focusable but does not send with nothing picked, and says why', async () => {
    const submit = renderForm(false)
    const button = screen.getByRole('button', { name: 'Continue' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(button)
    expect(submit).not.toHaveBeenCalled()
    expect(screen.getByText(HINT)).toBeInTheDocument()
    expect(button).toHaveAccessibleDescription(HINT)
  })

  it('sends once something is picked, and the hint goes', async () => {
    const submit = renderForm(false)
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Crypto' }))
    expect(screen.queryByText(HINT)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(submit).toHaveBeenCalledOnce()
  })

  it('reads what was already picked when it loads', () => {
    renderForm(true)
    expect(screen.getByRole('button', { name: 'Continue' })).not.toHaveAttribute('aria-disabled')
  })
})
