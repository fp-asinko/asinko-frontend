import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import { MembershipRow } from './membership-row'
import { NextStepButton } from './next-step-button'

vi.mock('@/lib/communities/join-community.action', () => ({
  joinCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))
vi.mock('@/lib/communities/leave-community.action', () => ({
  leaveCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))

function renderStep(busy = false) {
  const onNext = vi.fn()
  renderWithIntl(
    <JoinedProvider>
      <ul>
        <MembershipRow slug="macro" handle="#macro" kind="join" avatar={null}>
          #macro
        </MembershipRow>
      </ul>
      <NextStepButton slugs={['macro']} label="Continue" onNext={onNext} busy={busy} />
    </JoinedProvider>,
  )
  return { onNext }
}

describe('NextStepButton (specs/onboarding OB3-13, OB3-16)', () => {
  it('says Skip for now until one is joined, then the step’s label', async () => {
    const { onNext } = renderStep()
    await userEvent.click(screen.getByRole('button', { name: 'Skip for now' }))
    expect(onNext).toHaveBeenCalledOnce()

    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onNext).toHaveBeenCalledTimes(2)

    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(screen.getByRole('button', { name: 'Skip for now' })).toBeInTheDocument()
  })

  it('waits while the onboarding ends', async () => {
    const { onNext } = renderStep(true)
    const button = screen.getByRole('button', { name: 'Skip for now' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(button)
    expect(onNext).not.toHaveBeenCalled()
  })
})
