// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_UPLOAD_BYTES } from '@/lib/prepare-image'
import { uploadNewGroupImage } from './upload-new-group-image.action'

const ME = '00000000-0000-4000-8000-000000000100'
const deps = vi.hoisted(() => ({
  viewer: null as { id: string; username: string } | null,
  uploadSignedImage: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: async () => deps.viewer }))
vi.mock('@/lib/uploads/signed-image-upload', () => ({ uploadSignedImage: deps.uploadSignedImage }))

const WEBP = [...'RIFF']
  .map((c) => c.charCodeAt(0))
  .concat(
    [0, 0, 0, 0],
    [...'WEBP'].map((c) => c.charCodeAt(0)),
  )

function form(bytes = WEBP, extra = 0) {
  const data = new FormData()
  data.set('file', new Blob([new Uint8Array([...bytes, ...new Array(extra).fill(0)])]))
  return data
}

describe('uploadNewGroupImage (specs/community-create-images CI-01)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    deps.viewer = { id: ME, username: 'demo' }
    deps.uploadSignedImage.mockResolvedValue({ ok: true, data: { imageUrl: '/up.webp' } })
  })

  it('uploads as the session user, without a group, and answers its URL', async () => {
    expect(await uploadNewGroupImage(form())).toEqual({ ok: true, data: { imageUrl: '/up.webp' } })
    expect(deps.uploadSignedImage).toHaveBeenCalledWith('/api/v1/uploads/community-image', {
      userId: ME,
      body: expect.any(Blob),
      contentType: 'image/webp',
    })
  })

  it('asks for a session before anything (CI-06)', async () => {
    deps.viewer = null
    expect(await uploadNewGroupImage(form())).toEqual({
      ok: false,
      error: 'api.errors.UNAUTHENTICATED',
    })
    expect(deps.uploadSignedImage).not.toHaveBeenCalled()
  })

  it('refuses no file, something that is not an image, or one over 4 MB, before asking', async () => {
    expect(await uploadNewGroupImage(new FormData())).toMatchObject({
      error: 'createGroup.errors.imageType',
    })
    expect(await uploadNewGroupImage(form([...'<svg'].map((c) => c.charCodeAt(0))))).toMatchObject({
      error: 'createGroup.errors.imageType',
    })
    expect(await uploadNewGroupImage(form(WEBP, MAX_UPLOAD_BYTES))).toMatchObject({
      error: 'createGroup.errors.imageTooLarge',
    })
    expect(deps.uploadSignedImage).not.toHaveBeenCalled()
  })

  it.each([
    ['type', 'createGroup.errors.imageType'],
    ['upload', 'createGroup.errors.imageUpload'],
    ['unauthenticated', 'api.errors.UNAUTHENTICATED'],
  ] as const)('says a %s failure with its key (CI-04)', async (error, key) => {
    deps.uploadSignedImage.mockResolvedValue({ ok: false, error })
    expect(await uploadNewGroupImage(form())).toEqual({ ok: false, error: key })
  })
})
