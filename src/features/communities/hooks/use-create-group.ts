'use client'

import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { useRouter } from '@/i18n/navigation'
import { notify } from '@/components/organisms/toaster/notify'
import { createGroup } from '../actions/create-group.action'
import { uploadNewGroupImage } from '../actions/upload-new-group-image.action'
import type { CreateGroupForm, CreateGroupInput } from '../schemas/create-group.schema'
import type { ProfileImageKind } from '../components/edit-profile-images'

const FIELDS = ['name', 'slug', 'description', 'rules', 'mainUrl'] as const
const URL_FIELD = { avatar: 'avatarUrl', banner: 'bannerUrl' } as const

export type GroupImages = Partial<Record<ProfileImageKind, Blob>>

export type CreateGroupState =
  | { status: 'idle' }
  | { status: 'creating' }
  /** Something other than a field failed: what is written stays, to try again (CG-11). */
  | { status: 'error'; error: string }
  /** An image could not be uploaded: the group was not created (specs/community-create-images Q1). */
  | { status: 'imageError'; kind: ProfileImageKind }
  | { status: 'created' }

/**
 * Uploads each image chosen, then creates the group with them and goes to its page
 * (specs/community-create-images CI-01 to CI-06): the group is born whole. An image that fails
 * stops it, nothing half made (Q1); one already uploaded is not uploaded again while it stays the
 * same (Q2). A field the backend refuses gets its error and the focus; without a session, the
 * account window opens.
 */
export function useCreateGroup(form: UseFormReturn<CreateGroupForm, unknown, CreateGroupInput>) {
  const t = useTranslations('createGroup')
  const router = useRouter()
  const { openGate } = useAuthGate()
  const [state, setState] = useState<CreateGroupState>({ status: 'idle' })
  // What each image uploaded as: the same Blob (the crop makes a new one per change) keeps its URL.
  const uploaded = useRef<Partial<Record<ProfileImageKind, { blob: Blob; url: string }>>>({})

  function needsLogin() {
    setState({ status: 'idle' })
    openGate('login')
  }

  /** The URL of each image, uploading what is new; null if one failed (its state already set). */
  async function uploadImages(images: GroupImages) {
    const urls: Partial<Record<'avatarUrl' | 'bannerUrl', string>> = {}
    for (const kind of ['avatar', 'banner'] as const) {
      const blob = images[kind]
      if (!blob) continue
      const known = uploaded.current[kind]
      if (known?.blob === blob) {
        urls[URL_FIELD[kind]] = known.url
        continue
      }
      const data = new FormData()
      data.set('file', blob)
      // A failed request (the network) is said as the image's failure too.
      const result = await uploadNewGroupImage(data).catch(() => null)
      if (result && !result.ok && result.error === 'api.errors.UNAUTHENTICATED') {
        needsLogin()
        return null
      }
      if (!result?.ok) {
        setState({ status: 'imageError', kind })
        return null
      }
      uploaded.current[kind] = { blob, url: result.data.imageUrl }
      urls[URL_FIELD[kind]] = result.data.imageUrl
    }
    return urls
  }

  async function submit(values: CreateGroupForm, images: GroupImages) {
    if (state.status === 'creating' || state.status === 'created') return
    setState({ status: 'creating' })
    const urls = await uploadImages(images)
    if (!urls) return

    // A failed request (the network) is not a refusal: said as an unexpected error, what is written stays.
    const result = await createGroup({ ...values, ...urls }).catch(() => null)
    if (!result) return setState({ status: 'error', error: 'createGroup.errors.unexpected' })
    if (!result.ok) {
      if (result.error === 'api.errors.UNAUTHENTICATED') return needsLogin()
      const field = FIELDS.find((name) => result.fieldErrors?.[name]?.[0])
      if (field) {
        setState({ status: 'idle' })
        form.setError(field, { message: result.fieldErrors?.[field]?.[0] }, { shouldFocus: true })
        return
      }
      return setState({ status: 'error', error: result.error })
    }

    // On its page, whole (CI-02, CG-21).
    notify({ message: t('ready'), kind: 'success' })
    setState({ status: 'created' })
    router.push(`/hub/${result.data.slug}`)
  }

  /** The image that failed was removed or changed: its error no longer holds (CI-04). */
  function clearImageError(kind: ProfileImageKind) {
    setState((current) =>
      current.status === 'imageError' && current.kind === kind ? { status: 'idle' } : current,
    )
  }

  return { state, submit, clearImageError }
}
