import Image from 'next/image'
import { MysteryMark } from '@/components/ui/mystery-mark'
import { cn } from '@/lib/utils'

/**
 * The investor's photo, round and sepia as in the simulation, or the sepia "?" without one
 * (specs/investor-quiz Q3). The blur comes made by the backend (`blurLevel`): nothing is added here.
 * Decorative in the preview (`alt` empty); in the result, `alt` with the investor's name.
 */
// Written whole: Tailwind only makes the classes it finds written.
const SIZES = {
  56: 'size-14 text-[1.625rem]',
  120: 'size-30 text-5xl',
  168: 'size-42 text-7xl',
} as const

export function InvestorPortrait({
  photoUrl,
  alt = '',
  size,
  className,
}: {
  photoUrl: string | null
  alt?: string
  /** In px: 56 in the preview, 168 in the panel, 120 in the result (so it fits without scroll). */
  size: keyof typeof SIZES
  className?: string
}) {
  const box = SIZES[size]
  if (!photoUrl) return <MysteryMark className={cn(box, className)} />
  return (
    <Image
      src={photoUrl}
      alt={alt}
      width={size}
      height={size}
      sizes={`${size}px`}
      className={cn(box, 'shrink-0 rounded-full object-cover sepia', className)}
    />
  )
}
