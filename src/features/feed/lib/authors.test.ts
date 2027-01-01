// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { MARIA } from '../feed-items.fixture'
import { channelName, DELETED_AUTHOR, liveAuthor, showsChannel } from './authors'

describe('liveAuthor (specs/backend-answer-1230 BR-02)', () => {
  it('gives back an author whose account still exists', () => {
    expect(liveAuthor(MARIA)).toBe(MARIA)
  })

  it('gives null for a deleted account and for no author', () => {
    expect(liveAuthor(DELETED_AUTHOR)).toBeNull()
    expect(liveAuthor(null)).toBeNull()
    expect(liveAuthor(undefined)).toBeNull()
  })
})

describe('channelName (specs/backend-answer-1230 BR-02)', () => {
  it("names a personal channel by its author, never a deleted account's #del_", () => {
    expect(channelName(MARIA, '#maria', 'Deleted account')).toBe(MARIA.handle)
    expect(channelName(DELETED_AUTHOR, '#del_7f3a2c91', 'Deleted account')).toBe('Deleted account')
    expect(channelName(null, '#macro', 'Deleted account')).toBe('#macro')
  })
})

describe('showsChannel (specs/backend-answer-1230 BR-02)', () => {
  it("names a group and a live author's channel, never a deleted account's", () => {
    expect(showsChannel({ personal: false }, DELETED_AUTHOR)).toBe(true)
    expect(showsChannel({ personal: true }, MARIA)).toBe(true)
    expect(showsChannel({ personal: true }, DELETED_AUTHOR)).toBe(false)
    expect(showsChannel(null, MARIA)).toBe(false)
  })
})
