'use client'

import { CameraIcon, ImageIcon } from 'lucide-react'
import { arriving } from '@/components/molecules/arriving'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { IMAGE_TYPES } from '@/lib/prepare-image'
import { cn } from '@/lib/utils'

/** The cropper (and its library) comes when an image is picked (seo.md, OB3-21). */
const PhotoCropper = dynamic(
  () => import('./photo-cropper').then((module) => arriving(module.PhotoCropper)),
  {
    // Its place while it comes, the cropper's height: the modal does not jump.
    loading: () => <Skeleton className="h-82 rounded-lg sm:h-98" />,
  },
)

/** A chosen image to show: a local one (owned here, revoked) or the provider's URL. */
type Shown = { url: string; local: boolean }

/**
 * The optional photo or banner of "Complete your profile" (specs/auth AU-21, specs/onboarding
 * OB3-04a): chosen from the device, framed by hand as in "Edit profile" and shown before
 * continuing. It can be changed or removed. The photo the provider gave (the prefill, OB3-01)
 * comes already chosen while the person has not picked or removed one.
 */
export function ImagePicker({
  kind = 'avatar',
  suggested = null,
  onChange,
}: {
  kind?: 'avatar' | 'banner'
  /** The provider's photo, already in our storage: sent as is, not uploaded again. */
  suggested?: string | null
  /** A new image, or null when removed. Called with neither while the suggestion stays. */
  onChange: (image: Blob | null) => void
}) {
  const t = useTranslations(kind === 'banner' ? 'auth.banner' : 'auth.photo')
  const tPhoto = useTranslations('auth.photo')
  const tErrors = useTranslations('auth.errors')
  const input = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const [picked, setPicked] = useState<Shown | null | undefined>(undefined)
  const [framing, setFraming] = useState<{ file: File; source: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Until the person picks or removes one, the suggestion.
  const shown =
    picked === undefined ? (suggested ? { url: suggested, local: false } : null) : picked
  const banner = kind === 'banner'

  useEffect(() => () => void (picked?.local && URL.revokeObjectURL(picked.url)), [picked])
  useEffect(() => () => void (framing && URL.revokeObjectURL(framing.source)), [framing])

  function pick(file: File | undefined) {
    if (input.current) input.current.value = ''
    if (!file) return
    setError(null)
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setError(tErrors('photoType'))
      return
    }
    setFraming({ file, source: URL.createObjectURL(file) })
  }

  function apply(image: Blob) {
    setPicked({ url: URL.createObjectURL(image), local: true })
    setFraming(null)
    onChange(image)
  }

  function remove() {
    setPicked(null)
    onChange(null)
  }

  const Icon = banner ? ImageIcon : CameraIcon
  return (
    <>
      {framing && (
        <PhotoCropper
          file={framing.file}
          source={framing.source}
          kind={kind}
          onApply={apply}
          onBack={() => setFraming(null)}
        />
      )}
      <div hidden={framing !== null} className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label={shown ? t('change') : t('add')}
          aria-describedby={hintId}
          className={cn(
            'relative flex shrink-0 tap items-center justify-center overflow-hidden border border-dashed border-border-strong bg-surface text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
            banner ? 'h-18 w-28 rounded-lg' : 'size-18 rounded-full',
          )}
        >
          {shown ? (
            // A local blob of the chosen image, or the provider's: next/image does not take a blob.
            // eslint-disable-next-line @next/next/no-img-element -- see above
            <img src={shown.url} alt="" className="size-full object-cover" />
          ) : (
            <Icon aria-hidden className="size-6" />
          )}
        </button>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="type-action">{t('label')}</p>
          <p id={hintId} className="type-meta text-muted-foreground">
            {tPhoto('hint')}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="min-h-6 type-meta font-semibold underline underline-offset-2"
            >
              {shown ? t('change') : t('add')}
            </button>
            {shown && (
              <button
                type="button"
                onClick={remove}
                className="min-h-6 type-meta font-semibold text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                {t('remove')}
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="type-meta text-destructive">
              {error}
            </p>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          hidden
          onChange={(event) => pick(event.target.files?.[0])}
        />
      </div>
    </>
  )
}
