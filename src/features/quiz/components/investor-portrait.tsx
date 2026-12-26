import Image from 'next/image'
import { MysteryMark } from '@/components/ui/mystery-mark'
import { cn } from '@/lib/utils'

/**
 * The investor's photo, round and sepia as in the simulation, or the sepia "?" without one
 * (specs/investor-quiz Q3). The blur comes made by the backend (`blurLevel`): nothing is added here.
 * Decorative in the preview (`alt` empty); in the result, `alt` with the investor's name.
 */
export function InvestorPortrait({
  photoUrl,
  alt = '',
  size,
  className,
}: {
  photoUrl: string | null
  alt?: string
  /** In px: 56 in the preview, 168 in the result. */
  size: 56 | 168
  className?: string
}) {
  const box = size === 56 ? 'size-14 text-[1.625rem]' : 'size-42 text-[4.5rem]'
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
