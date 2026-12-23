import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { CreateGroupForm } from './create-group-form'

const deps = vi.hoisted(() => ({
  createGroup: vi.fn(),
  uploadNewGroupImage: vi.fn(),
  checkGroupSlug: vi.fn(),
  findSimilarGroups: vi.fn(),
  openGate: vi.fn(),
  notify: vi.fn(),
}))
vi.mock('@/components/organisms/toaster/notify', () => ({ notify: deps.notify }))
vi.mock('../../actions/create-group.action', () => ({ createGroup: deps.createGroup }))
vi.mock('../../actions/upload-new-group-image.action', () => ({
  uploadNewGroupImage: deps.uploadNewGroupImage,
}))
vi.mock('../../actions/check-group-slug.action', () => ({ checkGroupSlug: deps.checkGroupSlug }))
vi.mock('../../actions/find-similar-groups.action', () => ({
  findSimilarGroups: deps.findSimilarGroups,
}))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('@/components/organisms/auth-gate', async (original) => ({
  ...(await original<object>()),
  useAuthGate: () => ({ openGate: deps.openGate }),
}))
// The cropper hands back the image as soon as it opens: its own test crops.
vi.mock('./group-image-cropper', () => ({
  GroupImageCropper: ({ onApply }: { onApply: (blob: Blob) => void }) => (
    <button type="button" onClick={() => onApply(new Blob(['img']))}>
      Apply crop
    </button>
  ),
}))

const name = () => screen.getByRole('textbox', { name: /Name/ })
const handle = () => screen.getByRole('textbox', { name: /Handle/ })
const create = () => screen.getByRole('button', { name: 'Create group' })

/** Picks a photo or banner: the mocked cropper hands it back as soon as it opens. */
async function pickImage(kind: 'avatar' | 'banner') {
  const label = kind === 'avatar' ? 'Change photo' : 'Change banner'
  await userEvent.click(screen.getByRole('button', { name: label }))
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Upload image' }))
  const input = document.querySelector('input[type="file"]') as HTMLInputElement
  await userEvent.upload(input, new File(['x'], 'i.png', { type: 'image/png' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Apply crop' }))
}

describe('CreateGroupForm (specs/community-create)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() }),
    )
    deps.checkGroupSlug.mockResolvedValue('free')
    deps.findSimilarGroups.mockResolvedValue([])
    deps.createGroup.mockResolvedValue({ ok: true, data: { id: 'g1', slug: 'DividendosLatAm' } })
    deps.uploadNewGroupImage.mockResolvedValue({ ok: true, data: { imageUrl: '/i.webp' } })
  })

  it('numbers its six steps and marks the optional ones (CG-03)', () => {
    renderWithIntl(<CreateGroupForm />)
    expect(name()).toHaveAccessibleName(/Step 1 of 6.*Name/)
    expect(handle()).toHaveAccessibleName(/Step 2 of 6.*Handle/)
    expect(screen.getByRole('textbox', { name: /Description \(optional\)/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Rules \(optional\)/ })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Website \(optional\)/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change banner' })).toBeInTheDocument()
  })

  it('makes the handle from the name until it is edited, and says it is free (CG-05, CG-06)', async () => {
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    expect(handle()).toHaveValue('DividendosLatAm')
    expect(await screen.findByText('#DividendosLatAm is available')).toBeInTheDocument()

    await userEvent.clear(handle())
    await userEvent.type(handle(), 'divs')
    await userEvent.type(name(), '!')
    expect(handle()).toHaveValue('divs')
  })

  it('says a handle out of format without asking the backend (CG-07)', async () => {
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(handle(), 'bad-handle')
    await userEvent.tab()
    expect(
      await screen.findByText(/Use 3 to 30 letters or numbers, starting with a letter/),
    ).toBeInTheDocument()
    expect(deps.checkGroupSlug).not.toHaveBeenCalled()
  })

  it('shows the counter near the limit (CG-04)', async () => {
    renderWithIntl(<CreateGroupForm />)
    expect(screen.queryByText(/\/50$/)).toBeNull()
    await userEvent.type(name(), 'a'.repeat(40))
    expect(screen.getByText('40/50')).toBeInTheDocument()
  })

  it('waits for the name and the handle, then creates the group and goes to its page (CG-09, CG-10)', async () => {
    renderWithIntl(<CreateGroupForm />)
    expect(create()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.type(name(), 'Dividendos LatAm')
    await userEvent.click(create())
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/hub/DividendosLatAm'))
    expect(deps.createGroup).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Dividendos LatAm', slug: 'DividendosLatAm' }),
    )
    expect(deps.uploadNewGroupImage).not.toHaveBeenCalled()
    // On its page, a toast says it is ready (CG-21).
    expect(deps.notify).toHaveBeenCalledWith({ message: 'Your group is ready', kind: 'success' })
  })

  it('uploads the images first, then creates the group with them (specs/community-create-images CI-01)', async () => {
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    await pickImage('banner')
    await userEvent.click(create())
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/hub/DividendosLatAm'))
    const sent = deps.uploadNewGroupImage.mock.calls[0]?.[0] as FormData
    expect([...sent.keys()]).toEqual(['file'])
    expect(deps.uploadNewGroupImage.mock.invocationCallOrder[0]).toBeLessThan(
      deps.createGroup.mock.invocationCallOrder[0]!,
    )
    expect(deps.createGroup).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'DividendosLatAm', bannerUrl: '/i.webp' }),
    )
    expect(deps.notify).toHaveBeenCalledWith({ message: 'Your group is ready', kind: 'success' })
  })

  it('does not upload an image again when it retries after a refusal (CI-05)', async () => {
    deps.createGroup.mockResolvedValueOnce({
      ok: false,
      error: 'createGroup.errors.slugTaken',
      fieldErrors: { slug: ['createGroup.errors.slugTaken'] },
    })
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    await pickImage('avatar')
    await userEvent.click(create())
    expect(await screen.findByText('Already taken')).toBeInTheDocument()
    await userEvent.clear(handle())
    await userEvent.type(handle(), 'DividendosLatAm2')
    await userEvent.click(create())
    await waitFor(() => expect(router.push).toHaveBeenCalled())
    expect(deps.uploadNewGroupImage).toHaveBeenCalledTimes(1)
    expect(deps.createGroup).toHaveBeenLastCalledWith(
      expect.objectContaining({ slug: 'DividendosLatAm2', avatarUrl: '/i.webp' }),
    )
  })

  it('marks a taken handle and puts the focus there (CG-11)', async () => {
    deps.createGroup.mockResolvedValue({
      ok: false,
      error: 'createGroup.errors.slugTaken',
      fieldErrors: { slug: ['createGroup.errors.slugTaken'] },
    })
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    await userEvent.click(create())
    expect(await screen.findByText('Already taken')).toBeInTheDocument()
    expect(handle()).toHaveFocus()
    expect(router.push).not.toHaveBeenCalled()
  })

  it('opens the account window without a session, and keeps what was written on a failure (CG-11)', async () => {
    deps.createGroup.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    await userEvent.click(create())
    await waitFor(() => expect(deps.openGate).toHaveBeenCalled())

    deps.createGroup.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    await userEvent.click(create())
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be created')
    expect(name()).toHaveValue('Dividendos LatAm')
  })

  it('does not create the group if an image fails, and says which next to it (CI-04)', async () => {
    deps.uploadNewGroupImage.mockResolvedValue({
      ok: false,
      error: 'createGroup.errors.imageUpload',
    })
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    await pickImage('avatar')
    await userEvent.click(create())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "The photo couldn't be uploaded, so the group wasn't created.",
    )
    // In step 4, with the images it is about.
    expect(screen.getByRole('alert').closest('[role="group"]')).toHaveAttribute(
      'aria-labelledby',
      expect.stringMatching(/-images-title$/),
    )
    expect(screen.getByRole('button', { name: 'Change photo' })).toHaveFocus()
    expect(deps.createGroup).not.toHaveBeenCalled()
    expect(router.push).not.toHaveBeenCalled()
    expect(name()).toHaveValue('Dividendos LatAm')

    // Removed, its error goes with it.
    await userEvent.click(screen.getByRole('button', { name: 'Change photo' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    // Picked again and tried again, it goes through.
    await pickImage('avatar')
    deps.uploadNewGroupImage.mockResolvedValue({ ok: true, data: { imageUrl: '/i.webp' } })
    await userEvent.click(create())
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/hub/DividendosLatAm'))
  })

  it('opens the account window if the session ended before uploading (CI-06)', async () => {
    deps.uploadNewGroupImage.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'Dividendos LatAm')
    await pickImage('banner')
    await userEvent.click(create())
    await waitFor(() => expect(deps.openGate).toHaveBeenCalledWith('login'))
    expect(deps.createGroup).not.toHaveBeenCalled()
  })

  it('asks before leaving with something written (CG-12)', async () => {
    renderWithIntl(<CreateGroupForm />)
    const leave = () => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(leave()).toBe(false)
    await userEvent.type(name(), 'x')
    expect(leave()).toBe(true)
  })

  it('shows where the group will live, and offers others when the handle is taken (CG-19)', async () => {
    deps.checkGroupSlug.mockResolvedValue('taken')
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'DeFi')
    expect(screen.getByText('Its address: /hub/DeFi')).toBeInTheDocument()
    expect(await screen.findByText('Already taken')).toBeInTheDocument()
    deps.checkGroupSlug.mockResolvedValue('free')
    await userEvent.click(screen.getByRole('button', { name: '#DeFi2' }))
    expect(handle()).toHaveValue('DeFi2')
    expect(await screen.findByText('#DeFi2 is available')).toBeInTheDocument()
    // Chosen, the handle no longer follows the name.
    await userEvent.type(name(), ' Latam')
    expect(handle()).toHaveValue('DeFi2')
  })

  it('shows the groups that already have a name like it (CG-22)', async () => {
    deps.findSimilarGroups.mockResolvedValue([
      { handle: '#defi', name: 'DeFi', memberCount: 12880, path: '/hub/defi' },
    ])
    renderWithIntl(<CreateGroupForm />)
    await userEvent.type(name(), 'DeFi')
    const similar = await screen.findByRole('region', { name: 'Similar groups already exist' })
    expect(similar).toHaveTextContent('#defi')
    expect(similar).toHaveTextContent('12,880 members')
    expect(screen.getByRole('link', { name: /#defi/ })).toHaveAttribute('href', '/hub/defi')
  })

  it('keeps the actions in a bar that sticks over the phones bottom bar (CG-20)', () => {
    renderWithIntl(<CreateGroupForm />)
    expect(create().closest('[data-sticky-actions]')).not.toBeNull()
  })

  it('shows the rules and the website in the preview, the website only when valid (CG-08)', async () => {
    renderWithIntl(<CreateGroupForm />)
    const preview = screen.getByRole('region', { name: 'Preview' })
    await userEvent.type(screen.getByRole('textbox', { name: /Rules/ }), 'No spam.')
    expect(preview).toHaveTextContent('No spam.')
    const website = screen.getByRole('textbox', { name: /Website/ })
    await userEvent.type(website, 'not a link')
    await userEvent.tab()
    expect(preview).not.toHaveTextContent('not a link')
    await userEvent.clear(website)
    await userEvent.type(website, 'https://www.example.com/about')
    expect(preview).toHaveTextContent('example.com')
  })
})
