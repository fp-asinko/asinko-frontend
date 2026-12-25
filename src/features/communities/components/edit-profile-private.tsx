'use client'

import { useTranslations } from 'next-intl'
import { Controller, type Control } from 'react-hook-form'
import { Switch } from '@/components/ui/switch'
import type { EditProfileForm, EditProfileInput } from '../schemas/edit-profile.schema'

/**
 * "Private profile" in "Edit profile" (specs/onboarding OB3-04b): the same switch as "Complete your
 * profile", so it can be changed later. On, `isPublic: false`: only you can open your profile.
 */
export function PrivateProfileField({
  id,
  control,
}: {
  id: string
  control: Control<EditProfileForm, unknown, EditProfileInput>
}) {
  const t = useTranslations('communities.edit')
  return (
    <Controller
      control={control}
      name="isPublic"
      render={({ field }) => (
        // eslint-disable-next-line jsx-a11y/label-has-associated-control -- the control is Base UI's Switch inside it, which the rule does not know as one
        <label id={id} className="flex min-h-11 cursor-pointer items-center gap-4">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span id={`${id}-name`} className="type-action">
              {t('private')}
            </span>
            <span id={`${id}-hint`} className="type-meta text-muted-foreground">
              {t('privateHint')}
            </span>
          </span>
          <Switch
            checked={field.value === false}
            onCheckedChange={(checked) => field.onChange(!checked)}
            aria-labelledby={`${id}-name`}
            aria-describedby={`${id}-hint`}
          />
        </label>
      )}
    />
  )
}
