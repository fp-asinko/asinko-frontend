'use server'

import type { ActionResult } from '@/lib/result'
import { MAX_UPLOAD_BYTES } from '@/lib/prepare-image'
import { getViewer } from '@/lib/session'
import { uploadSignedImage } from '@/lib/uploads/signed-image-upload'
import { sniffImage } from '@/lib/uploads/sniff-image'

const UPLOAD_ERRORS = {
  type: 'createGroup.errors.imageType',
  unauthenticated: 'api.errors.UNAUTHENTICATED',
  upload: 'createGroup.errors.imageUpload',
} as const

/**
 * Uploads a new group's photo or banner before the group exists (specs/community-create-images
 * CI-01), already cropped and prepared in the browser: through the backend's signed URL, without
 * saving it anywhere. Its URL then goes in POST /communities. One call per image: two of 4 MB would
 * not fit in one Server Action. A public endpoint: checks the session, the size and the bytes.
 */
export async function uploadNewGroupImage(
  form: FormData,
): Promise<ActionResult<{ imageUrl: string }>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }

  const file = form.get('file')
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, error: 'createGroup.errors.imageType' }
  }
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'createGroup.errors.imageTooLarge' }
  const contentType = sniffImage(new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  if (!contentType) return { ok: false, error: 'createGroup.errors.imageType' }

  const uploaded = await uploadSignedImage('/api/v1/uploads/community-image', {
    userId: viewer.id,
    body: file,
    contentType,
  })
  return uploaded.ok ? uploaded : { ok: false, error: UPLOAD_ERRORS[uploaded.error] }
}
