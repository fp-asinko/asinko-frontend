// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createPollSchema, POLL_DURATIONS, POLL_LIMITS } from './create-poll.schema'

const valid = {
  communityId: '00000000-0000-4000-8000-000000002001',
  question: ' Does the Fed cut again in March? ',
  options: [
    { label: ' Yes ', description: ' Inflation keeps cooling ' },
    { label: 'No', description: '' },
  ],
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
  it('trims the texts and drops a blank description', () => {
    expect(createPollSchema.parse(valid)).toEqual({
      communityId: valid.communityId,
      question: 'Does the Fed cut again in March?',
      options: [
        { label: 'Yes', description: 'Inflation keeps cooling' },
        { label: 'No', description: undefined },
      ],
      durationDays: 7,
    })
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

  it('keeps a description within its limit (PL-05)', () => {
    const long = 'a'.repeat(POLL_LIMITS.description + 1)
    expect(
      errors({ ...valid, options: [{ label: 'Yes', description: long }, { label: 'No' }] }),
    ).toEqual({ 'options.0.description': 'composer.poll.errors.descriptionTooLong' })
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
