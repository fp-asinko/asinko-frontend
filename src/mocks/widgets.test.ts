// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { widgetSchema } from '@/lib/api/contract'
import { DEMO_USER } from './demo-user'
import { communityBySlug } from './fixtures/communities'
import { GROUP_WIDGETS } from './fixtures/widget-seeds'
import { listWidgets, saveWidgets, signCommunityImageUpload } from './widgets'

const me = DEMO_USER.id
const items = (slug: string) =>
  (listWidgets(slug).body as { items: Array<{ id: string; type: string }> }).items
const code = (response: { body?: unknown }) =>
  (response.body as { error?: { code: string; index?: number; field?: string } }).error

describe('widgets mock (P-028, specs/community-widgets)', () => {
  it('lists a group widgets in their order, one of each type, every one in the contract', () => {
    const list = items('trading-on-chain')
    expect(list.map((widget) => widget.type)).toEqual([
      'TEXT',
      'RULES',
      'BUTTONS',
      'COMMUNITIES',
      'IMAGES',
      'CALENDAR',
    ])
    for (const widget of list) expect(widgetSchema.safeParse(widget).success).toBe(true)
    expect(items('a-group-without-any')).toEqual([])
    // A group of the real backend (the DEV deploy): none yet.
    expect(listWidgets('nowhere')).toEqual({ status: 200, body: { updatedAt: null, items: [] } })
  })

  it("seeds dev's real groups and the fixtures' with widgets in the contract", () => {
    for (const slug of Object.keys(GROUP_WIDGETS)) {
      const list = items(slug)
      expect(list.length, slug).toBeGreaterThan(0)
      for (const widget of list)
        expect(widgetSchema.safeParse(widget).success, widget.id).toBe(true)
    }
    // A list of communities comes resolved, never empty.
    const crypto = (
      listWidgets('crypto').body as { items: Array<{ type: string; communities?: unknown[] }> }
    ).items
    expect(
      crypto.find((widget) => widget.type === 'COMMUNITIES')?.communities?.length,
    ).toBeGreaterThan(0)
  })

  it("keeps a real group's widgets in memory for any session's user (phase 3 of the backend)", () => {
    const someone = '11111111-1111-4111-8111-111111111111'
    const text = { type: 'TEXT', title: 'Welcome', body: 'Hi.' }
    expect(saveWidgets('a-real-group', { userId: someone, items: [text] })).toMatchObject({
      status: 200,
    })
    expect(items('a-real-group').map((widget) => widget.type)).toEqual(['TEXT'])
    expect(code(saveWidgets('a-real-group', { userId: 'nobody', items: [] }))).toMatchObject({
      code: 'USER_MISMATCH',
    })
    expect(
      signCommunityImageUpload({
        userId: someone,
        communityId: '22222222-2222-4222-8222-222222222222',
        contentType: 'image/webp',
        size: 1000,
      }),
    ).toMatchObject({ status: 200 })
  })

  it('saves the whole list for a moderator, giving new ones an id and resolving communities', () => {
    const defi = communityBySlug('defi')!.id
    const saved = saveWidgets('trading-on-chain', {
      userId: me,
      items: [
        { type: 'TEXT', title: 'Hi', body: 'Hello' },
        { type: 'COMMUNITIES', title: 'See also', communityIds: [defi] },
      ],
    })
    expect(saved.status).toBe(200)
    const [text, communities] = (saved.body as { items: Array<Record<string, unknown>> }).items
    expect(text!.id).toMatch(/^w-new-/)
    expect(communities).toMatchObject({
      communities: [{ id: defi, memberCount: expect.any(Number) }],
    })
  })

  it('says which widget and which field break the proposal', () => {
    const save = (widget: Record<string, unknown>) =>
      code(
        saveWidgets('trading-on-chain', {
          userId: me,
          items: [{ type: 'TEXT', title: 'Ok', body: 'Ok' }, widget],
        }),
      )
    expect(save({ type: 'TEXT', title: '', body: 'x' })).toMatchObject({
      code: 'INVALID_WIDGET',
      index: 1,
      field: 'title',
    })
    expect(
      save({ type: 'BUTTONS', title: 'L', buttons: [{ label: 'x', url: 'javascript:1' }] }),
    ).toMatchObject({ field: 'buttons' })
    expect(
      save({ type: 'BUTTONS', title: 'L', buttons: [{ label: 'x', url: '//evil.com' }] }),
    ).toMatchObject({ field: 'buttons' })
    expect(
      save({
        type: 'CALENDAR',
        title: 'E',
        events: [{ title: 'x', startsAt: 'soon', allDay: false }],
      }),
    ).toMatchObject({ field: 'events' })
    expect(save({ type: 'POLL', title: 'x' })).toMatchObject({ field: 'type' })
    const many = Array.from({ length: 21 }, () => ({ type: 'TEXT', title: 'x', body: 'x' }))
    expect(code(saveWidgets('trading-on-chain', { userId: me, items: many }))).toMatchObject({
      code: 'TOO_MANY_WIDGETS',
    })
  })

  it('refuses someone who does not moderate, or another user', () => {
    expect(code(saveWidgets('macro', { userId: me, items: [] }))).toMatchObject({
      code: 'NOT_MODERATOR',
    })
    expect(code(saveWidgets('trading-on-chain', { userId: 'x', items: [] }))).toMatchObject({
      code: 'USER_MISMATCH',
    })
  })

  it('signs a new group’s image for the session’s user, without a group (CI-07)', () => {
    const body = { userId: me, contentType: 'image/webp', size: 1000 }
    expect(signCommunityImageUpload(body, me)).toMatchObject({
      status: 200,
      body: { path: `${me}/community.webp` },
    })
    expect(signCommunityImageUpload(body, 'someone-else')).toMatchObject({ status: 403 })
    expect(signCommunityImageUpload({ ...body, contentType: 'image/svg+xml' }, me)).toMatchObject({
      status: 422,
    })
    expect(signCommunityImageUpload({ ...body, size: 6 * 1024 * 1024 }, me)).toMatchObject({
      status: 422,
    })
  })

  it('signs a widget image only for a moderator of that community (P-029)', () => {
    const body = { userId: me, contentType: 'image/webp', size: 1000 }
    expect(
      signCommunityImageUpload({ ...body, communityId: communityBySlug('trading-on-chain')!.id }),
    ).toMatchObject({ status: 200 })
    expect(
      signCommunityImageUpload({ ...body, communityId: communityBySlug('macro')!.id }),
    ).toMatchObject({ status: 403 })
    expect(
      signCommunityImageUpload({
        ...body,
        contentType: 'image/svg+xml',
        communityId: communityBySlug('trading-on-chain')!.id,
      }),
    ).toMatchObject({ status: 422 })
  })
})
