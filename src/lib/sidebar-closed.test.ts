// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseClosed, toggleClosed } from './sidebar-closed'

describe('sidebar-closed (specs/sidebar-sections SS-08)', () => {
  it('reads the folded keys, dropping anything that does not look like one', () => {
    expect(parseClosed(undefined)).toEqual([])
    expect(parseClosed('groups.assets')).toEqual(['groups', 'assets'])
    expect(parseClosed('groups.%3Cscript%3E.GROUPS..groups')).toEqual(['groups'])
    expect(parseClosed('%E0%A4%A')).toEqual([])
  })

  it('adds a key when folding and takes it away when unfolding', () => {
    const folded = toggleClosed(undefined, 'groups', false)
    expect(parseClosed(folded)).toEqual(['groups'])
    const both = toggleClosed(folded, 'people', false)
    expect(parseClosed(both)).toEqual(['groups', 'people'])
    expect(parseClosed(toggleClosed(both, 'groups', true))).toEqual(['people'])
  })
})
