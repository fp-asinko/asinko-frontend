// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import pkg from '../../package.json'

// What release-please does with the commits (specs/versioning VR-03 to VR-06): the rules live in
// its config, so a change to them shows up here.
const read = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))

type Section = { type: string; section: string; hidden?: boolean }
type Config = {
  'release-type': string
  'include-component-in-tag': boolean
  'include-v-in-tag': boolean
  'bump-minor-pre-major': boolean
  'bump-patch-for-minor-pre-major': boolean
  'pull-request-title-pattern': string
  'changelog-sections': Section[]
  'last-release-sha'?: string
  packages: Record<string, { 'release-as'?: string }>
}

const config = read('release-please-config.json') as Config
const manifest = read('.release-please-manifest.json') as Record<string, string>

describe('release-please (specs/versioning)', () => {
  it('follows the 0.x rule: a feat or a breaking change raises the second number (VR-03)', () => {
    expect(config['release-type']).toBe('node')
    expect(config['bump-minor-pre-major']).toBe(true)
    expect(config['bump-patch-for-minor-pre-major']).toBe(false)
  })

  it('lists only feat, fix and perf in the changelog (VR-05)', () => {
    const visible = config['changelog-sections'].filter((each) => !each.hidden)
    const hidden = config['changelog-sections'].filter((each) => each.hidden)
    expect(visible.map((each) => each.type)).toEqual(['feat', 'fix', 'perf'])
    expect(hidden.map((each) => each.type).sort()).toEqual([
      'chore',
      'ci',
      'docs',
      'refactor',
      'style',
      'test',
    ])
  })

  it('titles the release PR as a Conventional Commit and tags vX.Y.Z (VR-06)', () => {
    expect(config['pull-request-title-pattern']).toBe('chore(release): ${version}')
    expect(config['include-component-in-tag']).toBe(false)
    expect(config['include-v-in-tag']).toBe(true)
  })

  it('keeps the manifest and package.json on the same version (VR-02)', () => {
    expect(manifest['.']).toBe(pkg.version)
  })

  // VR-04: only for the first release. Once 0.2.0 is out, a chore removes both and this test.
  it('starts at 0.2.0 with a short changelog (VR-04)', () => {
    expect(config.packages['.']?.['release-as']).toBe('0.2.0')
    expect(config['last-release-sha']).toMatch(/^[0-9a-f]{40}$/)
  })
})
