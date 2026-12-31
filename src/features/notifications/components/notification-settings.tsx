'use client'

import { CloudOffIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useState, useTransition } from 'react'
import { EmptyState } from '@/components/organisms/empty-state'
import { notify } from '@/components/organisms/toaster/notify'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { loadPreferences } from '../actions/load-preferences.action'
import { setPreference } from '../actions/set-preference.action'
import type { PreferenceType, Preferences } from '../notifications.types'

const GROUPS = [
  // specs/backend-answer-1230 BR-08: a group of a deleted account that passes to you.
  { id: 'activity', types: ['reply', 'mention', 'newFollower', 'milestone', 'groupOwnership'] },
  // specs/backend-answer-1217 Q3: the votes on your theses, after their result.
  { id: 'theses', types: ['thesisResolved', 'thesisVote'] },
  { id: 'market', types: ['priceAlert'] },
] as const satisfies readonly { id: string; types: readonly PreferenceType[] }[]

/**
 * What each type of notification may do, inside the notifications' panel
 * (specs/notification-settings NS-02 to NS-09): one switch per type, "in the app" only for now
 * (Q1). Asked when it shows; each switch saves when touched and goes back if that fails.
 */
export function NotificationSettings() {
  const t = useTranslations('notifications.settings')
  const [preferences, setPreferences] = useState<Preferences | 'failed' | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState<ReadonlySet<PreferenceType>>(new Set())
  const [, startTransition] = useTransition()

  useEffect(() => {
    let current = true
    startTransition(async () => {
      const result = await loadPreferences().catch(() => null)
      if (current) startTransition(() => setPreferences(result?.ok ? result.data : 'failed'))
    })
    return () => {
      current = false
    }
  }, [attempt])

  function show(type: PreferenceType, inApp: boolean) {
    setPreferences((now) => (now && now !== 'failed' ? { ...now, [type]: inApp } : now))
  }

  function busy(type: PreferenceType, isBusy: boolean) {
    setSaving((now) => {
      const next = new Set(now)
      if (isBusy) next.add(type)
      else next.delete(type)
      return next
    })
  }

  async function change(type: PreferenceType, inApp: boolean) {
    show(type, inApp)
    busy(type, true)
    const result = await setPreference({ type, inApp }).catch(() => null)
    busy(type, false)
    if (result?.ok) {
      // Only this one: another switch may be saving its own.
      show(type, result.data[type] ?? inApp)
      notify({ message: t('saved'), kind: 'success' })
    } else {
      show(type, !inApp)
      notify({ message: t('saveFailed'), kind: 'error' })
    }
  }

  if (preferences === null) return <SettingsSkeleton />
  if (preferences === 'failed') {
    return (
      <EmptyState
        icon={<CloudOffIcon />}
        title={t('failed')}
        action={
          <button
            type="button"
            onClick={() => {
              setPreferences(null)
              setAttempt((n) => n + 1)
            }}
            className="inline-flex h-9 tap items-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t('retry')}
          </button>
        }
      />
    )
  }
  // Only the types the backend sends; a group left without any is not shown (BA-09).
  const shown = GROUPS.map((group) => ({
    id: group.id,
    types: group.types.filter((type) => preferences[type] !== undefined),
  })).filter((group) => group.types.length > 0)
  return (
    <div className="arrive pb-4">
      {shown.map((group) => (
        <section key={group.id} aria-labelledby={`settings-${group.id}`}>
          <h3
            id={`settings-${group.id}`}
            className="px-4 pt-5 pb-1 type-section text-muted-foreground"
          >
            {t(`groups.${group.id}`)}
          </h3>
          <ul>
            {group.types.map((type) => (
              <PreferenceRow
                key={type}
                name={t(`types.${type}.name`)}
                description={t(`types.${type}.description`)}
                checked={preferences[type] === true}
                disabled={saving.has(type)}
                onChange={(inApp) => void change(type, inApp)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

/** One type: the whole row toggles its switch, at least 44px tall (NS-03). */
function PreferenceRow({
  name,
  description,
  checked,
  disabled,
  onChange,
}: {
  name: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <li>
      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control -- the control is Base UI's Switch inside it, which the rule does not know as one */}
      <label className="flex min-h-11 tap cursor-pointer items-center gap-4 px-4 py-3 hover:bg-surface has-data-disabled:cursor-not-allowed">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span id={`${id}-name`} className="type-ui font-semibold">
            {name}
          </span>
          <span id={`${id}-description`} className="type-meta text-muted-foreground">
            {description}
          </span>
        </span>
        <Switch
          checked={checked}
          disabled={disabled}
          onCheckedChange={onChange}
          aria-labelledby={`${id}-name`}
          aria-describedby={`${id}-description`}
        />
      </label>
    </li>
  )
}

function SettingsSkeleton() {
  return (
    // The groups and rows of the view, so nothing moves when it arrives.
    <div aria-hidden className="pb-4">
      {GROUPS.map((group) => (
        <div key={group.id}>
          <Skeleton className="mx-4 mt-6 mb-2 h-3 w-16" />
          {group.types.map((type) => (
            <div key={type} className="flex items-center gap-4 px-4 py-3">
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-3/4" />
              </div>
              <Skeleton className="h-[18.4px] w-8 rounded-full" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
