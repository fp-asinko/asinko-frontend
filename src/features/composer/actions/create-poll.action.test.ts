import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/mocks/demo-user'
import { createPoll } from './create-poll.action'

const deps = vi.hoisted(() => ({ getViewer: vi.fn(), createPollAs: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../lib/composer-api', () => ({ createPollAs: deps.createPollAs }))

const COMMUNITY = '00000000-0000-4000-8000-000000001001'
const valid = {
  communityId: COMMUNITY,
  question: 'Does the Fed cut again in March?',
  options: [{ label: 'Yes', description: 'Inflation keeps cooling' }, { label: 'No' }],
  durationDays: 7,
}
const failure = (code: string, errorKey = `api.errors.${code}`) => ({
  ok: false,
  kind: 'expected',
  code,
  errorKey,
  endpoint: 'POST /api/v1/polls',
})

describe('createPoll (specs/poll-create PL-08 to PL-10)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    deps.getViewer.mockResolvedValue(DEMO_USER)
    deps.createPollAs.mockResolvedValue({ ok: true, data: { id: 'new' } })
  })
  afterEach(() => vi.useRealTimers())

  it('rejects invalid input with the key of each field, before anything else', async () => {
    const result = await createPoll({ ...valid, question: '', options: [{ label: 'Yes' }] })
    expect(result).toMatchObject({
      ok: false,
      error: 'composer.errors.invalid',
      fieldErrors: {
        question: ['composer.poll.errors.questionRequired'],
        options: ['composer.poll.errors.optionsMin'],
      },
    })
    expect(deps.getViewer).not.toHaveBeenCalled()
    expect(deps.createPollAs).not.toHaveBeenCalled()
  })

  it('needs a session, checked inside the action', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await createPoll(valid)).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    expect(deps.createPollAs).not.toHaveBeenCalled()
  })

  it('publishes with the userId of the session, never one from the form', async () => {
    const result = await createPoll({ ...valid, userId: 'someone-else' })
    expect(deps.createPollAs).toHaveBeenCalledWith(
      DEMO_USER.id,
      {
        communityId: COMMUNITY,
        question: 'Does the Fed cut again in March?',
        options: [
          { label: 'Yes', description: 'Inflation keeps cooling' },
          { label: 'No', description: undefined },
        ],
        durationDays: 7,
      },
      expect.any(Date),
    )
    expect(result).toEqual({ ok: true, data: { id: 'new' } })
  })

  it("closes the poll its days from now, on the server's clock (PL-06)", async () => {
    vi.useFakeTimers({ now: new Date('2026-12-15T10:30:00.000Z') })
    await createPoll({ ...valid, durationDays: 3 })
    expect(deps.createPollAs.mock.calls[0]![2]).toEqual(new Date('2026-12-18T10:30:00.000Z'))
  })

  it.each([
    ['PERSONAL_CHANNEL_OWNER_ONLY', 'composer.errors.ownProfileOnly'],
    ['INVALID_COMMUNITY', 'composer.errors.invalidCommunity'],
    ['VALIDATION_ERROR', 'composer.errors.invalid'],
  ])('says %s with its own message', async (code, error) => {
    deps.createPollAs.mockResolvedValue(failure(code))
    expect(await createPoll(valid)).toEqual({ ok: false, error })
  })

  it('says any other failure as the API client does (429, an outage)', async () => {
    deps.createPollAs.mockResolvedValue(failure('RATE_LIMITED'))
    expect(await createPoll(valid)).toEqual({ ok: false, error: 'api.errors.RATE_LIMITED' })
    deps.createPollAs.mockResolvedValue(failure('HTTP', 'api.errors.UNAVAILABLE'))
    expect(await createPoll(valid)).toEqual({ ok: false, error: 'api.errors.UNAVAILABLE' })
  })
})
