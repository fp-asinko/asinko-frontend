import type { ReactNode } from 'react'
/**
 * The right column (specs/right-column): what the page brings. Each page brings what speaks of it
 * (specs/community-widgets CW-02, CW-03): the Home, the Season Tokens banner and "Recently viewed";
 * a group, its widgets; a profile, its card. The shell puts the site's footer under it (specs/sidebar-resources
 * RS-13).
 */
export function RightColumn({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      {/* Air between the last card and the footer's line (specs/sidebar-resources RS-13). */}
      <div className="pb-3.5">{children}</div>
    </div>
  )
}
