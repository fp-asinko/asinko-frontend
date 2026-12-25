'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { ChoiceGroup } from '@/components/molecules/choice-group'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { ActionResult } from '@/lib/result'
import { createProfile } from '../actions/create-profile.action'
import { setAvatar, setBanner } from '../actions/set-avatar.action'
import { getSignupPrefill } from '../actions/signup-prefill.action'
import { useAuthForm } from '../hooks/use-auth-form'
import { useUsernameCheck } from '../hooks/use-username-check'
import { IDENTITIES, profileSchema, type ProfileInput } from '../schemas/auth.schema'
import { AcceptTerms } from './accept-terms'
import { AuthField, FormAlert } from './auth-field'
import { ImagePicker } from './image-picker'
import { ProfileCardPreview } from './profile-card-preview'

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
 * "Complete your profile" (specs/onboarding R3-2; before, the welcome of specs/auth AU-11): the
 * username, already suggested, how you appear (with your name or an alias), the name, an optional
 * photo and banner, the private switch, and age and terms, with a preview of how others see you.
 * What the provider gave fills it when it arrives (OB3-01), only in the fields not touched yet.
 * Creates the profile, then uploads the photo and the banner; if only an image failed, it says so
 * and Continue tries it again (the profile already exists). Loaded after the page (seo.md § Zod).
 */
export function ProfileForm({
  suggestion,
  suggestedName,
  onDone,
}: {
  suggestion?: string | null
  /** Back from Google, its name (AU-23, design.md § 16), until the prefill says it. */
  suggestedName?: string | null
  /** With the username it chose: the welcome step may end on its profile (specs/signup-landing). */
  onDone: (username: string) => void
}) {
  const t = useTranslations('auth')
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
  const [accepted, identity, username, displayName] = useWatch({
    control: form.control,
    name: ['accepted', 'identity', 'username', 'displayName'],
  })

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

  return (
    <form noValidate onSubmit={submit} className="group/form flex flex-col gap-4">
      {/* While an image is framed, only the cropper: Continue waits for it. */}
      <div className="contents group-has-data-framing/form:hidden">
        <FormAlert message={alert} />
        <ProfileCardPreview
          username={username}
          displayName={alias ? null : displayName?.trim() || null}
          avatarUrl={photoUrl ?? suggestedPhoto}
          bannerUrl={bannerUrl}
        />
        <AuthField
          id={`${ids}-username`}
          label={t('fields.username.label')}
          hint={t('fields.username.hint')}
          confirmation={available && t('fields.username.available', { username: available })}
          autoComplete="username"
          autoCapitalize="none"
          field={form.register('username')}
          error={error('username')}
        />
        <div className="flex flex-col gap-1.5">
          <p id={`${ids}-identity`} className="type-action">
            {t('identity.label')}
          </p>
          <Controller
            control={form.control}
            name="identity"
            render={({ field }) => (
              <ChoiceGroup
                labelledBy={`${ids}-identity`}
                describedBy={alias ? `${ids}-alias` : undefined}
                options={IDENTITIES.map((value) => ({
                  value,
                  label: t(value === 'REAL' ? 'identity.real' : 'identity.alias'),
                }))}
                value={field.value}
                onChange={field.onChange}
                required
              />
            )}
          />
          {alias && (
            <p id={`${ids}-alias`} className="type-meta text-muted-foreground">
              {t('identity.aliasHint')}
            </p>
          )}
        </div>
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
      </div>
      <ImagePicker
        suggested={suggestedPhoto}
        onChange={(blob) => {
          photoTouched.current = true
          setSuggestedPhoto(null)
          photo.current = blob
          previewPhoto(blob)
        }}
      />
      <ImagePicker
        kind="banner"
        onChange={(blob) => {
          banner.current = blob
          previewBanner(blob)
        }}
      />
      <div className="contents group-has-data-framing/form:hidden">
        <Controller
          control={form.control}
          name="isPrivate"
          render={({ field }) => (
            // eslint-disable-next-line jsx-a11y/label-has-associated-control -- the control is Base UI's Switch inside it, which the rule does not know as one
            <label className="flex min-h-11 cursor-pointer items-center gap-4">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span id={`${ids}-private`} className="type-action">
                  {t('private.label')}
                </span>
                <span id={`${ids}-private-hint`} className="type-meta text-muted-foreground">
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
        <Button
          type="submit"
          size="lg"
          disabled={!accepted}
          aria-disabled={pending || undefined}
          className="mt-1 h-11 rounded-full font-semibold aria-disabled:opacity-35"
        >
          {pending ? t('welcome.pending') : t('welcome.submit')}
        </Button>
      </div>
    </form>
  )
}
