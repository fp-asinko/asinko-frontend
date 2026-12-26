'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import { EyeOffIcon } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { IdentityBanner } from '@/components/molecules/identity-banner'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import type { ActionResult } from '@/lib/result'
import { createProfile } from '../actions/create-profile.action'
import { setAvatar, setBanner } from '../actions/set-avatar.action'
import { getSignupPrefill } from '../actions/signup-prefill.action'
import { useAuthForm } from '../hooks/use-auth-form'
import { useUsernameCheck } from '../hooks/use-username-check'
import { OnboardingPanel } from '../onboarding/components/onboarding-panel'
import { STEP_TITLE } from '../onboarding/components/pills'
import { StepProgress } from '../onboarding/components/step-progress'
import { profileSchema, type ProfileInput } from '../schemas/auth.schema'
import { AcceptTerms } from './accept-terms'
import { AuthField, FormAlert } from './auth-field'
import { IdentityChoice } from './identity-choice'
import { ImagePicker } from './image-picker'
import { ProfileSeen } from './profile-seen'

// The onboarding's steps travel in this chunk: the modal shows them right after this form, and a
// chunk of their own would add an entry to every page's manifest (specs/onboarding R2-5, seo.md).
export { OnboardingDialog } from '../onboarding/components/onboarding-dialog'

/** Uploads an image with its action, or nothing to do without one. */
async function upload(
  image: Blob | null,
  action: (body: FormData) => Promise<ActionResult<null>>,
): Promise<ActionResult<null>> {
  if (!image) return { ok: true, data: null }
  const body = new FormData()
  body.set('file', image)
  return action(body)
}

/** A preview URL of the chosen image, revoked when it changes. */
function usePreview() {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  return [url, (blob: Blob | null) => setUrl(blob ? URL.createObjectURL(blob) : null)] as const
}

/**
 * "Complete your profile" (specs/onboarding R3-2, R3-12; before, the welcome of specs/auth AU-11):
 * how you appear (with your name or an alias), the optional banner and photo, the username,
 * already suggested, and the name, the private switch, and age and terms, with a preview of how
 * others see you. In the account modal it is the onboarding's first step, as the simulation: "Step
 * 1 of 4", its title, and the preview in the dark panel from lg; on the page and in a phone, the
 * preview goes above the private switch.
 * What the provider gave fills it when it arrives (OB3-01), only in the fields not touched yet.
 * Creates the profile, then uploads the photo and the banner; if only an image failed, it says so
 * and Continue tries it again (the profile already exists). Loaded after the page (seo.md § Zod).
 */
export function ProfileForm({
  suggestion,
  suggestedName,
  onDone,
  inModal = false,
}: {
  suggestion?: string | null
  /** Back from Google, its name (AU-23, design.md § 16), until the prefill says it. */
  suggestedName?: string | null
  /** With the username it chose: the welcome step may end on its profile (specs/signup-landing). */
  onDone: (username: string) => void
  /** The onboarding's first step, in the wide modal (R3-12). */
  inModal?: boolean
}) {
  const t = useTranslations('auth')
  const gate = useTranslations('authGate')
  const ids = useId()
  const photo = useRef<Blob | null>(null)
  const banner = useRef<Blob | null>(null)
  const [photoUrl, previewPhoto] = usePreview()
  const [bannerUrl, previewBanner] = usePreview()
  // The provider's photo, already in our storage: sent as is while it stays chosen.
  const [suggestedPhoto, setSuggestedPhoto] = useState<string | null>(null)
  const photoTouched = useRef(false)
  // The one the backend kept: Continue again (an image failed) keeps it.
  const chosen = useRef('')
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: suggestion ?? '',
      // With email, an alias (OB3-02): the prefill may say otherwise.
      identity: 'ALIAS',
      displayName: suggestedName ?? '',
      isPrivate: false,
      accepted: false,
    },
  })
  const [accepted, identity, username, displayName, isPrivate] = useWatch({
    control: form.control,
    name: ['accepted', 'identity', 'username', 'displayName', 'isPrivate'],
  })
  // A refused image, below the banner and the photo (their pickers only show their pills).
  const [imageError, setImageError] = useState<string | null>(null)

  // The prefill (OB3-01): a failure leaves the form as it is, without an error.
  useEffect(() => {
    let live = true
    void getSignupPrefill()
      .catch(() => null)
      .then((prefill) => {
        if (!live || !prefill) return
        const fresh = (name: keyof ProfileInput) => !form.getFieldState(name).isDirty
        if (prefill.username && fresh('username')) form.setValue('username', prefill.username)
        if (prefill.name && fresh('displayName')) form.setValue('displayName', prefill.name)
        if (prefill.identity && fresh('identity')) form.setValue('identity', prefill.identity)
        if (prefill.isPublic === false && fresh('isPrivate')) form.setValue('isPrivate', true)
        if (prefill.avatarUrl && !photoTouched.current) setSuggestedPhoto(prefill.avatarUrl)
      })
    return () => {
      live = false
    }
    // Once, when the form shows: the form object does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [])

  async function save(values: ProfileInput): Promise<ActionResult<null>> {
    const avatarUrl = !photo.current && suggestedPhoto ? suggestedPhoto : undefined
    const created = await createProfile({ ...values, ...(avatarUrl ? { avatarUrl } : {}) })
    if (!created.ok) return created
    chosen.current = created.data.username
    const avatar = await upload(photo.current, setAvatar)
    if (!avatar.ok) return avatar
    // Uploaded: Continue again does not send it twice.
    photo.current = null
    const wide = await upload(banner.current, setBanner)
    if (wide.ok) banner.current = null
    return wide
  }
  const { submit, pending, alert, error } = useAuthForm(form, save, () => onDone(chosen.current))
  const { available } = useUsernameCheck(form)
  const alias = identity === 'ALIAS'
  const shownName = alias ? null : displayName?.trim() || null
  const shownPhoto = photoUrl ?? suggestedPhoto
  const colorKey = username || 'asinko'
  // While one image is framed, only its cropper: the other picker and the images go.
  const framingOther = 'group-has-data-framing/form:not-has-data-framing:hidden'

  const fields = (
    <form noValidate onSubmit={submit} className="group/form flex flex-col gap-4">
      {/* While an image is framed, only the cropper: Continue waits for it. */}
      <div className="contents group-has-data-framing/form:hidden">
        <FormAlert message={alert} />
        <div className="flex flex-col gap-2">
          <p id={`${ids}-identity`} className="sr-only">
            {t('identity.label')}
          </p>
          <Controller
            control={form.control}
            name="identity"
            render={({ field }) => (
              <IdentityChoice
                labelledBy={`${ids}-identity`}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="relative pb-9 group-has-data-framing/form:pb-0">
          <div
            aria-hidden
            className="h-20 overflow-hidden rounded-xl group-has-data-framing/form:hidden"
          >
            {bannerUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local blob: next/image does not take one
              <img src={bannerUrl} alt="" className="size-full object-cover" />
            ) : (
              <IdentityBanner colorKey={colorKey} className="size-full" />
            )}
          </div>
          {/* The photo first: its picker is the first one, as before (and in the tests). */}
          <div
            className={`absolute bottom-0 left-4 flex items-end gap-2.5 group-has-data-framing/form:static ${framingOther}`}
          >
            <span aria-hidden className="shrink-0 group-has-data-framing/form:hidden">
              {shownPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local blob: see above
                <img
                  src={shownPhoto}
                  alt=""
                  className="size-18 rounded-full border-3 border-background object-cover"
                />
              ) : (
                <UserAvatar
                  name={username || '?'}
                  colorKey={colorKey}
                  size="xl"
                  className="size-18 border-3 border-background text-[1.375rem]"
                />
              )}
            </span>
            <div className="pb-1 group-has-data-framing/form:w-full group-has-data-framing/form:pb-0">
              <ImagePicker
                compact
                suggested={suggestedPhoto}
                onError={setImageError}
                onChange={(blob) => {
                  photoTouched.current = true
                  setSuggestedPhoto(null)
                  photo.current = blob
                  previewPhoto(blob)
                }}
              />
            </div>
          </div>
          <div
            className={`absolute top-2.5 right-2.5 group-has-data-framing/form:static ${framingOther}`}
          >
            <ImagePicker
              kind="banner"
              compact
              onError={setImageError}
              onChange={(blob) => {
                banner.current = blob
                previewBanner(blob)
              }}
            />
          </div>
        </div>
        {imageError && (
          <p role="alert" className="type-meta text-destructive group-has-data-framing/form:hidden">
            {imageError}
          </p>
        )}
      </div>
      <div className="contents group-has-data-framing/form:hidden">
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <AuthField
            id={`${ids}-username`}
            label={t('fields.username.label')}
            hint={t('fields.username.hint')}
            confirmation={available && t('fields.username.available', { username: available })}
            autoComplete="username"
            autoCapitalize="none"
            prefix="@"
            field={form.register('username')}
            error={error('username')}
          />
          {/* Hidden with an alias, never unmounted: what was written stays (OB3-02). */}
          <div hidden={alias}>
            <AuthField
              id={`${ids}-display-name`}
              label={t('fields.displayName.labelRequired')}
              hint={t('fields.displayName.hint')}
              autoComplete="name"
              field={form.register('displayName')}
              error={error('displayName')}
            />
          </div>
          {alias && (
            <div className="flex flex-col gap-1.5">
              <p className="type-action">{t('fields.displayName.labelRequired')}</p>
              <p className="flex h-11 items-center gap-2 rounded-xl bg-surface px-3.5 type-ui text-muted-foreground">
                <EyeOffIcon aria-hidden className="size-3.5 shrink-0" />
                {t('fields.displayName.hidden')}
              </p>
              <p className="type-meta text-muted-foreground">{t('identity.aliasHint')}</p>
            </div>
          )}
        </div>
        <div className={inModal ? 'lg:hidden' : undefined}>
          <ProfileSeen
            username={username}
            displayName={shownName}
            avatarUrl={shownPhoto}
            isPrivate={isPrivate === true}
          />
        </div>
        <Controller
          control={form.control}
          name="isPrivate"
          render={({ field }) => (
            // eslint-disable-next-line jsx-a11y/label-has-associated-control -- the control is Base UI's Switch inside it, which the rule does not know as one
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-surface px-3.5 py-3">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span id={`${ids}-private`} className="type-ui font-bold">
                  {t('private.label')}
                </span>
                <span id={`${ids}-private-hint`} className="type-small text-muted-foreground">
                  {t('private.hint')}
                </span>
              </span>
              <Switch
                checked={field.value === true}
                onCheckedChange={(checked) => field.onChange(checked)}
                aria-labelledby={`${ids}-private`}
                aria-describedby={`${ids}-private-hint`}
              />
            </label>
          )}
        />
        <AcceptTerms id={`${ids}-accepted`} control={form.control} error={error('accepted')} />
        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            disabled={!accepted}
            aria-disabled={pending || undefined}
            className="h-11 rounded-full px-5 type-action aria-disabled:opacity-35 md:h-10"
          >
            {pending ? t('welcome.pending') : t('welcome.submit')}
          </Button>
        </div>
      </div>
    </form>
  )

  if (!inModal) return fields

  return (
    <div className="flex flex-col lg:min-h-160 lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-4 lg:max-h-[92dvh] lg:overflow-y-auto lg:px-8 lg:py-7">
        {/* Room on the right for the modal's ×, below lg (from lg it sits over the panel). */}
        <div className="flex min-h-11 items-center pr-10 md:min-h-10 lg:pr-0">
          <StepProgress current={1} total={4} />
        </div>
        <div className="flex flex-col gap-1.5">
          <DialogTitle className={STEP_TITLE}>{gate('title.profile')}</DialogTitle>
          <DialogDescription className="type-ui text-muted-foreground">
            {gate('profileValue')}
          </DialogDescription>
        </div>
        {fields}
      </div>
      <OnboardingPanel label={t('preview.label')}>
        <ProfileSeen
          username={username}
          displayName={shownName}
          avatarUrl={shownPhoto}
          isPrivate={isPrivate === true}
          tone="panel"
        />
      </OnboardingPanel>
    </div>
  )
}
