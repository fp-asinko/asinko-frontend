// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { pollSummary } from './poll-summary'

const options = (...labels: string[]) => labels.map((label) => ({ label }))

describe('pollSummary (specs/poll-create PL-20)', () => {
  it('joins the options with a middle dot', () => {
    expect(pollSummary(options('Yes', 'No', 'It depends'), 160)).toBe('Yes · No · It depends')
  })

  it('cuts on a whole option, with an ellipsis, within the limit', () => {
    const summary = pollSummary(options('Above 100k', 'Between 80 and 100k', 'Below 80k'), 30)
    expect(summary).toBe('Above 100k · …')
    expect(summary.length).toBeLessThanOrEqual(30)
  })

  it('cuts a first option too long on a word', () => {
    const summary = pollSummary(options('A very long first option that goes on and on'), 20)
    expect(summary).toBe('A very long first…')
    expect(summary.length).toBeLessThanOrEqual(20)
  })

  it('leaves out blank labels', () => {
    expect(pollSummary(options('Yes', '  ', 'No'), 160)).toBe('Yes · No')
  })
})
