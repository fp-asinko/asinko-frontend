'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import type { Area } from 'react-easy-crop'
import { CropFrame } from '@/components/molecules/crop-frame'
import { BANNER_ASPECT, CROP_SIZES, cropImage } from '@/lib/prepare-image'
import { cn } from '@/lib/utils'

const PILL =
  'inline-flex h-11 tap items-center rounded-full px-4 type-action font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-50 aria-disabled:active:scale-100 md:h-9'

/**
 * Frames the welcome photo in a round `CropFrame` (specs/auth AU-21), as in "Edit profile". Apply
 * cuts that part and prepares it (400×400, WebP, no EXIF) without uploading it: the form uploads it
 * after creating the profile. Back keeps the photo there was. The banner (specs/onboarding
 * OB3-04a) is the same, at 5:1 and 2400×480, as "Edit profile".
 */
export function PhotoCropper({
  file,
  source,
  kind = 'avatar',
  onApply,
  onBack,
}: {
  file: File
  /** The file as a URL to show (its owner revokes it). */
  source: string
  kind?: 'avatar' | 'banner'
  onApply: (photo: Blob) => void
  onBack: () => void
}) {
  const banner = kind === 'banner'
  const t = useTranslations('auth')
  const ids = useId()
  const title = useRef<HTMLHeadingElement>(null)
  const area = useRef<Area | null>(null)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The cropper takes the picker's place: the focus comes in with it (WCAG 2.4.3).
  // A frame later: the file picker hands the focus back to its input after `change`, and the
  // cropper may already be loaded and mount inside that event.
  useEffect(() => {
    const frame = requestAnimationFrame(() => title.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  async function apply() {
    if (working || !area.current) return
    setWorking(true)
    setError(null)
    const prepared = await cropImage(file, area.current, CROP_SIZES[kind])
    setWorking(false)
    if (prepared.ok) return onApply(prepared.blob)
    setError(t(prepared.error === 'tooLarge' ? 'errors.photoTooLarge' : 'errors.photoType'))
  }

  return (
    <section aria-labelledby={`${ids}-title`} data-framing className="flex flex-col gap-3">
      <h3
        ref={title}
        id={`${ids}-title`}
        tabIndex={-1}
        className="rounded-sm type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {t(banner ? 'banner.crop' : 'photo.crop')}
      </h3>
      <CropFrame
        source={source}
        aspect={banner ? BANNER_ASPECT : 1}
        round={!banner}
        areaLabel={t(banner ? 'banner.cropArea' : 'photo.cropArea')}
        zoomLabel={t('photo.zoom')}
        onAreaChange={(pixels) => (area.current = pixels)}
      />
      {error && (
        <p role="alert" className="type-meta text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onBack}
          className={cn(PILL, 'text-muted-foreground hover:bg-muted hover:text-foreground')}
        >
          {t('photo.back')}
        </button>
        <button
          type="button"
          onClick={() => void apply()}
          aria-disabled={working || undefined}
          className={cn(PILL, 'bg-primary text-primary-foreground hover:bg-primary/85')}
        >
          {t('photo.apply')}
        </button>
      </div>
    </section>
  )
}
