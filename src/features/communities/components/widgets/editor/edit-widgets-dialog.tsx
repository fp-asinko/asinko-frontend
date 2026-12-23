'use client'

import { ArrowLeftIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
  useTransition,
  type RefObject,
} from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AsinkoLogo } from '@/components/ui/asinko-logo'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useRouter } from '@/i18n/navigation'
import { WIDGET_LIMITS, WIDGET_TYPES } from '@/lib/api/contract/widgets'
import { cn } from '@/lib/utils'
import { saveWidgets } from '../../../actions/save-widgets.action'
import type { CommunityWidget } from '../../../communities.types'
import {
  draftsReducer,
  newDraft,
  rulesDraft,
  toDraft,
  toInput,
  type WidgetDraft,
} from '../../../lib/widget-drafts'
import { ButtonsWidgetForm } from './buttons-widget-form'
import { CalendarWidgetForm } from './calendar-widget-form'
import { CommunitiesWidgetForm } from './communities-widget-form'
import { useWidgetError } from './form-parts'
import { ImagesWidgetForm } from './images-widget-form'
import { RulesWidgetForm } from './rules-widget-form'
import { TextWidgetForm } from './text-widget-form'
import { WidgetList } from './widget-list'
import { WidgetsPreview, type PreviewAbout } from './widgets-preview'

/** Phones: the whole screen, as "Edit profile". */
const SHEET =
  'inset-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 pt-[env(safe-area-inset-top)] sm:max-w-none data-open:slide-in-from-bottom-10 data-open:zoom-in-100 data-closed:slide-out-to-bottom-10 data-closed:zoom-out-100'

/** Desktop: a window near the top, as Reddit's "Edit widgets"; its body scrolls. */
const MODAL =
  'top-[8dvh] flex max-h-[84dvh] w-[calc(100%-2rem)] max-w-140 -translate-y-0 flex-col gap-0 rounded-2xl p-0 sm:max-w-140'

const PILL =
  'inline-flex h-11 tap items-center justify-center rounded-full px-4 type-action font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-50 aria-disabled:active:scale-100 md:h-9'

const ICON =
  'inline-flex size-9 shrink-0 tap items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50'

type View = { kind: 'list' } | { kind: 'edit'; key: string; isNew: boolean }

/**
 * "Edit widgets", as Reddit's (specs/community-widgets CW-08 to CW-12): the list of a group's
 * widgets, each edited in a form inside the same window (with Back), added with "Add widget",
 * moved, deleted after asking. Nothing reaches the group until Save sends the whole list; then the
 * page renders again. Closing with changes asks first. A window in desktop, the full screen in
 * phones. Loaded on first use.
 */
export function EditWidgetsDialog({
  layout,
  open,
  onOpenChange,
  slug,
  handle,
  about,
  communityId,
  widgets,
  updatedAt = null,
  onReload,
  onSaved,
  returnFocusTo,
  rulesText,
}: {
  layout: 'sheet' | 'modal'
  open: boolean
  onOpenChange: (open: boolean) => void
  slug: string
  /** The group's handle, under the title (EW-04). */
  handle: string
  /** What "Community details" shows, for the panel's preview (EW-07); without it, no panel. */
  about?: PreviewAbout
  communityId: string
  widgets: CommunityWidget[]
  /** When `widgets` were saved, sent as `ifUpdatedAt` (specs/backend-answer-1223 BA-11). */
  updatedAt?: string | null
  /** After a conflict, "Reload": the window starts again from the page's new list (BA-12). */
  onReload?: () => void
  onSaved: () => void
  returnFocusTo?: RefObject<HTMLElement | null>
  /**
   * The group's rules text, to start with it as a new Rules widget, open in its form (CW-05, PO
   * 2026-12-22). Not when the group already has its 20 widgets.
   */
  rulesText?: string
}) {
  const t = useTranslations('communities.widgets')
  const error = useWidgetError()
  const router = useRouter()
  const ids = useId()
  const formId = `${ids}-form`
  const [fromRules] = useState(() =>
    rulesText && widgets.length < WIDGET_LIMITS.widgets
      ? rulesDraft(rulesText, t('about.rules'))
      : null,
  )
  const [drafts, dispatch] = useReducer(draftsReducer, widgets, (saved) => [
    ...saved.map(toDraft),
    ...(fromRules ? [fromRules] : []),
  ])
  const [view, setView] = useState<View>(
    fromRules ? { kind: 'edit', key: fromRules.key, isNew: true } : { kind: 'list' },
  )
  const [dirty, setDirty] = useState(fromRules !== null)
  // The widget being written, as its form holds it now: only the preview reads it (EW-08).
  const [live, setLive] = useState<WidgetDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const [reloading, startReloading] = useTransition()
  const conflictRef = useRef<HTMLDivElement>(null)
  // Under a long list on a phone, the notice could be below the fold: brought into view.
  useEffect(() => {
    if (conflict) conflictRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [conflict])
  const [confirming, setConfirming] = useState<'close' | 'delete' | null>(null)
  const [saving, startSaving] = useTransition()
  const modal = layout === 'modal'
  const editing = view.kind === 'edit' ? drafts.find((draft) => draft.key === view.key) : undefined
  const full = drafts.length >= WIDGET_LIMITS.widgets
  const blocked = saving || busy
  const addId = `${ids}-add`
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Where the focus goes once the view changed (WCAG 2.4.3): into a form, its first field; back to
  // the list, the row's "Edit" (or "Add widget", or the title, when the row is gone). Set before the
  // change and read after it is drawn: a ref, not state.
  const focusNext = useRef<'form' | 'list' | { edit: string } | null>(fromRules ? 'form' : null)
  useEffect(() => {
    const next = focusNext.current
    if (!next) return
    focusNext.current = null
    const target =
      next === 'form'
        ? document.getElementById(formId)?.querySelector<HTMLElement>('input, textarea, button')
        : typeof next === 'object'
          ? document.querySelector<HTMLElement>(`[data-edit-key="${next.edit}"]`)
          : null
    ;(target ?? document.getElementById(addId) ?? titleRef.current)?.focus()
  }, [view, drafts, formId, addId])

  function show(next: View) {
    setLive(null)
    focusNext.current = next.kind === 'edit' ? 'form' : 'list'
    setView(next)
  }

  function change(action: Parameters<typeof dispatch>[0]) {
    dispatch(action)
    setDirty(true)
  }

  function requestClose() {
    if (dirty) setConfirming('close')
    else onOpenChange(false)
  }

  /** Back from a form: a new widget never finished is dropped. */
  function back() {
    if (view.kind === 'edit' && view.isNew) dispatch({ type: 'remove', key: view.key })
    show({ kind: 'list' })
    if (view.kind === 'edit' && !view.isNew) focusNext.current = { edit: view.key }
  }

  function done(draft: WidgetDraft) {
    change({ type: 'update', draft })
    setErrors(({ [draft.key]: _, ...rest }) => rest)
    show({ kind: 'list' })
    focusNext.current = { edit: draft.key }
  }

  function reload() {
    if (reloading) return
    onReload?.()
    startReloading(() => router.refresh())
  }

  function save() {
    if (blocked) return
    setServerError(null)
    setConflict(false)
    startSaving(async () => {
      const result = await saveWidgets({
        slug,
        ifUpdatedAt: updatedAt ?? undefined,
        items: drafts.map(toInput),
      })
      if (result.ok) {
        onSaved()
        onOpenChange(false)
        router.refresh()
        return
      }
      // A widget refused, by its position in the list: marked there.
      const marked: Record<string, string> = {}
      for (const [index, messages] of Object.entries(result.fieldErrors ?? {})) {
        const draft = drafts[Number(index)]
        const message = error(messages?.[0])
        if (draft && message) marked[draft.key] = message
      }
      setErrors(marked)
      // Another moderator saved first: what was edited stays until "Reload" (Q4).
      if (result.error === 'communities.widgets.errors.conflict') setConflict(true)
      else setServerError(error(result.error) ?? t('errors.general'))
    })
  }

  const typeName = editing ? t(`types.${editing.type}`) : ''
  // What the preview shows: the list, with the widget being written as it is now (EW-08).
  const shown = live ? drafts.map((draft) => (draft.key === live.key ? live : draft)) : drafts
  const panel = modal && about

  const close = (className: string) => (
    <button
      type="button"
      aria-label={t('editor.close')}
      onClick={requestClose}
      className={cn(ICON, 'size-11 md:size-9', className)}
    >
      <XIcon aria-hidden className="size-5" />
    </button>
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) =>
        next ? onOpenChange(true) : view.kind === 'edit' ? back() : requestClose()
      }
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={returnFocusTo}
        overlay="solid"
        className={cn(modal ? MODAL : SHEET, panel && 'lg:max-w-240 lg:overflow-hidden')}
      >
        {/* As "Edit group" (specs/edit-widgets-style EW-04 to EW-07): no bars, the title on the
            form's column and, from lg, a dark panel from top to bottom with the preview. */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="flex shrink-0 items-start gap-2 pt-5 pr-2 pl-5 sm:pt-6 sm:pl-6">
              <div className="min-w-0 flex-1 pt-1">
                {view.kind === 'edit' && (
                  <button
                    type="button"
                    onClick={back}
                    className={cn(ICON, 'mb-1 -ml-3 h-9 w-auto gap-1.5 px-3 type-action')}
                  >
                    <ArrowLeftIcon aria-hidden className="size-4" />
                    {t('editor.back')}
                  </button>
                )}
                <DialogTitle
                  ref={titleRef}
                  tabIndex={-1}
                  className="text-[1.75rem] leading-tight font-bold tracking-tight outline-none"
                >
                  {editing ? typeName : t('editor.title')}
                </DialogTitle>
                <p className="mt-1 type-small wrap-anywhere text-muted-foreground">
                  {editing
                    ? t(`editor.descriptions.${editing.type}`)
                    : t('editor.subtitle', { handle })}
                </p>
              </div>
              {view.kind === 'list' && close(panel ? 'lg:hidden' : '')}
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-5 pb-6 sm:px-6">
              {editing ? (
                <>
                  {editing.type === 'TEXT' && (
                    <TextWidgetForm
                      draft={editing}
                      formId={formId}
                      onDone={done}
                      onChange={setLive}
                    />
                  )}
                  {editing.type === 'RULES' && (
                    <RulesWidgetForm
                      draft={editing}
                      formId={formId}
                      onDone={done}
                      onChange={setLive}
                    />
                  )}
                  {editing.type === 'BUTTONS' && (
                    <ButtonsWidgetForm
                      draft={editing}
                      formId={formId}
                      onDone={done}
                      onChange={setLive}
                    />
                  )}
                  {editing.type === 'COMMUNITIES' && (
                    <CommunitiesWidgetForm
                      draft={editing}
                      formId={formId}
                      onDone={done}
                      onChange={setLive}
                    />
                  )}
                  {editing.type === 'IMAGES' && (
                    <ImagesWidgetForm
                      draft={editing}
                      formId={formId}
                      communityId={communityId}
                      onDone={done}
                      onBusy={setBusy}
                      onChange={setLive}
                    />
                  )}
                  {editing.type === 'CALENDAR' && (
                    <CalendarWidgetForm
                      draft={editing}
                      formId={formId}
                      onDone={done}
                      onChange={setLive}
                    />
                  )}
                </>
              ) : (
                <WidgetList
                  drafts={drafts}
                  errors={errors}
                  onEdit={(key) => show({ kind: 'edit', key, isNew: false })}
                  onMove={(key, to) => change({ type: 'move', key, to })}
                />
              )}
              {view.kind === 'list' && serverError && (
                <p role="alert" className="type-small text-destructive">
                  {serverError}
                </p>
              )}
              {view.kind === 'list' && conflict && (
                <div
                  ref={conflictRef}
                  role="alert"
                  className="flex flex-col items-start gap-3 rounded-xl bg-surface p-3 sm:flex-row sm:items-center dark:bg-muted"
                >
                  <p className="flex-1 type-small">{t('errors.conflict')}</p>
                  <button
                    type="button"
                    onClick={reload}
                    aria-disabled={reloading || undefined}
                    className={cn(
                      PILL,
                      'shrink-0 bg-primary text-primary-foreground hover:bg-primary/85',
                    )}
                  >
                    {t('editor.reload')}
                  </button>
                </div>
              )}
            </div>

            {/* Always at hand, out of the scroll; no line over them (EW-05). */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-3 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6">
              {view.kind === 'edit' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirming('delete')}
                    className={cn(PILL, '-ml-4 text-destructive hover:bg-destructive/10')}
                  >
                    {t('editor.delete')}
                  </button>
                  <button
                    type="submit"
                    form={formId}
                    aria-disabled={busy || undefined}
                    className={cn(
                      PILL,
                      'ml-auto bg-primary text-primary-foreground hover:bg-primary/85',
                    )}
                  >
                    {t('editor.done')}
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    {!full && (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          id={addId}
                          className={cn(
                            PILL,
                            'gap-1.5 bg-muted text-foreground hover:bg-muted-hover',
                          )}
                        >
                          {t('editor.add')}
                          <ChevronDownIcon aria-hidden className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" side="top" className="w-72">
                          {WIDGET_TYPES.map((type) => (
                            <DropdownMenuItem
                              key={type}
                              className="min-h-12 flex-col items-start gap-0.5 py-2"
                              onClick={() => {
                                const draft = newDraft(type)
                                change({ type: 'add', draft })
                                show({ kind: 'edit', key: draft.key, isNew: true })
                              }}
                            >
                              <span className="type-small font-bold">{t(`types.${type}`)}</span>
                              <span className="type-meta text-muted-foreground">
                                {t(`editor.descriptions.${type}`)}
                              </span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    <span className="type-meta text-muted-foreground tabular-nums">
                      {t('editor.count', { count: drafts.length, max: WIDGET_LIMITS.widgets })}
                    </span>
                  </div>
                  <div className="ml-auto flex gap-2">
                    <button
                      type="button"
                      onClick={requestClose}
                      className={cn(PILL, 'bg-muted hover:bg-muted-hover')}
                    >
                      {t('editor.cancel')}
                    </button>
                    <button
                      type="button"
                      aria-disabled={blocked || undefined}
                      onClick={save}
                      className={cn(PILL, 'bg-primary text-primary-foreground hover:bg-primary/85')}
                    >
                      {saving ? t('editor.saving') : t('editor.save')}
                    </button>
                  </div>
                  <span role="status" className="sr-only">
                    {saving ? t('editor.saving') : ''}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* From lg; in dark, a gray a step over the window, as "Edit group" (EGP Q1). A long column
              scrolls here: focusable, so the keyboard scrolls it too (WCAG 2.1.1). */}
          {panel && (
            <aside
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a region that scrolls must be reachable to scroll it with the keyboard (axe scrollable-region-focusable)
              tabIndex={0}
              aria-label={t('editor.previewLabel')}
              className="relative hidden w-88 shrink-0 flex-col gap-7 overflow-y-auto bg-primary px-7 pt-8 pb-7 text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset lg:flex dark:border-l dark:bg-surface dark:text-foreground"
            >
              {/* First in the panel: the keyboard reaches it before the preview (WCAG 2.4.3). */}
              {view.kind === 'list' &&
                close(
                  'absolute top-3 right-3 text-primary-foreground/75 hover:bg-primary-foreground/10 hover:text-primary-foreground dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground',
                )}
              <div aria-hidden>
                <AsinkoLogo
                  label={t('editor.brand')}
                  className="text-primary-foreground dark:text-foreground"
                />
              </div>
              <div className="flex flex-col gap-3.5">
                <p
                  aria-hidden
                  className="type-section text-primary-foreground/75 dark:text-muted-foreground"
                >
                  {t('editor.previewLabel')}
                </p>
                <WidgetsPreview about={about} drafts={shown} editing={editing?.key} />
              </div>
            </aside>
          )}
        </div>

        <AlertDialog
          open={confirming !== null}
          onOpenChange={(next) => !next && setConfirming(null)}
        >
          <AlertDialogContent
            finalFocus={() =>
              confirming === 'delete' ? (document.getElementById(addId) ?? titleRef.current) : true
            }
          >
            <AlertDialogHeader>
              <AlertDialogTitle>
                {confirming === 'delete' ? t('editor.deleteTitle') : t('editor.discardTitle')}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {confirming === 'delete' ? t('editor.deleteBody') : t('editor.discardBody')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('editor.keepEditing')}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  if (confirming === 'delete' && editing) {
                    change({ type: 'remove', key: editing.key })
                    show({ kind: 'list' })
                  } else {
                    onOpenChange(false)
                  }
                  setConfirming(null)
                }}
              >
                {confirming === 'delete' ? t('editor.deleteConfirm') : t('editor.discardConfirm')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  )
}
