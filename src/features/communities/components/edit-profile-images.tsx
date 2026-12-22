'use client'

import { CameraIcon, ImageIcon, Trash2Icon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { IMAGE_TYPES } from '@/lib/prepare-image'
import { cn } from '@/lib/utils'

export type ProfileImageKind = 'avatar' | 'banner'

/** The camera button of a kind: the focus comes back to it (WCAG 2.4.3). */
export const changeImageId = (prefix: string, kind: ProfileImageKind) => `${prefix}-change-${kind}`

/** The prefix of the cameras over the panel's preview (specs/edit-group-preview EGP-13). */
export const panelPrefix = (prefix: string) => `${prefix}-panel`

/**
 * The camera of a kind that is on screen: the editor's under lg, the panel's from lg. Only one
 * shows at a time; without layout (tests) the editor's.
 */
export function findCamera(prefix: string, kind: ProfileImageKind): HTMLElement | null {
  const cameras = [prefix, panelPrefix(prefix)]
    .map((each) => document.getElementById(changeImageId(each, kind)))
    .filter((camera) => camera !== null)
  return cameras.find((camera) => camera.getClientRects().length > 0) ?? cameras[0] ?? null
}

/**
 * Round, over the image: legible on any photo with its fill and border. No blur: it was redrawn on
 * every frame of the window's animation.
 */
const CAMERA =
  'absolute inline-flex size-11 tap md:size-9 items-center justify-center rounded-full border bg-background/90 text-foreground outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4.5'

/** The panel's cameras, smaller than the editor's: the preview is narrower (EGP-13). */
export const PANEL_BANNER_CAMERA = 'top-1.5 right-1.5 size-8 md:size-8'
export const PANEL_AVATAR_CAMERA = '-right-2.5 -bottom-1.5 size-7 md:size-7 [&_svg]:size-3.5'

/**
 * The hidden file input and what opens it for a kind: shared by the editor and the panel's
 * cameras. Only JPEG, PNG or WebP are offered (never SVG, security.md § 6).
 */
export function useImageFiles(onPick: (kind: ProfileImageKind, file: File) => void) {
  const input = useRef<HTMLInputElement>(null)
  const picking = useRef<ProfileImageKind>('avatar')
  return {
    choose(kind: ProfileImageKind) {
      picking.current = kind
      input.current?.click()
    },
    input: (
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        // Picked through the menus: out of the tab order and of what is read.
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) onPick(picking.current, file)
        }}
      />
    ),
  }
}

/** A camera button over an image: its menu uploads another one, or removes the one there is. */
export function ImageCamera({
  id,
  label,
  has,
  onUpload,
  onRemove,
  className,
}: {
  id: string
  label: string
  /** There is an image to remove. */
  has: boolean
  onUpload: () => void
  onRemove: () => void
  className?: string
}) {
  const t = useTranslations('communities.edit')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger id={id} aria-label={label} className={cn(CAMERA, className)}>
        <CameraIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem className="min-h-10" onClick={onUpload}>
          <ImageIcon aria-hidden />
          {t('uploadImage')}
        </DropdownMenuItem>
        {has && (
          <DropdownMenuItem className="min-h-10" variant="destructive" onClick={onRemove}>
            <Trash2Icon aria-hidden />
            {t('remove')}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * The photo and the banner in "Edit profile" (specs/profile-presentation PP-07,
 * specs/profile-edit-flow EF-01): how they look now (or the color and the initials), with a camera
 * button over each, as X and LinkedIn. Its menu uploads another image, to crop, or removes the one
 * there is. Only JPEG, PNG or WebP are offered (never SVG, security.md § 6). A new group uses it
 * too, with its square photo (specs/community-create CG-03).
 */
export function ProfileImages({
  idPrefix,
  colorKey,
  name = colorKey,
  shape = 'round',
  avatar,
  banner,
  onPick,
  onRemove,
  className,
}: {
  /** For the ids of its buttons (changeImageId). */
  idPrefix: string
  /** Their colors when there is no image: a username, or a group's slug. */
  colorKey: string
  /** Its initials when there is no photo; the colorKey by default. */
  name?: string
  /** A person's photo is round; a group's, a rounded square. */
  shape?: 'round' | 'square'
  avatar: string | null
  banner: string | null
  onPick: (kind: ProfileImageKind, file: File) => void
  onRemove: (kind: ProfileImageKind) => void
  className?: string
}) {
  const t = useTranslations('communities.edit')
  const files = useImageFiles(onPick)

  const camera = (kind: ProfileImageKind, has: boolean, label: string, position: string) => (
    <ImageCamera
      id={changeImageId(idPrefix, kind)}
      label={label}
      has={has}
      onUpload={() => files.choose(kind)}
      onRemove={() => onRemove(kind)}
      className={position}
    />
  )

  return (
    <fieldset className={className}>
      {/* Named by its section's title too: only for who navigates by groups. */}
      <legend className="sr-only">{t('images')}</legend>
      {/* As the page shows them: the banner (4:1) and the photo on its edge. */}
      <div className="relative mb-9">
        <IdentityBanner
          colorKey={colorKey}
          imageUrl={banner}
          className="aspect-5/1 w-full overflow-hidden rounded-lg"
        />
        {camera('banner', Boolean(banner), t('changeBanner'), 'top-2 right-2')}
        <div className="absolute -bottom-7 left-3">
          <UserAvatar
            name={name}
            colorKey={colorKey}
            imageUrl={avatar}
            size="xl"
            className={cn(
              'size-16 border-3 border-background text-lg',
              shape === 'round' ? 'rounded-full' : 'rounded-xl',
            )}
          />
          {camera('avatar', Boolean(avatar), t('changePhoto'), '-right-3 -bottom-1')}
        </div>
      </div>
      {files.input}
    </fieldset>
  )
}
