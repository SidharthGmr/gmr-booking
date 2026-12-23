'use client';
import ConfirmBox from '@/components/common/confirm-box';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { cn } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';
import { KeyboardEvent, ReactNode, useState } from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';

interface FormPageProps<T extends FieldValues> {
  /** Small glyph in the header tile - e.g. `<Car className="h-4 w-4" />`. */
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  form: UseFormReturn<T>;
  /** The already-bound `form.handleSubmit(...)`, so each screen keeps its own error handling. */
  onSubmit: () => void;
  /** Leave without saving. Called straight away when clean, after the discard prompt when dirty. */
  onClose: () => void;
  isSaving: boolean;
  isLoading?: boolean;
  loadError?: boolean;
  loadErrorTitle?: string;
  loadErrorBody?: string;
  skeleton?: ReactNode;
  submitLabel: string;
  /** Sentence shown in the discard prompt, e.g. "This booking has unsaved changes...". */
  discardBody: string;
  /** Width override. Defaults to `max-w-5xl`. */
  contentClassName?: string;
  children: ReactNode;
}

/**
 * FormDialog's contract on a page instead of in a modal.
 *
 * Same shell - header tile, loading and error gates, the dirty marker, Ctrl+Enter, and the
 * discard prompt - so a screen moves between the two by swapping the component and dropping
 * `open`. It exists because some forms are too tall for a dialog: a booking that carries a
 * map and a place search cannot live in a box that is already scrolling, and a modal cannot
 * be linked to, reloaded, or opened in a second tab.
 *
 * The footer is sticky rather than fixed to a dialog's bottom edge, so Save stays reachable
 * on a long form without trapping the page in a nested scroll area.
 */
export default function FormPage<T extends FieldValues>({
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
  loadErrorBody = 'It may have been deleted. Go back and refresh the list.',
  skeleton,
  submitLabel,
  discardBody,
  contentClassName,
  children,
}: FormPageProps<T>) {
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const { isDirty } = form.formState;

  const guarding = isDirty && !isSaving;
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
      <div className={cn('mx-auto w-full max-w-5xl', contentClassName)}>
        <button
          type="button"
          onClick={handleCancel}
          className="mb-4 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-ink-500 transition hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {/* Deliberately not `overflow-hidden`: that would scope any position:sticky inside
            the form - such as a summary rail - to a box that never scrolls, so it would never
            stick. The header and footer round their own corners instead. */}
        <div className="rounded-2xl border border-ink-100 bg-card shadow-card">
          <div className="rounded-t-2xl border-b border-ink-100 bg-muted/30 px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
              <div className="min-w-0 flex-1">
                <h1 className="mb-0 truncate text-base font-bold text-ink-900">{title}</h1>
                <p className="mb-0 mt-1 text-xs text-muted-foreground">
                  {description ?? (
                    <>
                      <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Ctrl</kbd> +{' '}
                      <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Enter</kbd> saves.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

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
              >
                <div className="space-y-5 px-6 py-5">{children}</div>

                <div className="sticky bottom-0 flex flex-col-reverse gap-2 rounded-b-2xl border-t border-ink-100 bg-muted/30 px-6 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                  <p
                    className={cn(
                      'mb-0 hidden items-center gap-1.5 text-xs sm:flex',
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
                </div>
              </form>
            </Form>
          )}
        </div>
      </div>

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
