'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { InfoIcon, PlusIcon, XIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { ChoiceGroup } from '@/components/molecules/choice-group'
import { applyFormat, FormatToolbar, formatShortcut } from '@/components/molecules/format-toolbar'
import { MentionField } from '@/components/molecules/mention-assist'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Tabs } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { searchMentions } from '@/lib/mentions/search-mentions.action'
import { pollPath } from '@/lib/polls/paths'
import { cn } from '@/lib/utils'
import { createPoll } from '../actions/create-poll.action'
import type { CommunityOption } from '../composer.types'
import {
  createPollSchema,
  DEFAULT_POLL_DURATION,
  POLL_DESCRIPTION_ENABLED,
  POLL_DURATIONS,
  POLL_LIMITS,
  type CreatePollForm,
  type CreatePollInput,
  type PollDuration,
} from '../schemas/create-poll.schema'
import { BodyTabs } from './body-tabs'
import { CommunityPicker } from './community-picker'
import { ACTIONS_BAR, BARE, FIELD_BOX, PILL } from './editor-styles'
import { FormatTabs, type CreateFormat } from './format-tabs'
import { ProfileReach } from './profile-reach'

/** The other formats: the page swaps to their editor (specs/thesis-create § 2). */
type OtherFormat = Exclude<CreateFormat, 'POLL'>
const OTHER_FORMATS: readonly string[] = ['THOUGHT', 'TEXT', 'LINK', 'IMAGE', 'THESIS']

/** The numbers each message says: "Up to {max} characters", "At least {min} options". */
const ERROR_VALUES: Record<string, { max?: number; min?: number }> = {
  questionTooLong: { max: POLL_LIMITS.question },
  optionTooLong: { max: POLL_LIMITS.label },
  descriptionTooLong: { max: POLL_LIMITS.description },
  optionsMin: { min: POLL_LIMITS.minOptions },
  optionsMax: { max: POLL_LIMITS.maxOptions },
}
/** The poll's own messages; the post's (composer.errors.*) say the rest. */
const POLL_ERRORS = [
  'questionRequired',
  'questionTooLong',
  'optionRequired',
  'optionTooLong',
  'optionRepeated',
  'descriptionTooLong',
  'optionsMin',
  'optionsMax',
  'duration',
  'general',
] as const
const POST_ERRORS = ['community', 'invalid', 'invalidCommunity', 'ownProfileOnly'] as const

const blankOption = () => ({ label: '' })

/** BodyTabs asks what to preview; a poll has no preview (its card is not a post's, design § 2). */
const noPreview = () => null

/** From how many characters a field says how many are left: near its limit, not always. */
const nearLimit = (max: number) => Math.floor(max * 0.8)

/**
 * The poll's editor (specs/poll-create PL-02 to PL-12): the question, its optional description
 * (Q9), its options (2 to 6), how long it stays open, and the community. How it works is fixed
 * and said under the duration (Q3). There are no poll drafts in the backend: leaving with something
 * written asks first (the page's discard dialog), and nothing is kept in the browser.
 */
export function PollEditor({
  community,
  draftRef,
  onCancel,
  onFormat,
  onCommunityChange,
  onPublished,
  withDescription = POLL_DESCRIPTION_ENABLED,
}: {
  community: CommunityOption | null
  /** Whether something is written: the page asks before leaving. */
  draftRef: RefObject<(() => boolean) | null>
  onCancel: () => void
  /** Another format chosen in the tabs. */
  onFormat: (format: OtherFormat) => void
  onCommunityChange?: (community: CommunityOption | null) => void
  /** To the new poll's page (PL-11). */
  onPublished: (path: string) => void
  /** Whether it offers the description (PL-05): off until the backend keeps it (P-067). */
  withDescription?: boolean
}) {
  const t = useTranslations('composer')
  const ids = useId()
  const { openGate } = useAuthGate()
  const [chosen, setChosen] = useState<CommunityOption | null>(community)
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<CreatePollForm, unknown, CreatePollInput>({
    resolver: zodResolver(createPollSchema),
    defaultValues: {
      communityId: community?.id ?? '',
      question: '',
      description: '',
      options: [blankOption(), blankOption()],
      durationDays: DEFAULT_POLL_DURATION,
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const { register, control, handleSubmit, setError, setFocus, getValues, formState } = form
  const { fields, append, remove } = useFieldArray({ control, name: 'options' })
  const [question = '', description = '', options = []] = useWatch({
    control,
    name: ['question', 'description', 'options'],
  })

  useEffect(() => {
    draftRef.current = () => {
      const values = getValues()
      return Boolean(
        values.question.trim() ||
        values.description?.trim() ||
        values.options.some((option) => option.label.trim()),
      )
    }
    return () => {
      draftRef.current = null
    }
  }, [draftRef, getValues])

  // On arrival the focus goes where the person starts, the question, as the thesis's (WCAG
  // 2.4.3): loaded later than the tab's click, the page's own move would find nothing yet.
  useEffect(() => {
    setFocus('question')
  }, [setFocus])

  const full = fields.length >= POLL_LIMITS.maxOptions
  const complete = Boolean(
    chosen &&
    question.trim() &&
    options.filter((option) => option.label.trim()).length >= POLL_LIMITS.minOptions,
  )

  function addOption() {
    if (full) return
    // The focus goes to the new option's field (PL-15).
    append(blankOption(), { shouldFocus: true })
  }
  function removeOption(index: number) {
    if (fields.length <= POLL_LIMITS.minOptions) return
    remove(index)
    // To the option before, or to the one now first: never lost on the page (WCAG 2.4.3).
    requestAnimationFrame(() => setFocus(`options.${Math.max(0, index - 1)}.label`))
  }

  async function publish(values: CreatePollInput) {
    setServerError(null)
    const result = await createPoll(values)
    if (result.ok) {
      onPublished(pollPath(result.data.id))
      return
    }
    if (result.error === 'api.errors.UNAUTHENTICATED') {
      openGate('post')
      return
    }
    for (const [field, keys] of Object.entries(result.fieldErrors ?? {})) {
      const key = keys?.[0]
      if (
        key &&
        (field === 'communityId' ||
          field === 'question' ||
          field === 'description' ||
          field === 'options')
      ) {
        setError(field, { message: key })
      }
    }
    setServerError(result.error)
  }

  /** A key of the schema or the action, said: the poll's own, a post's, or the general one. */
  function say(key: string | undefined) {
    const name = key?.replace(/^composer\.(poll\.)?errors\./, '') ?? ''
    if (key?.startsWith('composer.poll.errors.')) {
      const poll = POLL_ERRORS.find((each) => each === name)
      if (poll) return t(`poll.errors.${poll}`, ERROR_VALUES[poll] ?? {})
    }
    const post = POST_ERRORS.find((each) => each === name)
    return post ? t(`errors.${post}`) : t('poll.errors.general')
  }
  const said = (message: string | undefined) => (message ? [{ message: say(message) }] : undefined)
  const optionErrors = formState.errors.options
  const descriptionError = formState.errors.description?.message
  // The description's field, for the format toolbar and the $ # @ suggestions (as a post's body).
  const descriptionField = register('description')
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // aria-disabled, not disabled: the focused button keeps the focus (WCAG 2.4.3). Pressed
        // with something missing, every field says what it needs (WCAG 3.3.1). Never twice.
        if (formState.isSubmitting) return event.preventDefault()
        void handleSubmit(publish)(event)
      }}
    >
      <Tabs
        value="POLL"
        onValueChange={(next) => {
          if (typeof next === 'string' && OTHER_FORMATS.includes(next)) {
            onFormat(next as OtherFormat)
          }
        }}
        className="flex flex-1 flex-col gap-0"
      >
        <div className="flex stagger flex-col gap-4">
          {/* No Drafts: the backend keeps no poll drafts (PL-12). */}
          <FormatTabs />

          {/* The question: its own box, as a post's title (PL-03). */}
          <Field data-invalid={Boolean(formState.errors.question) || undefined} className="gap-1">
            <FieldLabel htmlFor={`${ids}-question`} className="sr-only">
              {t('poll.question.label')}
            </FieldLabel>
            <Textarea
              id={`${ids}-question`}
              rows={2}
              placeholder={t('poll.question.placeholder')}
              {...register('question')}
              aria-invalid={Boolean(formState.errors.question) || undefined}
              aria-required
              aria-describedby={`${ids}-question-count ${ids}-question-error`}
              className={cn(FIELD_BOX, 'min-h-14 resize-none py-3.5 font-semibold')}
            />
            <div className="flex justify-between gap-2 px-1 type-meta">
              <FieldError
                id={`${ids}-question-error`}
                errors={said(formState.errors.question?.message)}
              />
              <span
                id={`${ids}-question-count`}
                className={cn(
                  'ml-auto tabular-nums',
                  question.length > POLL_LIMITS.question
                    ? 'font-bold text-destructive'
                    : 'text-muted-foreground',
                )}
              >
                {t('fields.counter', { count: question.length, max: POLL_LIMITS.question })}
              </span>
            </div>
          </Field>

          {/* The description (Q9, PL-05): a post body's box, its toolbar and $ # @ suggestions,
              without Preview. Optional: its placeholder says so. Off until P-067. */}
          {withDescription && (
            <Field data-invalid={Boolean(descriptionError) || undefined} className="gap-1">
              <FieldLabel htmlFor={`${ids}-description`} className="sr-only">
                {t('poll.description.label')}
              </FieldLabel>
              <BodyTabs draft={noPreview} toolbar={<FormatToolbar fieldRef={descriptionRef} />}>
                <div className="relative">
                  <Textarea
                    id={`${ids}-description`}
                    placeholder={t('poll.description.placeholder')}
                    {...descriptionField}
                    ref={(element) => {
                      descriptionField.ref(element)
                      descriptionRef.current = element
                    }}
                    // Ctrl/⌘ + B, I and K format the chosen text, as in a post's body.
                    onKeyDown={(event) => {
                      const kind = formatShortcut(event)
                      if (!kind) return
                      event.preventDefault()
                      applyFormat(event.currentTarget, kind)
                    }}
                    aria-invalid={Boolean(descriptionError) || undefined}
                    aria-describedby={`${ids}-description-help ${ids}-description-count ${ids}-description-error`}
                    className={cn(
                      BARE,
                      'min-h-24 resize-none text-base leading-[1.55] md:text-base',
                    )}
                  />
                  <MentionField fieldRef={descriptionRef} search={searchMentions} />
                </div>
              </BodyTabs>
              {/* As a post's body: it takes Markdown, and says so (ui-reviewer, 2026-12-17). */}
              <div className="flex gap-2 px-1 type-meta">
                <p id={`${ids}-description-help`} className="text-muted-foreground">
                  {t('fields.bodyHelp')}
                </p>
                <Counter
                  id={`${ids}-description-count`}
                  length={description.length}
                  max={POLL_LIMITS.description}
                />
              </div>
              <FieldError
                id={`${ids}-description-error`}
                errors={said(descriptionError)}
                className="px-1 type-meta"
              />
            </Field>
          )}

          {/* The options (PL-04): a group with its name, each field says its number. */}
          <fieldset aria-describedby={`${ids}-options-error`} className="flex flex-col gap-3">
            <legend className="mb-2 type-small font-semibold">{t('poll.options.legend')}</legend>
            <ol className="flex flex-col gap-3">
              {fields.map((field, index) => {
                const n = index + 1
                const labelError = optionErrors?.[index]?.label?.message
                return (
                  <li key={field.id} className="flex flex-col gap-1.5">
                    <Field data-invalid={Boolean(labelError) || undefined} className="gap-1">
                      <FieldLabel htmlFor={`${ids}-option-${field.id}`} className="sr-only">
                        {t('poll.options.label', { n })}
                      </FieldLabel>
                      <div className="flex items-center gap-2">
                        <Input
                          id={`${ids}-option-${field.id}`}
                          placeholder={t('poll.options.placeholder', { n })}
                          {...register(`options.${index}.label`)}
                          aria-invalid={Boolean(labelError) || undefined}
                          aria-required
                          aria-describedby={`${ids}-option-${field.id}-count ${ids}-option-${field.id}-error`}
                          className={cn(FIELD_BOX, 'h-11')}
                        />
                        {fields.length > POLL_LIMITS.minOptions && (
                          <button
                            type="button"
                            onClick={() => removeOption(index)}
                            aria-label={t('poll.options.remove', { n })}
                            className="inline-flex size-11 shrink-0 tap items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:size-9"
                          >
                            <XIcon aria-hidden className="size-4" />
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2 px-1 type-meta">
                        <FieldError
                          id={`${ids}-option-${field.id}-error`}
                          errors={said(labelError)}
                        />
                        <Counter
                          id={`${ids}-option-${field.id}-count`}
                          length={options[index]?.label.length ?? 0}
                          max={POLL_LIMITS.label}
                        />
                      </div>
                    </Field>
                  </li>
                )
              })}
            </ol>
            <FieldError
              id={`${ids}-options-error`}
              errors={said(optionErrors?.root?.message ?? optionErrors?.message)}
              className="type-meta"
            />
            {full ? (
              // Instead of the button, why there is no more (PL-15).
              // Said when it replaces the button, not only shown (PL-15).
              <p role="status" className="type-meta text-muted-foreground">
                {t('poll.options.max', { max: POLL_LIMITS.maxOptions })}
              </p>
            ) : (
              <button
                type="button"
                onClick={addOption}
                className={cn(PILL, 'w-fit gap-1.5 bg-muted text-foreground hover:bg-muted-hover')}
              >
                <PlusIcon aria-hidden className="size-4" />
                {t('poll.options.add')}
              </button>
            )}
          </fieldset>

          {/* How long it stays open (PL-06), as the thesis's deadline shortcuts. */}
          <div className="flex flex-col gap-2">
            <span id={`${ids}-duration-label`} className="type-small font-semibold">
              {t('poll.duration.label')}
            </span>
            <Controller
              control={control}
              name="durationDays"
              render={({ field }) => (
                <ChoiceGroup
                  labelledBy={`${ids}-duration-label`}
                  size="sm"
                  options={POLL_DURATIONS.map((days) => ({
                    value: String(days),
                    label: t('poll.duration.days', { count: days }),
                  }))}
                  value={String(field.value)}
                  onChange={(value) => field.onChange(Number(value) as PollDuration)}
                />
              )}
            />
            {/* How every poll works, fixed (Q3, PL-07). */}
            <p className="flex items-start gap-1.5 type-meta text-muted-foreground">
              <InfoIcon aria-hidden className="mt-px size-3.5 shrink-0" />
              {t('poll.rules')}
            </p>
          </div>
        </div>

        {/* Where it goes and whether the profile shows it, above the actions (as a post's). */}
        <Field
          data-invalid={Boolean(formState.errors.communityId) || undefined}
          className="mt-4 items-start gap-1.5"
        >
          <Controller
            control={control}
            name="communityId"
            render={({ field }) => (
              <div className="flex flex-wrap items-center gap-1.5">
                <FieldLabel
                  htmlFor={`${ids}-community`}
                  className="mr-0.5 type-small text-muted-foreground"
                >
                  {t('community.publishIn')}
                </FieldLabel>
                <CommunityPicker
                  id={`${ids}-community`}
                  value={chosen}
                  onChange={(next) => {
                    setChosen(next)
                    field.onChange(next?.id ?? '')
                    onCommunityChange?.(next)
                  }}
                  invalid={Boolean(formState.errors.communityId)}
                  describedBy={`${ids}-community-error ${ids}-community-reach`}
                />
              </div>
            )}
          />
          {chosen && <ProfileReach id={`${ids}-community-reach`} own={chosen.own} />}
          <FieldError
            id={`${ids}-community-error`}
            errors={said(formState.errors.communityId?.message)}
            className="type-meta"
          />
        </Field>

        {serverError && (
          <p role="alert" className="mt-3 type-small text-destructive">
            {say(serverError)}
          </p>
        )}

        {/* Cancel and Publish, on the right; sticky in phones, as a post's (SF-06, ST-07). */}
        <div data-sticky-actions className={ACTIONS_BAR}>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className={cn(PILL, 'text-muted-foreground hover:bg-muted hover:text-foreground')}
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              aria-disabled={!complete || formState.isSubmitting || undefined}
              className={cn(PILL, 'bg-primary text-primary-foreground hover:bg-primary/85')}
            >
              {formState.isSubmitting ? t('submitting') : t('submit')}
            </button>
          </div>
        </div>
      </Tabs>
    </form>
  )
}

/**
 * How many characters are written of how many, once near the limit (an option's, the description's):
 * the excess shows while typing, not only on publishing. Red past it. Empty before, so the row
 * keeps no room and the field's description reads nothing.
 */
function Counter({ id, length, max }: { id: string; length: number; max: number }) {
  const t = useTranslations('composer')
  return (
    <span
      id={id}
      className={cn(
        'ml-auto shrink-0 tabular-nums',
        length > max ? 'font-bold text-destructive' : 'text-muted-foreground',
      )}
    >
      {length >= nearLimit(max) ? t('fields.counter', { count: length, max }) : null}
    </span>
  )
}
