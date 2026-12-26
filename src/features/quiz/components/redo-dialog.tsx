import { useTranslations } from 'next-intl'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PRIMARY_PILL } from './pills'

/**
 * "Redo the quiz?" (QZ-12): loaded with the first tap on Redo, so the dialog does not travel with
 * the page (seo.md). The confirm button does not close it: failing, the error stays inside.
 */
export function RedoDialog({
  open,
  onOpenChange,
  onConfirm,
  redoing,
  failed,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  redoing: boolean
  failed: boolean
}) {
  const t = useTranslations('quiz.result.confirm')
  const te = useTranslations('quiz.errors')
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('body')}</AlertDialogDescription>
        </AlertDialogHeader>
        {failed && (
          <p role="alert" className="type-ui text-destructive">
            {te('restart')}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
          <button
            type="button"
            onClick={onConfirm}
            aria-disabled={redoing || undefined}
            className={PRIMARY_PILL}
          >
            {t('confirm')}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
