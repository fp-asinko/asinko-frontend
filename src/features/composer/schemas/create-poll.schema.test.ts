// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createPollSchema, POLL_DURATIONS, POLL_LIMITS } from './create-poll.schema'

const valid = {
  communityId: '00000000-0000-4000-8000-000000002001',
  question: ' Does the Fed cut again in March? ',
  description: ' Inflation keeps cooling. What does #macro think? ',
  options: [{ label: ' Yes ' }, { label: 'No' }],
  durationDays: 7,
}

/** Each issue's path, joined, and its message: `{ 'options.1.label': '…' }`. */
function errors(value: unknown) {
  const result = createPollSchema.safeParse(value)
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]))
}

const options = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ label: `Option ${i + 1}` }))

describe('createPollSchema (specs/poll-create PL-03 to PL-06)', () => {
  it('trims the texts, the description included (Q9)', () => {
    expect(createPollSchema.parse(valid)).toEqual({
      communityId: valid.communityId,
      question: 'Does the Fed cut again in March?',
      description: 'Inflation keeps cooling. What does #macro think?',
      options: [{ label: 'Yes' }, { label: 'No' }],
      durationDays: 7,
    })
  })

  it('drops a blank or missing description: none is sent (PL-05)', () => {
    expect(createPollSchema.parse({ ...valid, description: '   ' }).description).toBeUndefined()
    const { description: _unused, ...without } = valid
    expect(createPollSchema.parse(without).description).toBeUndefined()
  })

  it('takes no description per option (Q9)', () => {
    const parsed = createPollSchema.parse({
      ...valid,
      options: [{ label: 'Yes', description: 'Above' }, { label: 'No' }],
    })
    expect(parsed.options[0]).toEqual({ label: 'Yes' })
  })

  it('asks for a community', () => {
    expect(errors({ ...valid, communityId: '' })).toEqual({
      communityId: 'composer.errors.community',
    })
  })

  it('asks for the question and keeps it within the backend limit (PL-03)', () => {
    expect(errors({ ...valid, question: '   ' })).toEqual({
      question: 'composer.poll.errors.questionRequired',
    })
    expect(errors({ ...valid, question: 'a'.repeat(POLL_LIMITS.question) })).toEqual({})
    expect(errors({ ...valid, question: 'a'.repeat(POLL_LIMITS.question + 1) })).toEqual({
      question: 'composer.poll.errors.questionTooLong',
    })
  })

  it('takes from 2 to 6 options (PL-04, Q1)', () => {
    expect(errors({ ...valid, options: options(1) })).toEqual({
      options: 'composer.poll.errors.optionsMin',
    })
    expect(errors({ ...valid, options: options(2) })).toEqual({})
    expect(errors({ ...valid, options: options(6) })).toEqual({})
    expect(errors({ ...valid, options: options(7) })).toEqual({
      options: 'composer.poll.errors.optionsMax',
    })
  })

  it('asks for each option text and keeps it within its limit (PL-04)', () => {
    expect(errors({ ...valid, options: [{ label: 'Yes' }, { label: '  ' }] })).toEqual({
      'options.1.label': 'composer.poll.errors.optionRequired',
    })
    expect(
      errors({
        ...valid,
        options: [{ label: 'Yes' }, { label: 'a'.repeat(POLL_LIMITS.label + 1) }],
      }),
    ).toEqual({ 'options.1.label': 'composer.poll.errors.optionTooLong' })
  })

  it('marks a repeated option on the repeated one, whatever its case and spaces (PL-04)', () => {
    expect(
      errors({ ...valid, options: [{ label: 'Yes' }, { label: 'No' }, { label: ' yES ' }] }),
    ).toEqual({ 'options.2.label': 'composer.poll.errors.optionRepeated' })
  })

  it('does not call two empty options repeated: each is only empty', () => {
    expect(errors({ ...valid, options: [{ label: '' }, { label: '' }] })).toEqual({
      'options.0.label': 'composer.poll.errors.optionRequired',
      'options.1.label': 'composer.poll.errors.optionRequired',
    })
  })

  it('keeps the description within its 2000 characters (PL-05, P-067)', () => {
    expect(POLL_LIMITS.description).toBe(2000)
    expect(errors({ ...valid, description: 'a'.repeat(2000) })).toEqual({})
    expect(errors({ ...valid, description: 'a'.repeat(2001) })).toEqual({
      description: 'composer.poll.errors.descriptionTooLong',
    })
  })

  it('takes only the offered durations (PL-06, Q2)', () => {
    for (const days of POLL_DURATIONS) expect(errors({ ...valid, durationDays: days })).toEqual({})
    expect(errors({ ...valid, durationDays: 2 })).toEqual({
      durationDays: 'composer.poll.errors.duration',
    })
    expect(errors({ ...valid, durationDays: '7' })).toEqual({
      durationDays: 'composer.poll.errors.duration',
    })
  })
})
