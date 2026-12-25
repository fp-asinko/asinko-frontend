'use server'

import { setSessionAvatar } from '@/lib/auth/session'
import { MAX_UPLOAD_BYTES } from '@/lib/prepare-image'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { uploadSignedImage } from '@/lib/uploads/signed-image-upload'
import { sniffImage } from '@/lib/uploads/sniff-image'
import { saveAvatar, saveBanner } from '../lib/profile-api'

/**
 * The welcome screen's photo (specs/auth AU-21, design.md § 11), already cut square and prepared in
 * the browser: uploaded through the backend's signed URL and saved in the new profile. A public
 * endpoint: checks the session (a profile already) and the bytes itself. The same checks as
 * "Edit profile" (communities' uploadProfileImage): features do not import each other.
 */
export async function setAvatar(form: FormData): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'auth.errors.noSession' }
  const uploaded = await upload(form, '/api/v1/uploads/avatar', viewer.id)
  if (!uploaded.ok) return uploaded
  const saved = await saveAvatar(viewer.id, uploaded.data)
  if (!saved) return { ok: false, error: 'auth.errors.photoUpload' }
  // Its own avatar shows it at once (design.md § 14).
  await setSessionAvatar(saved)
  // The form's caller renders the page again when done (as createProfile).
  return { ok: true, data: null }
}

/**
 * The banner of "Complete your profile" (specs/onboarding OB3-04a), already cut 5:1 and prepared
 * in the browser: the same checks as the photo, through /uploads/profile-banner.
 */
export async function setBanner(form: FormData): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'auth.errors.noSession' }
  const uploaded = await upload(form, '/api/v1/uploads/profile-banner', viewer.id)
  if (!uploaded.ok) return uploaded
  const saved = await saveBanner(viewer.id, uploaded.data)
  return saved ? { ok: true, data: null } : { ok: false, error: 'auth.errors.bannerUpload' }
}

/** Checks the bytes and uploads them through the backend's signed URL: the image's URL. */
async function upload(
  form: FormData,
  path: '/api/v1/uploads/avatar' | '/api/v1/uploads/profile-banner',
  userId: string,
): Promise<ActionResult<string>> {
  const file = form.get('file')
  if (!(file instanceof Blob) || file.size === 0)
    return { ok: false, error: 'auth.errors.photoType' }
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'auth.errors.photoTooLarge' }
  const contentType = sniffImage(new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  if (!contentType) return { ok: false, error: 'auth.errors.photoType' }
  const uploaded = await uploadSignedImage(path, { userId, body: file, contentType })
  return uploaded.ok
    ? { ok: true, data: uploaded.data.imageUrl }
    : {
        ok: false,
        error: path.endsWith('avatar') ? 'auth.errors.photoUpload' : 'auth.errors.bannerUpload',
      }
}
