import type { ReactNode } from 'react'
/**
 * The right column (specs/right-column): what the page brings. Each page brings what speaks of it
 * (specs/community-widgets CW-02, CW-03): the Home, the Season Tokens banner and "Recently viewed";
 * a group, its widgets; a profile, its card. The site's footer moved to the end of the left column,
 * which every size has (specs/sidebar-resources RS-06).
 */
export function RightColumn({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      {/* Air under the last card: the column ends at the bottom of the screen (StickyColumn, PO
          2026-10-21). */}
      <div className="pb-6">{children}</div>
    </div>
  )
}
