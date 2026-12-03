'use client'

import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

/** Also for a bell that opens a panel instead of a page (specs/notifications-center). */
export const navLinkVariants = cva(
  'flex items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
  {
    variants: {
      /** `bar`: icon over label (mobile bottom bar). `list`: icon beside label (sidebar). */
      variant: {
        bar: 'min-h-12 transition-colors min-w-16 flex-col justify-center gap-0.5 px-3 type-meta',
        list: 'min-h-11 transition-colors gap-3 px-3 type-ui hover:bg-accent',
        // The top bar's round buttons: the label is only read.
        icon: 'size-10 tap justify-center rounded-full hover:bg-surface [&_svg]:size-5',
      },
      // Active: monochrome primary on icon and label, as the prototype.
      active: {
        true: 'font-semibold text-primary [&_svg]:text-primary',
        false: 'text-muted-foreground hover:text-foreground',
      },
    },
  },
)

export type NavLinkProps = {
  href: string
  label: string
  icon: ReactNode
  variant: NonNullable<VariantProps<typeof navLinkVariants>['variant']>
  /** What is read when the visible label is short for it ("Notif"). */
  name?: string
  /** Over the icon and read after the label: the unread notifications. */
  badge?: ReactNode
}

export function NavLink({ href, label, icon, variant, name, badge }: NavLinkProps) {
  const isActive = usePathname() === href

  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(navLinkVariants({ variant, active: isActive }), badge && 'relative')}
    >
      <span aria-hidden className={variant === 'icon' ? undefined : '[&_svg]:size-6'}>
        {icon}
      </span>
      <span
        aria-hidden={name ? true : undefined}
        className={variant === 'icon' ? 'sr-only' : undefined}
      >
        {label}
      </span>
      {name && <span className="sr-only">{name}</span>}
      {badge}
    </Link>
  )
}
