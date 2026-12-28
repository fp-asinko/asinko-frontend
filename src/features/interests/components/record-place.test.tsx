import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readRecent, RECENT_COOKIE, RECENT_EVENT, recentCookie } from '@/lib/recent-places'
import { RecordPlace } from './record-place'

afterEach(() => {
  document.cookie = `${RECENT_COOKIE}=; path=/; max-age=0`
})

describe('RecordPlace (specs/sidebar-sections SS-02)', () => {
  it("notes the visit first in the viewer's list and tells the column", () => {
    const told = vi.fn()
    window.addEventListener(RECENT_EVENT, told)
    render(
      <RecordPlace
        kind="group"
        handle="#macro"
        slug="macro"
        name="Macro"
        avatarUrl={null}
        owner="u1"
      />,
    )
    render(
      <RecordPlace
        kind="asset"
        handle="$BRK.B"
        slug="brk-b"
        name="Berkshire"
        avatarUrl={null}
        owner="u1"
      />,
    )
    window.removeEventListener(RECENT_EVENT, told)

    expect(readRecent(recentCookie(), 'u1')).toEqual([
      {
        kind: 'asset',
        key: 'BRK.B',
        slug: 'brk-b',
        handle: '$BRK.B',
        name: 'Berkshire',
        avatarUrl: null,
      },
      {
        kind: 'group',
        key: 'macro',
        slug: 'macro',
        handle: '#macro',
        name: 'Macro',
        avatarUrl: null,
      },
    ])
    expect(told).toHaveBeenCalledTimes(2)
  })

  it('draws nothing', () => {
    const { container } = render(
      <RecordPlace
        kind="group"
        handle="#macro"
        slug="macro"
        name="Macro"
        avatarUrl={null}
        owner="u1"
      />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
