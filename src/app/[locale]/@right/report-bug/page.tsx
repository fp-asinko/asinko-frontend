// By its path: the column's index also brings "Recently viewed", which only the Home has (seo.md).
import { RightColumn } from '@/components/organisms/right-column/right-column'
import { BugReportTips } from '@/features/bug-report/components/bug-report-tips'

// The right column of the bug report page (specs/beta BT-25): how to write a good report, then
// the footer, as every column.
export default function BugReportRight() {
  return (
    <RightColumn>
      <div className="p-3.5">
        <BugReportTips />
      </div>
    </RightColumn>
  )
}
