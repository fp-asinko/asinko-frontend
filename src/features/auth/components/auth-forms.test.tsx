import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { renderWithIntl } from '@/test/render-with-intl'
import { LogInForm } from './log-in-form'
import { ProfileForm } from './profile-form'
import { SignUpForm } from './sign-up-form'

const actions = vi.hoisted(() => ({
  logIn: vi.fn(),
  signUp: vi.fn(),
  createProfile: vi.fn(),
  setAvatar: vi.fn(),
  cropImage: vi.fn(),
  prepareImage: vi.fn(),
  checkUsername: vi.fn(async (_username: string) => 'unknown'),
  setBanner: vi.fn(),
  getSignupPrefill: vi.fn(async (): Promise<Record<string, unknown> | null> => null),
}))
vi.mock('../actions/log-in.action', () => ({ logIn: actions.logIn }))
vi.mock('../actions/sign-up.action', () => ({ signUp: actions.signUp }))
vi.mock('../actions/create-profile.action', () => ({ createProfile: actions.createProfile }))
vi.mock('../actions/set-avatar.action', () => ({
  setAvatar: actions.setAvatar,
  setBanner: actions.setBanner,
}))
// The onboarding's steps travel with the profile's form (specs/onboarding R2-5).
vi.mock('../onboarding/actions/load-onboarding-step.action', () => ({
  loadOnboardingStep: vi.fn(async () => ({ ok: false, error: 'api.errors.UNAVAILABLE' })),
}))
vi.mock('../onboarding/actions/save-onboarding-answers.action', () => ({
  saveOnboardingAnswers: vi.fn(),
}))
vi.mock('../onboarding/actions/finish-onboarding.action', () => ({
  finishOnboarding: vi.fn(async () => ({ ok: true, data: null })),
}))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('../actions/check-username.action', () => ({ checkUsername: actions.checkUsername }))
vi.mock('../actions/signup-prefill.action', () => ({
  getSignupPrefill: actions.getSignupPrefill,
}))
// jsdom draws no images: the picker's preparation is the library's, tested there.
vi.mock('@/lib/prepare-image', async (original) => ({
  ...(await original<typeof import('@/lib/prepare-image')>()),
  cropImage: actions.cropImage,
  prepareImage: actions.prepareImage,
}))
// jsdom has no image decoding: a cropper that reports the area it shows.
vi.mock('react-easy-crop', () => ({
  default: function Cropper(props: {
    cropShape: string
    cropperProps: Record<string, string>
    onCropComplete: (area: unknown, pixels: unknown) => void
  }) {
    useEffect(() => {
      props.onCropComplete({}, { x: 10, y: 20, width: 300, height: 300 })
    })
    return <div {...props.cropperProps} data-shape={props.cropShape} />
  },
}))

describe('auth forms (specs/auth AU-02 to AU-11, AU-18)', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('LogInForm', () => {
    it('logs in with the typed email and password, and says it is done', async () => {
      actions.logIn.mockResolvedValue({ ok: true, data: { needsProfile: false } })
      const onDone = vi.fn()
      renderWithIntl(<LogInForm onDone={onDone} />)
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'secret')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(actions.logIn).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret' })
      expect(onDone).toHaveBeenCalledWith({ needsProfile: false })
    })

    it('checks the fields before sending, each error tied to its field (AU-06, AU-18)', async () => {
      renderWithIntl(<LogInForm onDone={vi.fn()} />)
      await userEvent.type(screen.getByLabelText('Email'), 'ana@')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter a valid email')
      expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password')
      expect(actions.logIn).not.toHaveBeenCalled()
    })

    it('says wrong credentials in the alert, never which one (AU-04)', async () => {
      actions.logIn.mockResolvedValue({ ok: false, error: 'auth.errors.credentials' })
      const onDone = vi.fn()
      renderWithIntl(<LogInForm onDone={onDone} />)
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'nope')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password')
      expect(onDone).not.toHaveBeenCalled()
    })

    it('offers the link again to an email that never confirmed it (specs/launch-0104 LA-44)', async () => {
      actions.logIn.mockResolvedValue({ ok: false, error: 'auth.errors.emailNotConfirmed' })
      const onUnconfirmed = vi.fn()
      renderWithIntl(<LogInForm onDone={vi.fn()} onUnconfirmed={onUnconfirmed} />)
      await userEvent.type(screen.getByLabelText('Email'), ' ana@example.com ')
      await userEvent.type(screen.getByLabelText('Password'), 'long-enough')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(await screen.findByRole('alert')).toHaveTextContent('Confirm your email first.')
      await userEvent.click(screen.getByRole('button', { name: 'Send it again' }))
      expect(onUnconfirmed).toHaveBeenCalledWith('ana@example.com')
    })

    it('shows and hides the password', async () => {
      renderWithIntl(<LogInForm onDone={vi.fn()} />)
      const password = screen.getByLabelText('Password')
      expect(password).toHaveAttribute('type', 'password')
      await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
      expect(password).toHaveAttribute('type', 'text')
      expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    })

    it('speaks Spanish', () => {
      renderWithIntl(<LogInForm onDone={vi.fn()} />, { locale: 'es' })
      expect(screen.getByLabelText('Correo')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
    })
  })

  describe('SignUpForm (AU-05, design.md § 11)', () => {
    it('creates the account with only email and password', async () => {
      actions.signUp.mockResolvedValue({ ok: true, data: { needsProfile: true } })
      const onDone = vi.fn()
      renderWithIntl(<SignUpForm onDone={onDone} />)
      expect(screen.queryByLabelText('Username')).toBeNull()
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'long-enough')
      await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
      expect(actions.signUp).toHaveBeenCalledWith({
        email: 'ana@example.com',
        password: 'long-enough',
      })
      expect(onDone).toHaveBeenCalledWith({ needsProfile: true })
    })

    it('waits for the email when it must be confirmed, with where its link comes back (LA-40)', async () => {
      actions.signUp.mockResolvedValue({
        ok: true,
        data: { confirm: true, email: 'ana@example.com' },
      })
      const onDone = vi.fn()
      const onCheckEmail = vi.fn()
      renderWithIntl(
        <SignUpForm
          onDone={onDone}
          onCheckEmail={onCheckEmail}
          next="/es/hub/macro"
          landing="page"
        />,
      )
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'long-enough')
      await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
      expect(actions.signUp).toHaveBeenCalledWith({
        email: 'ana@example.com',
        password: 'long-enough',
        next: '/es/hub/macro',
        landing: 'page',
      })
      expect(onCheckEmail).toHaveBeenCalledWith('ana@example.com')
      expect(onDone).not.toHaveBeenCalled()
    })

    it('asks for 8 characters before sending (AU-06)', async () => {
      renderWithIntl(<SignUpForm onDone={vi.fn()} />)
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'short')
      await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
        'Use at least 8 characters',
      )
      expect(actions.signUp).not.toHaveBeenCalled()
    })

    it('puts a taken email next to its field, with the focus there (AU-08)', async () => {
      actions.signUp.mockResolvedValue({
        ok: false,
        error: 'auth.errors.emailTaken',
        fieldErrors: { email: ['auth.errors.emailTaken'] },
      })
      renderWithIntl(<SignUpForm onDone={vi.fn()} />)
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'long-enough')
      await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
      const email = await screen.findByLabelText('Email')
      expect(email).toHaveAccessibleDescription('There’s already an account with this email')
      expect(email).toHaveFocus()
    })
  })

  describe('ProfileForm, "Complete your profile" (AU-11, AU-21, specs/onboarding OB3-01 to OB3-04b)', () => {
    const accept = () => userEvent.click(screen.getByRole('checkbox', { name: /I’m 18 or older/ }))

    beforeEach(() => {
      actions.createProfile.mockResolvedValue({ ok: true, data: { username: 'ana_perez' } })
      actions.setAvatar.mockResolvedValue({ ok: true, data: null })
      actions.setBanner.mockResolvedValue({ ok: true, data: null })
      actions.checkUsername.mockReset().mockResolvedValue('unknown')
      vi.stubGlobal(
        'URL',
        Object.assign(URL, { createObjectURL: () => 'blob:photo', revokeObjectURL() {} }),
      )
    })

    it('starts from the suggested username, and waits for age and terms', async () => {
      const onDone = vi.fn()
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={onDone} />)
      expect(screen.getByLabelText('Username')).toHaveValue('ana_perez')
      const go = screen.getByRole('button', { name: 'Continue' })
      expect(go).toBeDisabled()
      await accept()
      await userEvent.click(go)
      // With email, an alias and public (OB3-02, OB3-04b).
      expect(actions.createProfile).toHaveBeenCalledWith({
        username: 'ana_perez',
        identity: 'ALIAS',
        displayName: '',
        isPrivate: false,
        accepted: true,
      })
      expect(actions.setAvatar).not.toHaveBeenCalled()
      expect(actions.setBanner).not.toHaveBeenCalled()
      expect(onDone).toHaveBeenCalled()
    })

    const PROVIDER_PHOTO =
      'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/a.webp'
    const PREFILL = {
      name: 'Ana Pérez',
      avatarUrl: PROVIDER_PHOTO,
      username: 'ana_g',
      identity: 'REAL',
      isPublic: false,
    }

    it('in the modal, is the first of four steps, with the preview in the panel (R3-12)', async () => {
      renderWithIntl(
        <Dialog open>
          <DialogContent showCloseButton={false}>
            <ProfileForm suggestion="ana_perez" onDone={vi.fn()} inModal />
          </DialogContent>
        </Dialog>,
      )
      const dialog = await screen.findByRole('dialog', { name: 'Complete your profile' })
      expect(screen.getByRole('progressbar', { name: 'Your progress' })).toHaveAttribute(
        'aria-valuetext',
        'Step 1 of 4',
      )
      expect(dialog).toHaveAccessibleDescription(/The images are optional/)
      const panel = screen.getByRole('complementary', { name: 'How others see you' })
      expect(panel).toHaveTextContent('@ana_perez')
      await userEvent.click(screen.getByRole('switch', { name: 'Private profile' }))
      expect(panel).toHaveTextContent('This profile is private.')
    })

    it('fills what the provider gave, and sends its photo as is (OB3-01)', async () => {
      actions.getSignupPrefill.mockResolvedValueOnce(PREFILL)
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      await vi.waitFor(() => expect(screen.getByLabelText('Username')).toHaveValue('ana_g'))
      expect(screen.getByRole('radio', { name: 'With your name' })).toBeChecked()
      expect(screen.getByLabelText('Name')).toHaveValue('Ana Pérez')
      expect(screen.getByRole('switch', { name: 'Private profile' })).toBeChecked()
      expect(screen.getByRole('button', { name: 'Remove photo' })).toBeInTheDocument()
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.createProfile).toHaveBeenCalledWith({
        username: 'ana_g',
        identity: 'REAL',
        displayName: 'Ana Pérez',
        isPrivate: true,
        avatarUrl: PROVIDER_PHOTO,
        accepted: true,
      })
      expect(actions.setAvatar).not.toHaveBeenCalled()
    })

    it('does not overwrite what the person already changed', async () => {
      let answer: (value: typeof PREFILL) => void = () => {}
      actions.getSignupPrefill.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      const field = screen.getByLabelText('Username')
      await userEvent.clear(field)
      await userEvent.type(field, 'mine')
      answer(PREFILL)
      await vi.waitFor(() =>
        expect(screen.getByRole('radio', { name: 'With your name' })).toBeChecked(),
      )
      expect(field).toHaveValue('mine')
    })

    it('removing the provider photo continues without one', async () => {
      actions.getSignupPrefill.mockResolvedValueOnce(PREFILL)
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      await userEvent.click(await screen.findByRole('button', { name: 'Remove photo' }))
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.createProfile.mock.calls[0]![0]).not.toHaveProperty('avatarUrl')
      expect(actions.setAvatar).not.toHaveBeenCalled()
    })

    it('asks the name with your name, and keeps it while an alias hides it (OB3-02)', async () => {
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      expect(screen.getByText('People find and mention you by your @username.')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('radio', { name: 'With your name' }))
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      const name = await screen.findByLabelText('Name')
      expect(name).toHaveAccessibleDescription(/Enter your name/)
      expect(actions.createProfile).not.toHaveBeenCalled()

      await userEvent.type(name, 'Ana')
      await userEvent.click(screen.getByRole('radio', { name: 'With an alias' }))
      await userEvent.click(screen.getByRole('radio', { name: 'With your name' }))
      expect(screen.getByLabelText('Name')).toHaveValue('Ana')
    })

    it('previews how others see you as you type (OB3-03)', async () => {
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      const preview = screen.getByRole('figure', { name: 'How others see you' })
      expect(preview).toHaveTextContent('@ana_perez')
      await userEvent.click(screen.getByRole('radio', { name: 'With your name' }))
      await userEvent.type(screen.getByLabelText('Name'), 'Ana')
      expect(preview).toHaveTextContent('Ana@ana_perez')
      await userEvent.click(screen.getByRole('radio', { name: 'With an alias' }))
      expect(preview).not.toHaveTextContent('Ana@')
    })

    it('frames the banner at 5:1 and uploads it after the profile (OB3-04a)', async () => {
      const wide = new Blob(['w'], { type: 'image/webp' })
      actions.cropImage.mockResolvedValue({ ok: true, blob: wide, width: 2400, height: 480 })
      const onDone = vi.fn()
      const { container } = renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={onDone} />)
      const [, bannerInput] = container.querySelectorAll<HTMLInputElement>('input[type=file]')
      await userEvent.upload(bannerInput!, new File(['img'], 'b.jpg', { type: 'image/jpeg' }))
      expect(await screen.findByRole('heading', { name: 'Frame your banner' })).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
      expect(actions.cropImage).toHaveBeenCalledWith(expect.any(File), expect.anything(), {
        width: 2400,
        height: 480,
      })
      expect(await screen.findByRole('button', { name: 'Change banner' })).toBeInTheDocument()
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.setBanner).toHaveBeenCalledOnce()
      expect(onDone).toHaveBeenCalled()
    })

    it('sends the private switch (OB3-04b)', async () => {
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      const toggle = screen.getByRole('switch', { name: 'Private profile' })
      expect(toggle).toHaveAccessibleDescription('No one else can open your profile.')
      await userEvent.click(toggle)
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.createProfile.mock.calls[0]![0]).toMatchObject({ isPrivate: true })
    })

    it('says whether the username is free while it is typed, for the one in the field (AU-24)', async () => {
      actions.checkUsername.mockImplementation(async (username: string) =>
        username === 'maria' ? 'taken' : 'available',
      )
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      const field = screen.getByLabelText('Username')
      // The suggested one is asked too, once the form shows.
      expect(await screen.findByText('@ana_perez is available')).toBeInTheDocument()

      await userEvent.clear(field)
      await userEvent.type(field, 'maria')
      await vi.waitFor(() => expect(field).toHaveAccessibleDescription('That username is taken'))
      expect(screen.queryByText(/is available/)).toBeNull()

      // Another one: "taken" goes, and it is asked again.
      await userEvent.type(field, '_2')
      expect(await screen.findByText('@maria_2 is available')).toBeInTheDocument()
      expect(field).not.toHaveAttribute('aria-invalid')
      // Only valid ones go to the server.
      expect(actions.checkUsername.mock.calls.map(([name]) => name)).not.toContain('m')
    })

    it('says nothing when it cannot tell', async () => {
      renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      await vi.waitFor(() => expect(actions.checkUsername).toHaveBeenCalledWith('ana_perez'))
      expect(screen.getByText('3 to 30 letters, numbers or _')).toBeInTheDocument()
    })

    it('back from Google, brings its name as the display name, to change or clear (AU-23)', async () => {
      renderWithIntl(
        <ProfileForm suggestion="ana_perez" suggestedName="Ana Pérez" onDone={vi.fn()} />,
      )
      await userEvent.click(screen.getByRole('radio', { name: 'With your name' }))
      const name = screen.getByLabelText('Name')
      expect(name).toHaveValue('Ana Pérez')
      await userEvent.clear(name)
      await userEvent.type(name, 'Ana P.')
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.createProfile).toHaveBeenCalledWith({
        username: 'ana_perez',
        identity: 'REAL',
        displayName: 'Ana P.',
        isPrivate: false,
        accepted: true,
      })
    })

    const PHOTO_TYPE = 'Use a JPEG, PNG or WebP image'

    async function pickPhoto(container: HTMLElement) {
      const file = new File(['img'], 'me.jpg', { type: 'image/jpeg' })
      await userEvent.upload(container.querySelector('input[type=file]')!, file)
      return file
    }

    it('frames the chosen photo by hand, then uploads it after creating the profile', async () => {
      const square = new Blob(['x'], { type: 'image/webp' })
      actions.cropImage.mockResolvedValue({ ok: true, blob: square, width: 400, height: 400 })
      const onDone = vi.fn()
      const { container } = renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={onDone} />)
      const file = await pickPhoto(container)

      // Only the cropper while framing, round, with the focus on its title.
      const title = await screen.findByRole('heading', { name: 'Frame your photo' })
      await vi.waitFor(() => expect(title).toHaveFocus())
      expect(screen.getByRole('group', { name: /Photo to frame/ })).toHaveAttribute(
        'data-shape',
        'round',
      )
      // The rest of the step hides with CSS, which jsdom does not apply: the e2e checks it.

      await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
      expect(actions.cropImage).toHaveBeenCalledWith(
        file,
        { x: 10, y: 20, width: 300, height: 300 },
        { width: 400, height: 400 },
      )
      expect(await screen.findByRole('button', { name: 'Remove photo' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Frame your photo' })).toBeNull()
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.setAvatar).toHaveBeenCalledOnce()
      expect((actions.setAvatar.mock.calls[0]![0] as FormData).get('file')).toBeInstanceOf(Blob)
      expect(onDone).toHaveBeenCalled()
    })

    it('goes back from framing without a photo', async () => {
      const { container } = renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={vi.fn()} />)
      await pickPhoto(container)
      await userEvent.click(await screen.findByRole('button', { name: 'Back' }))
      expect(screen.getByRole('button', { name: 'Add a photo' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove photo' })).toBeNull()
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.setAvatar).not.toHaveBeenCalled()
    })

    it('says when only the photo failed, and stays to try again', async () => {
      actions.cropImage.mockResolvedValue({
        ok: true,
        blob: new Blob(['x']),
        width: 400,
        height: 400,
      })
      actions.setAvatar.mockResolvedValue({ ok: false, error: 'auth.errors.photoUpload' })
      const onDone = vi.fn()
      const { container } = renderWithIntl(<ProfileForm suggestion="ana_perez" onDone={onDone} />)
      await pickPhoto(container)
      await userEvent.click(await screen.findByRole('button', { name: 'Apply' }))
      await screen.findByRole('button', { name: 'Remove photo' })
      await accept()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(await screen.findByText(/the photo didn’t upload/)).toBeInTheDocument()
      expect(onDone).not.toHaveBeenCalled()
    })

    it('says a picture it cannot use, and stays framing', async () => {
      actions.cropImage.mockResolvedValue({ ok: false, error: 'tooLarge' })
      const { container } = renderWithIntl(<ProfileForm onDone={vi.fn()} />)
      await pickPhoto(container)
      await userEvent.click(await screen.findByRole('button', { name: 'Apply' }))
      expect(await screen.findByText('That image is too large')).toHaveAttribute('role', 'alert')
      expect(screen.getByRole('heading', { name: 'Frame your photo' })).toBeInTheDocument()
    })

    it('turns down a file that is not a photo before framing it', async () => {
      const { container } = renderWithIntl(<ProfileForm onDone={vi.fn()} />)
      await userEvent.upload(
        container.querySelector('input[type=file]')!,
        new File(['gif'], 'me.gif', { type: 'image/gif' }),
        { applyAccept: false },
      )
      expect(await screen.findByText(PHOTO_TYPE)).toHaveAttribute('role', 'alert')
      expect(screen.queryByRole('heading', { name: 'Frame your photo' })).toBeNull()
    })
  })
})
