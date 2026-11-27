// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : []
  })
}

/** An export Next refuses in a 'use server' file: anything but an async function or a type. */
const NOT_AN_ACTION =
  /^export\s+(?!async\s+function\b|type\b|interface\b|\{\s*\}|default\s+async\b)\S+.*$/gm

// A 'use server' file may only export async functions (Next.js: "Server Actions must be async
// functions"). The unit tests import the actions directly and never see that rule: a helper
// exported from one (retryAtOf, specs/backend-answer-1125) broke the editor's page in `next dev`.
describe('Server Action files', () => {
  it('export only async functions and types', () => {
    const offending: string[] = []
    for (const file of sourceFiles(join(process.cwd(), 'src'))) {
      const code = readFileSync(file, 'utf8')
      if (!/^['"]use server['"]/m.test(code)) continue
      for (const [line] of code.matchAll(NOT_AN_ACTION)) {
        offending.push(`${relative(process.cwd(), file)}: ${line}`)
      }
    }
    expect(offending).toEqual([])
  })
})
