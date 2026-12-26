import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { HintCard } from './hint-card'

const gate = vi.hoisted(() => ({ close: vi.fn(), dialog: null as null | { close: () => void } }))
vi.mock('@/components/organisms/auth-gate', () => ({ useGateDialog: () => gate.dialog }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

describe('HintCard (specs/onboarding OB3-07)', () => {
  it('says there is a resemblance, without saying with whom, and takes the focus', () => {
    renderWithIntl(<HintCard />)
    const title = screen.getByRole('heading', { name: 'You resemble a great investor' })
    expect(title).toHaveFocus()
    expect(
      screen.getByRole('region', { name: 'You resemble a great investor' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Soon you’ll be able to find out who.')).toBeInTheDocument()
    expect(screen.getByText(/it’s a game/i)).toBeInTheDocument()
    // Never a face: the portrait is a drawn "?", hidden from the screen reader.
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText(/%/)).not.toBeInTheDocument()
  })

  it('stays as before without the quiz (specs/investor-quiz QZ-16)', () => {
    renderWithIntl(<HintCard quiz={null} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it("points to the quiz with the backend's total, closing the modal (QZ-14)", async () => {
    gate.dialog = { close: gate.close }
    renderWithIntl(<HintCard quiz={{ total: 50 }} />, { locale: 'es' })
    expect(
      screen.getByText('Para saberlo, completa el cuestionario desde tu perfil, cuando quieras.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Pronto podrás descubrir con quién.')).not.toBeInTheDocument()
    const link = screen.getByRole('link', {
      name: 'Cuestionario completo 50 preguntas · unos 10 minutos',
    })
    expect(link).toHaveAttribute('href', '/cuestionario')
    await userEvent.click(link)
    expect(gate.close).toHaveBeenCalledOnce()
    gate.dialog = null
  })
})
