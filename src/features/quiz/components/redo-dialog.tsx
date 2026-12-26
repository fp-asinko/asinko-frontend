import { useTranslations } from 'next-intl'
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
        <p role="status" className="sr-only">
          {redoing ? t('redoing') : ''}
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => !redoing && onConfirm()}
            aria-disabled={redoing || undefined}
          >
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
