// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { searchParamsSchema } from './search-params.schema'

describe('searchParamsSchema (specs/search SR-23)', () => {
  it('reads the text, the tab, the cursor and an asset', () => {
    expect(
      searchParamsSchema.parse({
        q: '  oro ',
        type: 'groups',
        cursor: 'b2Zmc2V0fDIw+/=',
        asset: 'BRK.B',
        exchange: 'XNYS',
      }),
    ).toEqual({
      q: 'oro',
      type: 'groups',
      cursor: 'b2Zmc2V0fDIw+/=',
      asset: 'BRK.B',
      exchange: 'XNYS',
    })
  })

  it('ignores what is invalid, never failing', () => {
    expect(
      searchParamsSchema.parse({
        q: 'x'.repeat(101),
        type: 'everything',
        cursor: 'a b',
        asset: '<script>',
        exchange: ['XNYS', 'XNAS'],
      }),
    ).toEqual({})
    expect(searchParamsSchema.parse({ q: 'line\nbreak' })).toEqual({})
  })
})
