// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseRemembered, toggleRemembered } from './sidebar-closed'

describe('sidebar-closed (specs/sidebar-sections SS-08)', () => {
  it('reads the folded keys, dropping anything that does not look like one', () => {
    expect(parseRemembered(undefined)).toEqual([])
    expect(parseRemembered('groups.assets')).toEqual(['groups', 'assets'])
    expect(parseRemembered('groups.%3Cscript%3E.GROUPS..groups')).toEqual(['groups'])
    expect(parseRemembered('%E0%A4%A')).toEqual([])
  })

  it('adds a key when a section is left unlike it starts, and takes it away when back', () => {
    const folded = toggleRemembered(undefined, 'groups', true)
    expect(parseRemembered(folded)).toEqual(['groups'])
    const both = toggleRemembered(folded, 'resources', true)
    expect(parseRemembered(both)).toEqual(['groups', 'resources'])
    expect(parseRemembered(toggleRemembered(both, 'groups', false))).toEqual(['resources'])
  })
})
