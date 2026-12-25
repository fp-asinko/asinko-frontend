import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { JoinedProvider, useJoined } from './joined'

function Probe() {
  const joined = useJoined()
  return (
    <>
      <p>{joined.joinedSlugs.join(',')}</p>
      <button onClick={() => joined.mark('macro')}>join macro</button>
      <button onClick={() => joined.mark('defi')}>join defi</button>
      <button onClick={() => joined.markLeft('macro')}>leave macro</button>
      <button onClick={() => joined.unmark('defi')}>forget defi</button>
    </>
  )
}

describe('JoinedProvider', () => {
  it('lists what was joined in the visit, in the order joined (specs/onboarding OB3-12)', async () => {
    render(
      <JoinedProvider>
        <Probe />
      </JoinedProvider>,
    )
    const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
    await click('join macro')
    await click('join defi')
    expect(screen.getByText('macro,defi')).toBeInTheDocument()
    await click('leave macro')
    expect(screen.getByText('defi')).toBeInTheDocument()
    await click('join macro')
    expect(screen.getByText('defi,macro')).toBeInTheDocument()
    await click('forget defi')
    expect(screen.getByText('macro')).toBeInTheDocument()
  })
})
