'use client';
import ConfirmBox from '@/components/common/confirm-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { cn } from '@/lib/utils';
import { KeyboardEvent, ReactNode } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { useState } from 'react';

interface FormDialogProps<T extends FieldValues> {
  /** Controls the dialog. The caller still owns mounting, so closing animates out as before. */
  open: boolean;
  /** Small glyph in the header tile - e.g. `<FolderTree className="h-4 w-4" />`. */
  icon: ReactNode;
  title: string;
  /** Replaces the default "Ctrl + Enter saves" hint when a screen needs to say something else. */
  description?: ReactNode;
  form: UseFormReturn<T>;
  /** The already-bound `form.handleSubmit(...)`, so each screen keeps its own error handling. */
  onSubmit: () => void;
  /** Close without saving. Called straight away when clean, after the discard prompt when dirty. */
  onClose: () => void;
  isSaving: boolean;
  /** Edit dialogs that load a record first: show the skeleton until it arrives. */
  isLoading?: boolean;
  loadError?: boolean;
  loadErrorTitle?: string;
  loadErrorBody?: string;
  /** Overrides the three default skeleton bars when a form's shape differs a lot. */
  skeleton?: ReactNode;
  submitLabel: string;
  /** Sentence shown in the discard prompt, e.g. "This category has unsaved changes...". */
  discardBody: string;
  /** Width override. Defaults to `sm:max-w-lg`. */
  contentClassName?: string;
  /** Read-only panel. When given, it replaces the whole form - header, body and footer. */
  view?: ReactNode;
  /** The form fields. */
  children: ReactNode;
}

/**
 * The shell every add/edit dialog in the back-office was repeating: dialog chrome, the header
 * tile, a skeleton/error gate while the record loads, the scrolling body, the footer with its
 * unsaved-changes marker, and the discard prompt that guards Escape and the X.
 *
 * It owns the dirty check rather than leaving it to each screen, because that was the part most
 * easily got wrong - a dialog that forgets it drops a half-typed record on a stray Escape.
 * Clicking outside is deliberately inert for the same reason.
 *
 * Fields stay with the screen: this component never knows what is being edited, only how the
 * frame around it behaves.
 */
export default function FormDialog<T extends FieldValues>({
  open,
  icon,
  title,
  description,
  form,
  onSubmit,
  onClose,
  isSaving,
  isLoading = false,
  loadError = false,
  loadErrorTitle = 'Could not load this record',
  loadErrorBody = 'It may have been deleted. Close and refresh the list.',
  skeleton,
  submitLabel,
  discardBody,
  contentClassName,
  view,
  children,
}: FormDialogProps<T>) {
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const { isDirty } = form.formState;

  // Only guard while the form is actually on screen: a read-only panel has nothing to lose.
  const guarding = !view && isDirty && !isSaving;
  useUnsavedChangesWarning(guarding);

  const handleCancel = () => {
    if (guarding) {
      setShowLeaveConfirm(true);
      return;
    }
    onClose();
  };

  // Ctrl/Cmd+Enter saves from anywhere in the form, so a keyboard user never has to reach the footer.
  const onFormKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && handleCancel()}>
        <DialogContent
          className={cn('flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-lg', contentClassName)}
          onInteractOutside={(e) => e.preventDefault()}
        >
          {view ?? (
            <>
              <DialogHeader className="space-y-0 border-b bg-muted/30 px-6 py-4 text-left">
                <div className="flex items-center gap-3 pr-8">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
                  <div className="min-w-0 flex-1">
                    <DialogTitle className="truncate text-base">{title}</DialogTitle>
                    <DialogDescription className="mt-1 text-xs">
                      {description ?? (
                        <>
                          <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Ctrl</kbd> +{' '}
                          <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Enter</kbd> saves.
                        </>
                      )}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {isLoading ? (
                <div className="space-y-4 px-6 py-5" aria-busy="true" aria-label={`Loading ${title.toLowerCase()}`}>
                  {skeleton ?? (
                    <>
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </>
                  )}
                </div>
              ) : loadError ? (
                <div className="px-6 py-10 text-center">
                  <p className="text-sm font-semibold text-destructive">{loadErrorTitle}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{loadErrorBody}</p>
                </div>
              ) : (
                <Form {...form}>
                  <form
                    autoComplete="off"
                    onSubmit={(e) => {
                      e.preventDefault();
                      onSubmit();
                    }}
                    onKeyDown={onFormKeyDown}
                    className="flex min-h-0 flex-1 flex-col"
                  >
                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">{children}</div>

                    <DialogFooter className="gap-2 border-t bg-muted/30 px-6 py-3 sm:justify-between">
                      {/* The dot can carry the raw warning amber because it is a surface; the label
                          cannot - amber text on white is about 2:1. brand-800 is the readable form of
                          the same hue (6.9:1), and brand-300 its counterpart on a dark background. */}
                      <p
                        className={cn(
                          'hidden items-center gap-1.5 text-xs sm:flex',
                          isDirty ? 'text-brand-800 dark:text-brand-300' : 'text-muted-foreground'
                        )}
                      >
                        {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-warning" />}
                        {isDirty ? 'Unsaved changes' : 'No changes yet'}
                      </p>
                      <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
                          Cancel
                        </Button>
                        <Button type="submit" loading={isSaving}>
                          {submitLabel}
                        </Button>
                      </div>
                    </DialogFooter>
                  </form>
                </Form>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmBox
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        onSubmit={() => {
          setShowLeaveConfirm(false);
          onClose();
        }}
        heading="Discard changes?"
        bodyText={discardBody}
        noButtonText="Keep editing"
        yesButtonText="Discard"
      />
    </>
  );
}
