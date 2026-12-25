import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm, useWatch } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { EditProfileForm, EditProfileInput } from '../schemas/edit-profile.schema'
import { PrivateProfileField } from './edit-profile-private'

function Harness({ isPublic, onValue }: { isPublic: boolean; onValue: (value: boolean) => void }) {
  const { control } = useForm<EditProfileForm, unknown, EditProfileInput>({
    defaultValues: { isPublic } as EditProfileForm,
  })
  onValue(useWatch({ control, name: 'isPublic' }))
  return <PrivateProfileField id="private" control={control} />
}

describe('PrivateProfileField (specs/onboarding OB3-04b)', () => {
  it('is on for a private profile, and turning it off makes it public', async () => {
    const onValue = vi.fn()
    renderWithIntl(<Harness isPublic={false} onValue={onValue} />)
    const toggle = screen.getByRole('switch', { name: 'Private profile' })
    expect(toggle).toBeChecked()
    expect(toggle).toHaveAccessibleDescription('No one else can open your profile.')
    await userEvent.click(toggle)
    expect(onValue).toHaveBeenLastCalledWith(true)
  })

  it('is off for a public one', () => {
    renderWithIntl(<Harness isPublic onValue={vi.fn()} />)
    expect(screen.getByRole('switch', { name: 'Private profile' })).not.toBeChecked()
  })
})
