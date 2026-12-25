import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { EditableProfile, EditProfileField } from '../communities.types'
import { editProfileChangesSchema } from '../schemas/edit-profile.schema'
import { router } from '@/test/navigation-mock'
import { EditProfileDialog } from './edit-profile-dialog'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const action = vi.hoisted(() => ({ updateProfile: vi.fn() }))
vi.mock('../actions/update-profile.action', () => action)
// The cropper has its own tests: here it applies or goes back at once.
vi.mock('./image-cropper', () => ({
  ImageCropper: ({
    kind,
    onApply,
    onBack,
  }: {
    kind: string
    onApply: (image: object) => Promise<boolean>
    onBack: () => void
  }) => (
    <div>
      <p>Cropping {kind}</p>
      <button
        type="button"
        onClick={() =>
          void onApply({ imageUrl: '/mocks/avatar-demo.svg', preview: '/mocks/avatar-demo.svg' })
        }
      >
        Apply crop
      </button>
      <button type="button" onClick={onBack}>
        Back from crop
      </button>
    </div>
  ),
}))

const PROFILE: EditableProfile = {
  username: 'demo',
  displayName: 'Juan',
  headline: null,
  countryCode: 'AR',
  city: null,
  bio: 'On-chain analyst.',
  avatarUrl: null,
  bannerUrl: null,
  isPublic: true,
  openTo: [],
  links: ['https://x.com/juan'],
}

function renderDialog(
  profile: Partial<EditableProfile> = {},
  field: EditProfileField | null = null,
) {
  const onOpenChange = vi.fn()
  const onSaved = vi.fn()
  renderWithIntl(
    <EditProfileDialog
      layout="modal"
      open
      onOpenChange={onOpenChange}
      profile={{ ...PROFILE, ...profile }}
      field={field}
      onSaved={onSaved}
    />,
  )
  return { onOpenChange, onSaved }
}

const box = (name: string) => screen.getByRole('textbox', { name })
const save = () => screen.getByRole('button', { name: 'Save' })
const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement

/** The camera over an image, then Upload image, then the file (specs/profile-edit-flow EF-01). */
async function pickImage(name: 'Change photo' | 'Change banner') {
  await userEvent.click(camera(name))
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Upload image' }))
  await userEvent.upload(fileInput(), new File(['x'], 'me.png', { type: 'image/png' }))
}

/** The editor's camera: from lg the panel has its own, and jsdom sees both (EGP-13). */
const camera = (name: string) =>
  within(screen.getByRole('group', { name: 'Photo and banner' })).getByRole('button', { name })

describe('EditProfileDialog (specs/profile-edit, specs/profile-presentation, specs/profile-edit-flow)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    action.updateProfile.mockResolvedValue({ ok: true, data: null })
  })

  it('opens with what the profile has, in one list without section titles, the focus on the name', async () => {
    renderDialog()
    expect(screen.getByRole('dialog', { name: 'Edit profile' })).toBeInTheDocument()
    // No "Profile" nor "About you" titles (specs/edit-group-preview EGP-15); Links is its field's.
    expect(screen.queryByRole('region', { name: 'About you' })).toBeNull()
    expect(screen.getByRole('group', { name: 'Links' })).toBeInTheDocument()
    expect(box('About')).toBeInTheDocument()
    expect(box('Name')).toHaveValue('Juan')
    expect(box('Headline')).toHaveValue('')
    expect(screen.getByRole('group', { name: 'Location' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('AR')
    expect(box('About')).toHaveValue('On-chain analyst.')
    expect(box('About')).toHaveAccessibleDescription(/17\/2000/)
    expect(box('Link 1')).toHaveValue('https://x.com/juan')
    await vi.waitFor(() => expect(box('Name')).toHaveFocus())
  })

  it('opens on the field a prompt offered (PP-04)', async () => {
    renderDialog({}, 'headline')
    await vi.waitFor(() => expect(box('Headline')).toHaveFocus())
  })

  it('sends only what changed, then hands over and closes (PP-08)', async () => {
    const { onOpenChange, onSaved } = renderDialog()
    await userEvent.type(box('Headline'), 'Macro | Rates')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'BR')
    await userEvent.click(save())
    expect(action.updateProfile).toHaveBeenCalledWith({
      headline: 'Macro | Rates',
      countryCode: 'BR',
    })
    expect(onSaved).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('switches the profile to private, and sends it (OB3-04b)', async () => {
    renderDialog()
    await userEvent.click(screen.getByRole('switch', { name: /private profile/i }))
    await userEvent.click(save())
    expect(action.updateProfile).toHaveBeenCalledWith({ isPublic: false })
  })

  it('sends what the action takes: links as plain URLs (a bug: they went as objects)', async () => {
    renderDialog()
    await userEvent.type(box('Link 1'), '/more')
    await userEvent.click(save())
    const sent = action.updateProfile.mock.calls[0]![0]
    expect(sent).toEqual({ links: ['https://x.com/juan/more'] })
    expect(editProfileChangesSchema.safeParse(sent).success).toBe(true)
  })

  it('sends an empty list when the last link is removed (a bug: it was not saved)', async () => {
    renderDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Remove link 1' }))
    await userEvent.click(save())
    expect(action.updateProfile).toHaveBeenCalledWith({ links: [] })
  })

  it('counts a text near its limit, and stops one past it (PP-05)', async () => {
    renderDialog()
    await userEvent.click(box('Headline'))
    await userEvent.paste('x'.repeat(79))
    expect(screen.queryByText('79/100')).toBeNull()
    await userEvent.type(box('Headline'), 'x')
    expect(screen.getByText('80/100')).toBeInTheDocument()
    await userEvent.paste('x'.repeat(21))
    expect(box('Headline')).toHaveAttribute('aria-invalid', 'true')
    expect(box('Headline')).toHaveAccessibleDescription(/Up to 100 characters/)
    expect(save()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(save())
    expect(action.updateProfile).not.toHaveBeenCalled()
  })

  it('adds links up to five, with their mark, and takes one out (PP-06)', async () => {
    renderDialog()
    const links = screen.getByRole('group', { name: 'Links' })
    for (let added = 1; added < 5; added += 1) {
      await userEvent.click(within(links).getByRole('button', { name: 'Add link' }))
    }
    expect(within(links).getAllByRole('textbox')).toHaveLength(5)
    expect(within(links).queryByRole('button', { name: 'Add link' })).toBeNull()

    await userEvent.click(within(links).getByRole('button', { name: 'Remove link 3' }))
    expect(within(links).getAllByRole('textbox')).toHaveLength(4)
    // The focus goes to the link that takes its place.
    await vi.waitFor(() => expect(box('Link 3')).toHaveFocus())
    expect(within(links).getByRole('button', { name: 'Add link' })).toBeInTheDocument()
  })

  it('says what is wrong with a link that is not http(s), and does not send it (PP-06)', async () => {
    renderDialog()
    await userEvent.clear(box('Link 1'))
    await userEvent.type(box('Link 1'), 'javascript:alert(1)')
    expect(
      await screen.findByText('Enter a link that starts with http:// or https://'),
    ).toBeInTheDocument()
    expect(box('Link 1')).toHaveAttribute('aria-invalid', 'true')
    await userEvent.click(save())
    expect(action.updateProfile).not.toHaveBeenCalled()
  })

  it('marks the field the backend refused, and keeps what was written (PP-09)', async () => {
    action.updateProfile.mockResolvedValue({
      ok: false,
      error: 'communities.edit.errors.link',
      fieldErrors: { links: ['communities.edit.errors.link'] },
    })
    const { onOpenChange } = renderDialog()
    await userEvent.type(box('Link 1'), '/more')
    await userEvent.click(save())
    expect(
      await screen.findByText('Enter a link that starts with http:// or https://'),
    ).toBeInTheDocument()
    expect(box('Link 1')).toHaveValue('https://x.com/juan/more')
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })

  it('says a general failure, keeping what was written (PE-05)', async () => {
    action.updateProfile.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderDialog()
    await userEvent.type(box('About'), ' More.')
    await userEvent.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save. Try again.')
    expect(box('About')).toHaveValue('On-chain analyst. More.')
  })

  it('waits dimmed until something changed, in the footer with Cancel (EF-06, EF-07)', async () => {
    renderDialog()
    expect(save()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(save())
    expect(action.updateProfile).not.toHaveBeenCalled()
    // One change, the first: Save is ready at once (a bug: isValid stayed stale behind an ||).
    await userEvent.click(screen.getByRole('checkbox', { name: 'AMAs' }))
    expect(save()).not.toHaveAttribute('aria-disabled')
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('asks before discarding changes, and closes at once without any (PE-03, EF-08)', async () => {
    const view = renderDialog()
    // Two ×: by the title under lg, on the panel from lg (CSS shows one).
    await userEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]!)
    expect(view.onOpenChange).toHaveBeenCalledWith(false)
    view.onOpenChange.mockClear()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(view.onOpenChange).toHaveBeenCalledWith(false)

    view.onOpenChange.mockClear()
    await userEvent.type(box('About'), ' More.')
    await userEvent.keyboard('{Escape}')
    expect(view.onOpenChange).not.toHaveBeenCalled()
    const confirm = await screen.findByRole('alertdialog', { name: 'Discard changes?' })
    await userEvent.click(within(confirm).getByRole('button', { name: 'Discard' }))
    expect(view.onOpenChange).toHaveBeenCalledWith(false)
  })

  it('saves a cropped photo as it is applied, without Save, and says so (EF-02, EF-05)', async () => {
    const { onSaved, onOpenChange } = renderDialog()
    await pickImage('Change photo')
    expect(await screen.findByText('Cropping avatar')).toBeInTheDocument()
    // The footer gives way to the cropper's own Back and Apply.
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Apply crop' }))
    expect(action.updateProfile).toHaveBeenCalledWith({ avatarUrl: '/mocks/avatar-demo.svg' })
    expect(onSaved).toHaveBeenCalledOnce()
    expect(await screen.findByText('Photo updated.')).toBeInTheDocument()
    expect(screen.queryByText('Cropping avatar')).toBeNull()
    // Already saved: nothing is left for Save, and closing does not ask.
    expect(save()).toHaveAttribute('aria-disabled', 'true')
    // Two ×: by the title under lg, on the panel from lg (CSS shows one).
    await userEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]!)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('stays in the cropper when the image could not be saved (EF-04)', async () => {
    action.updateProfile.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    const { onSaved } = renderDialog()
    await userEvent.type(box('Headline'), 'Rates')
    await pickImage('Change banner')
    await userEvent.click(await screen.findByRole('button', { name: 'Apply crop' }))
    expect(screen.getByText('Cropping banner')).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Back from crop' }))
    expect(box('Headline')).toHaveValue('Rates')
  })

  it('removes an image after asking, and saves it at once (EF-03)', async () => {
    const { onSaved } = renderDialog({ bannerUrl: '/mocks/banner-demo.svg' })
    await userEvent.click(camera('Change banner'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }))
    const confirm = await screen.findByRole('alertdialog', { name: 'Remove your banner?' })
    expect(action.updateProfile).not.toHaveBeenCalled()
    await userEvent.click(within(confirm).getByRole('button', { name: 'Remove' }))
    expect(action.updateProfile).toHaveBeenCalledWith({ bannerUrl: null })
    expect(onSaved).toHaveBeenCalledOnce()
    expect(await screen.findByText('Banner updated.')).toBeInTheDocument()
    await vi.waitFor(() => expect(camera('Change banner')).toHaveFocus())
  })

  it('keeps the image when its removal is not confirmed, the focus back on its camera (EF-03)', async () => {
    renderDialog({ avatarUrl: '/mocks/avatar-demo.svg' })
    await userEvent.click(camera('Change photo'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }))
    const confirm = await screen.findByRole('alertdialog', { name: 'Remove your photo?' })
    expect(confirm).toHaveAccessibleDescription(/your initials/)
    await userEvent.click(within(confirm).getByRole('button', { name: 'Keep it' }))
    expect(action.updateProfile).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(camera('Change photo')).toHaveFocus())
  })

  it('leaves only the cropper Back while cropping, not a × that would read the same', async () => {
    renderDialog()
    await pickImage('Change photo')
    await screen.findByText('Cropping avatar')
    expect(screen.queryAllByRole('button', { name: 'Close' })).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Back from crop' }))
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(2)
  })

  it('says a removal that failed, by the images (EF-04)', async () => {
    action.updateProfile.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderDialog({ avatarUrl: '/mocks/avatar-demo.svg' })
    await userEvent.click(camera('Change photo'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }))
    const confirm = await screen.findByRole('alertdialog', { name: 'Remove your photo?' })
    await userEvent.click(within(confirm).getByRole('button', { name: 'Remove' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the image')
  })

  it('takes the focus back to the camera that started cropping; Esc there is Back (WCAG 2.4.3)', async () => {
    const { onOpenChange } = renderDialog()
    await pickImage('Change banner')
    await screen.findByText('Cropping banner')
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(camera('Change banner')).toHaveFocus())

    await pickImage('Change photo')
    await userEvent.click(await screen.findByRole('button', { name: 'Apply crop' }))
    await vi.waitFor(() => expect(camera('Change photo')).toHaveFocus())
  })

  it('goes back from cropping with what was written', async () => {
    renderDialog()
    await userEvent.type(box('Headline'), 'Rates')
    await pickImage('Change photo')
    await userEvent.click(await screen.findByRole('button', { name: 'Back from crop' }))
    expect(box('Headline')).toHaveValue('Rates')
  })

  it('says Saving… while it saves and never sends twice (PE-03)', async () => {
    action.updateProfile.mockReturnValue(new Promise(() => {}))
    renderDialog()
    await userEvent.type(box('About'), ' More.')
    await userEvent.click(save())
    const saving = await screen.findByRole('button', { name: 'Saving…' })
    expect(saving).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(saving)
    expect(action.updateProfile).toHaveBeenCalledOnce()
  })

  it('saves what the person is open to (specs/profile-showcase PS-09)', async () => {
    const { onSaved } = renderDialog({ openTo: ['QUESTIONS'] })
    const group = screen.getByRole('group', { name: 'Open to' })
    expect(within(group).getByRole('checkbox', { name: 'Questions' })).toBeChecked()
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Mentoring' }))
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Questions' }))
    await userEvent.click(save())
    expect(action.updateProfile).toHaveBeenCalledWith({ openTo: ['MENTORING'] })
    expect(onSaved).toHaveBeenCalled()
  })

  it('says under Open to when the server refuses it (WCAG 3.3.1)', async () => {
    action.updateProfile.mockResolvedValue({
      ok: false,
      error: 'communities.edit.errors.openTo',
      fieldErrors: { openTo: ['communities.edit.errors.openTo'] },
    })
    renderDialog()
    await userEvent.click(screen.getByRole('checkbox', { name: 'AMAs' }))
    await userEvent.click(save())
    const group = screen.getByRole('group', { name: 'Open to' })
    expect(await within(group).findByText('Choose each option once, from the list')).toBeVisible()
    expect(group).toHaveAccessibleDescription(/Choose each option once/)
  })

  it.each([
    ['openTo', () => screen.getByRole('checkbox', { name: 'Questions' })],
    ['bio', () => box('About')],
    ['location', () => screen.getByRole('combobox', { name: 'Country' })],
    ['avatar', () => camera('Change photo')],
    ['banner', () => camera('Change banner')],
  ] as const)('opens on %s when a step asks (PS-02, EF-10)', async (field, target) => {
    renderDialog({}, field)
    await vi.waitFor(() => expect(target()).toHaveFocus())
  })

  it('does not offer "Complete your profile" while it is not hidden (PS-14)', async () => {
    renderDialog()
    expect(screen.queryByRole('button', { name: 'Show "Complete your profile"' })).toBeNull()
  })

  it('shows "Complete your profile" again: clears the cookie and refreshes the page (PS-14)', async () => {
    document.cookie = 'asinko-profile-checklist=hidden; path=/'
    renderDialog()
    await userEvent.click(screen.getByRole('button', { name: 'Show "Complete your profile"' }))
    expect(document.cookie).not.toContain('asinko-profile-checklist=hidden')
    expect(router.refresh).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Show "Complete your profile"' })).toBeNull()
    expect(screen.getByText('You will see it again on your profile.')).toHaveFocus()
  })

  it('shows the profile as it is written in a light panel, without the logo nor what is missing (EGP-11, EL-01, EL-02, EL-08)', async () => {
    renderDialog()
    const preview = screen.getByRole('region', { name: 'Preview' })
    const panel = preview.closest('aside')
    expect(panel).toHaveClass('hidden', 'lg:flex', 'bg-surface', 'border-l')
    expect(panel).toHaveTextContent('How others see you')
    expect(panel).not.toHaveTextContent(/Missing|All complete|Asinko/)
    await userEvent.type(box('Headline'), 'Rates')
    expect(preview).toHaveTextContent('Rates')
  })

  it('changes the photo and the banner only in the form: the panel only shows (EL-05, EL-06)', () => {
    renderDialog()
    const panel = screen.getByRole('complementary')
    expect(within(panel).queryByRole('button', { name: /Change/ })).toBeNull()
    expect(camera('Change photo')).toBeInTheDocument()
    expect(camera('Change banner')).toBeInTheDocument()
    expect(document.querySelectorAll('input[type="file"]')).toHaveLength(1)
  })

  it('under lg, "Preview" shows it instead of the form, and "Edit" brings it back (EL-13, EL-15)', async () => {
    renderDialog()
    await userEvent.type(box('Headline'), 'Rates')
    const toggle = screen.getByRole('button', { name: 'Preview' })
    await userEvent.click(toggle)
    const [inBody] = screen.getAllByRole('region', { name: 'Preview' })
    expect(inBody).toHaveClass('lg:hidden')
    expect(inBody).toHaveTextContent('Rates')
    expect(box('Headline').closest('.max-lg\\:hidden')).not.toBeNull()
    expect(toggle).toHaveTextContent('Edit')
    expect(toggle).toHaveFocus()
    await userEvent.click(toggle)
    expect(screen.getAllByRole('region', { name: 'Preview' })).toHaveLength(1)
    expect(box('Headline')).toHaveValue('Rates')
  })
})
