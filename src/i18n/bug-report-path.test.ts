// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { BUG_REPORT_SEGMENT, bugReportPath } from './bug-report-path'

describe('bugReportPath (specs/beta BT-13)', () => {
  it("uses each locale's word and carries the page someone came from", () => {
    expect(BUG_REPORT_SEGMENT).toEqual({ en: 'report-bug', es: 'reportar-bug', pt: 'reportar-bug' })
    expect(bugReportPath('en')).toBe('/report-bug')
    expect(bugReportPath('es', '/es/hub/defi')).toBe('/reportar-bug?from=%2Fes%2Fhub%2Fdefi')
  })
})
