import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { BugReportTexts } from '../bug-report.types'
import { BugReportForm } from './bug-report-form'

const { sendBugReport } = vi.hoisted(() => ({ sendBugReport: vi.fn() }))
vi.mock('../actions/send-bug-report.action', () => ({ sendBugReport }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const TEXTS: BugReportTexts = {
  happened: 'What happened?',
  happenedHint: 'At least 10 characters.',
  expected: 'What did you expect? (optional)',
  email: 'Your email (optional)',
  emailHint: 'Only to reply to you.',
  context: 'We also send the page.',
  send: 'Send',
  sending: 'Sending…',
  thanks: 'Thanks! We got your report.',
  thanksBody: 'We read every report.',
  back: 'Back to where you were',
  errors: {
    happened: 'Tell us what happened.',
    expected: 'Up to 2000 characters.',
    email: 'Enter a valid email.',
    send: 'We could not send it.',
  },
}

function renderForm(props: Partial<{ from: string; askEmail: boolean }> = {}) {
  return renderWithIntl(<BugReportForm texts={TEXTS} from="/en/hub/defi" askEmail {...props} />)
}

beforeEach(() => {
  sendBugReport.mockReset()
  sendBugReport.mockResolvedValue({ ok: true, data: null })
})

describe('BugReportForm (specs/beta BT-14 to BT-17)', () => {
  it('sends the answers with the page someone came from, then thanks and the way back', async () => {
    const user = userEvent.setup()
    renderForm()
    expect(screen.getByText('We also send the page.')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/What happened\?/), 'The vote button does nothing')
    await user.type(screen.getByLabelText(/Your email/), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(sendBugReport).toHaveBeenCalledWith({
      happened: 'The vote button does nothing',
      expected: '',
      email: 'ana@example.com',
      website: '',
      from: '/en/hub/defi',
    })
    const thanks = await screen.findByRole('heading', { name: 'Thanks! We got your report.' })
    await waitFor(() => expect(thanks).toHaveFocus())
    expect(screen.getByRole('link', { name: 'Back to where you were' })).toHaveAttribute(
      'href',
      '/en/hub/defi',
    )
  })

  it('goes back to the Home without a page', async () => {
    const user = userEvent.setup()
    renderForm({ from: undefined })
    await user.type(screen.getByLabelText(/What happened\?/), 'The vote button does nothing')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('link', { name: 'Back to where you were' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('asks for an email only without a session', () => {
    renderForm({ askEmail: false })
    expect(screen.queryByLabelText(/Your email/)).not.toBeInTheDocument()
  })

  it('marks an invalid field, focuses it, and sends nothing', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText(/What happened\?/), 'short')
    await user.type(screen.getByLabelText(/Your email/), 'nope')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Tell us what happened.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email.')).toBeInTheDocument()
    expect(screen.getByLabelText(/What happened\?/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText(/What happened\?/)).toHaveFocus()
    expect(sendBugReport).not.toHaveBeenCalled()
  })

  it('shows the field errors the server returns', async () => {
    const user = userEvent.setup()
    sendBugReport.mockResolvedValue({
      ok: false,
      error: 'bugReport.errors.invalid',
      fieldErrors: { happened: ['bugReport.errors.happened'] },
    })
    renderForm()
    await user.type(screen.getByLabelText(/What happened\?/), 'The vote button does nothing')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('Tell us what happened.')).toBeInTheDocument()
    expect(screen.getByLabelText(/What happened\?/)).toHaveFocus()
  })

  it('keeps what was written when sending fails, and can not send twice meanwhile', async () => {
    const user = userEvent.setup()
    let resolve: (value: unknown) => void = () => {}
    sendBugReport.mockReturnValue(new Promise((done) => (resolve = done)))
    renderForm()
    await user.type(screen.getByLabelText(/What happened\?/), 'The vote button does nothing')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    // aria-disabled keeps the focus on the button while it sends (WCAG 2.4.3).
    const sending = await screen.findByRole('button', { name: 'Sending…' })
    expect(sending).toHaveAttribute('aria-disabled', 'true')
    expect(sending).toHaveFocus()
    await user.click(sending)
    expect(sendBugReport).toHaveBeenCalledTimes(1)
    resolve({ ok: false, error: 'bugReport.errors.send' })

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not send it.')
    expect(screen.getByLabelText(/What happened\?/)).toHaveValue('The vote button does nothing')
    expect(screen.getByRole('button', { name: 'Send' })).not.toHaveAttribute('aria-disabled')
  })
  it('numbers the steps and counts the characters near the limit (BT-24)', async () => {
    const user = userEvent.setup()
    renderForm()
    expect(screen.getByLabelText(/Step 1 of 3/)).toBe(screen.getByLabelText(/What happened\?/))
    expect(screen.queryByText(/\/2000$/)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText(/What happened\?/))
    await user.paste('a'.repeat(1700))
    const counter = screen.getByText('1700/2000')
    expect(screen.getByLabelText(/What happened\?/)).toHaveAccessibleDescription(
      expect.stringContaining('1700/2000'),
    )
    expect(counter).toBeInTheDocument()
  })

  it('numbers two steps with a session', () => {
    renderForm({ askEmail: false })
    expect(screen.getByLabelText(/Step 2 of 2/)).toBe(screen.getByLabelText(/What did you expect/))
  })
})
