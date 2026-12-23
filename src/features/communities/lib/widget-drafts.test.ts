// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { BUTTONS, CALENDAR, COMMUNITIES, IMAGES } from '../components/widgets/widgets.fixture'
import {
  draftToWidget,
  rulesDraft,
  draftsReducer,
  newDraft,
  toDraft,
  toInput,
  type WidgetDraft,
} from './widget-drafts'
import { WIDGET_LIMITS } from '@/lib/api/contract/widgets'

const titles = (drafts: WidgetDraft[]) => drafts.map((draft) => draft.title)
const named = (title: string): WidgetDraft => ({ ...newDraft('TEXT'), title })

describe('widget drafts (specs/community-widgets CW-09, CW-10)', () => {
  it('turns a saved widget into its draft and back, as P-028 takes it', () => {
    expect(toInput(toDraft(BUTTONS))).toEqual({
      id: 'w-buttons',
      type: 'BUTTONS',
      title: 'Links',
      buttons: [
        { label: 'Dune', url: 'https://dune.com/x' },
        { label: 'DeFi', url: '/hub/defi' },
      ],
    })
    expect(toInput(toDraft(COMMUNITIES))).toMatchObject({ communityIds: ['c1', 'c2'] })
    expect(toDraft(IMAGES)).toMatchObject({
      images: [{ imageUrl: '/mocks/chart-btc.svg', linkUrl: '' }, { linkUrl: '/asset/SOL' }],
    })
    expect(toDraft(CALENDAR)).toMatchObject({
      events: [{ endsAt: '2026-10-21T22:00:00.000Z', location: 'Asinko Live', url: '' }, {}, {}],
    })
  })

  it('a new widget comes with what its form needs, without an id', () => {
    expect(newDraft('RULES')).toMatchObject({ title: '', rules: [{ title: '', description: '' }] })
    expect(newDraft('IMAGES')).toMatchObject({ images: [] })
    expect(newDraft('TEXT').id).toBeUndefined()
  })

  it('adds at the end, up to 20; updates; removes', () => {
    let list = [named('A'), named('B')]
    const c = named('C')
    list = draftsReducer(list, { type: 'add', draft: c })
    expect(titles(list)).toEqual(['A', 'B', 'C'])
    list = draftsReducer(list, { type: 'update', draft: { ...c, title: 'C2' } })
    expect(titles(list)).toEqual(['A', 'B', 'C2'])
    list = draftsReducer(list, { type: 'remove', key: list[0]!.key })
    expect(titles(list)).toEqual(['B', 'C2'])
    const full = Array.from({ length: 20 }, (_, n) => named(String(n)))
    expect(draftsReducer(full, { type: 'add', draft: named('x') })).toHaveLength(20)
  })

  it('moves one to a place of the list, never out of it', () => {
    const list = [named('A'), named('B'), named('C')]
    expect(titles(draftsReducer(list, { type: 'move', key: list[2]!.key, to: 0 }))).toEqual([
      'C',
      'A',
      'B',
    ])
    expect(titles(draftsReducer(list, { type: 'move', key: list[0]!.key, to: 9 }))).toEqual([
      'B',
      'C',
      'A',
    ])
    expect(draftsReducer(list, { type: 'move', key: 'nope', to: 0 })).toBe(list)
  })
})

describe('rulesDraft (specs/community-widgets CW-05, PO 2026-12-22)', () => {
  it('makes a rule of each line, without its numbering or bullet', () => {
    const draft = rulesDraft('1. Be kind\n\n2) No spam\n- Data first\n• Cite sources', 'Rules')
    expect(draft).toMatchObject({
      type: 'RULES',
      title: 'Rules',
      rules: [
        { title: 'Be kind', description: '' },
        { title: 'No spam', description: '' },
        { title: 'Data first', description: '' },
        { title: 'Cite sources', description: '' },
      ],
    })
  })

  it('keeps the first sentence of a long line as its title, the rest as its description', () => {
    const line = `Only pennystocks are allowed. ${'They are any stock under $5 in the last 14 days. '.repeat(2)}`
    const draft = rulesDraft(`1. ${line}`, 'Rules')
    if (draft.type !== 'RULES') throw new Error('not rules')
    const rule = draft.rules[0]!
    expect(rule.title.length).toBeLessThanOrEqual(WIDGET_LIMITS.ruleTitle)
    expect(rule.title.endsWith('.')).toBe(true)
    expect(`${rule.title} ${rule.description}`).toBe(line.trim())
  })

  it('cuts a long line without sentences at a space', () => {
    const draft = rulesDraft('word '.repeat(40), 'Rules')
    if (draft.type !== 'RULES') throw new Error('not rules')
    expect(draft.rules[0]!.title.length).toBeLessThanOrEqual(WIDGET_LIMITS.ruleTitle)
    expect(draft.rules[0]!.title.endsWith('word')).toBe(true)
  })

  it('takes up to the limit of rules, and an empty rule when there is no text', () => {
    const many = Array.from({ length: 20 }, (_, index) => `Rule ${index}`).join('\n')
    const draft = rulesDraft(many, 'Rules')
    if (draft.type !== 'RULES') throw new Error('not rules')
    expect(draft.rules).toHaveLength(WIDGET_LIMITS.rules)
    expect(rulesDraft('  \n ', 'Rules')).toMatchObject({ rules: [{ title: '', description: '' }] })
  })
})

describe('draftToWidget (specs/edit-widgets-style EW-08, EW-09)', () => {
  it('checks links as the page does: a bad one is no link, and a button without one goes', () => {
    const draft: WidgetDraft = {
      key: 'k',
      title: 'Links',
      type: 'BUTTONS',
      buttons: [
        { label: 'Site', url: 'https://example.com' },
        { label: 'Bad', url: 'javascript:alert(1)' },
        { label: '', url: '/hub/defi' },
      ],
    }
    expect(draftToWidget(draft)).toEqual({
      id: 'k',
      title: 'Links',
      type: 'BUTTONS',
      buttons: [
        {
          label: 'Site',
          link: { url: 'https://example.com/', external: true, host: 'example.com' },
        },
      ],
    })
  })

  it('leaves out an empty rule and an event without a valid start; images keep a bad link as none', () => {
    expect(
      draftToWidget({
        key: 'r',
        title: '',
        type: 'RULES',
        rules: [
          { title: 'Be kind', description: '' },
          { title: ' ', description: '' },
        ],
      }),
    ).toMatchObject({ rules: [{ title: 'Be kind' }] })
    expect(
      draftToWidget({
        key: 'c',
        title: '',
        type: 'CALENDAR',
        events: [
          {
            title: 'Fed',
            startsAt: '2027-01-28T19:00:00.000Z',
            endsAt: 'x',
            allDay: false,
            location: ' ',
            url: 'nope',
          },
          { title: 'Later', startsAt: '', endsAt: '', allDay: false, location: '', url: '' },
        ],
      }),
    ).toMatchObject({ events: [{ title: 'Fed', endsAt: null, location: null, link: null }] })
    expect(
      draftToWidget({
        key: 'i',
        title: '',
        type: 'IMAGES',
        images: [{ imageUrl: '/a.webp', alt: 'A', linkUrl: 'ftp://x' }],
      }),
    ).toMatchObject({ images: [{ src: '/a.webp', alt: 'A', link: null }] })
  })

  it('gives no widget for Communities, which the preview lists itself', () => {
    expect(draftToWidget(toDraft(COMMUNITIES))).toBeNull()
  })
})
