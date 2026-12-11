'use client';
import { SingleImageUpload } from '@/components/common/admin-media/single-image-upload';
import ConfirmBox from '@/components/common/confirm-box';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCreateDriver, useGetDriverById, useUpdateDriver } from '@/hooks/service-hooks/useDriverService';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateDriverModel, DRIVER_STATUS_LABELS, DriverDto, DriverStatus, DriverStatusEnum, driverFields } from '@cms/types';
import { ChevronDown, ContactRound } from 'lucide-react';
import { KeyboardEvent, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

interface ManageDriverProps {
  id?: number;
  isOpen: boolean;
  onClose: (refresh: boolean) => void;
}

const DEFAULT_VALUES: CreateDriverModel = {
  name: '',
  phone: '',
  email: '',
  licenseNumber: '',
  licenseExpiry: '',
  photoUrl: '',
  dateOfBirth: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  joinedAt: '',
  status: DriverStatusEnum.Available,
  notes: '',
};

/**
 * `<input type="date">` wants `yyyy-MM-dd`. The API sends an ISO timestamp, so the date part
 * is sliced off rather than run through `toISOString()`, which would shift the day for anyone
 * east of UTC — a licence expiring on the 1st must not display as the 31st.
 */
const toDateInput = (value: Date | string | null | undefined): string => {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const STATUS_VALUES = Object.values(DriverStatusEnum) as DriverStatus[];

export default function ManageDriver({ id, isOpen, onClose }: ManageDriverProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const isEdit = !!id && id > 0;

  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const createDriver = useCreateDriver();
  const updateDriver = useUpdateDriver();
  const getDriver = useGetDriverById(id ?? 0, isEdit);

  const form = useForm<CreateDriverModel>({
    resolver: zodResolver(driverFields),
    defaultValues: DEFAULT_VALUES,
  });
  const {
    reset,
    formState: { isDirty },
  } = form;

  const fill = (data: DriverDto) => {
    reset({
      name: data.name,
      phone: data.phone,
      email: data.email ?? '',
      licenseNumber: data.licenseNumber,
      licenseExpiry: toDateInput(data.licenseExpiry),
      photoUrl: data.photoUrl ?? '',
      dateOfBirth: toDateInput(data.dateOfBirth),
      address: data.address ?? '',
      city: data.city ?? '',
      state: data.state ?? '',
      pincode: data.pincode ?? '',
      joinedAt: toDateInput(data.joinedAt),
      status: data.status,
      notes: data.notes ?? '',
    });
  };

  useEffect(() => {
    if (getDriver.status === 'success' && getDriver.data?.data.data) {
      fill(getDriver.data.data.data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getDriver.status, getDriver.data?.data?.data]);

  const isSaving = createDriver.isPending || updateDriver.isPending;
  useUnsavedChangesWarning(isDirty && !isSaving);

  const save = async (model: CreateDriverModel) => {
    const response = isEdit ? await updateDriver.mutateAsync({ id: id!, model }) : await createDriver.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201) && response.data.data) {
      toast({ variant: 'success', title: `${response.data.data.name} ${isEdit ? 'updated' : 'added to the fleet'}` });
      reset(model);
      onClose(true);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save', description: <span>{error}</span> });
    }
  };

  // Half the fields sit behind the disclosure; if one of them blocks the save it has to
  // unfold, or the form refuses with no visible reason.
  const submit = form.handleSubmit(
    (model) => save(model),
    (errors) => {
      if (errors.dateOfBirth || errors.address || errors.city || errors.state || errors.pincode || errors.joinedAt || errors.notes || errors.photoUrl) {
        setMoreOpen(true);
      }
    }
  );

  const handleCancel = () => {
    if (isDirty && !isSaving) {
      setShowLeaveConfirm(true);
      return;
    }
    onClose(false);
  };

  const onFormKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  const showSkeleton = isEdit && getDriver.isLoading;
  const fetchFailed = isEdit && getDriver.isError;

  const city = form.watch('city') ?? '';
  const photoUrl = form.watch('photoUrl') ?? '';
  const moreSummary = [city ? city : null, photoUrl ? 'photo added' : null].filter(Boolean).join(' · ');

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && handleCancel()}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-xl" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader className="space-y-0 border-b bg-muted/30 px-6 py-4 text-left">
            <div className="flex items-center gap-3 pr-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ContactRound className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-base">{isEdit ? 'Edit driver' : 'New driver'}</DialogTitle>
                <DialogDescription className="mt-1 text-xs">
                  <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Ctrl</kbd> +{' '}
                  <kbd className="rounded border bg-background px-1 font-mono text-[10px]">Enter</kbd> saves.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {showSkeleton ? (
            <div className="space-y-4 px-6 py-5" aria-busy="true" aria-label="Loading driver">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : fetchFailed ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-destructive">Could not load this driver</p>
              <p className="mt-1 text-xs text-muted-foreground">They may have been removed. Close and refresh the list.</p>
            </div>
          ) : (
            <Form {...form}>
              <form autoComplete="off" onSubmit={submit} onKeyDown={onFormKeyDown} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Ramesh Kumar" autoFocus className="h-10" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone *</FormLabel>
                          <FormControl>
                            <Input inputMode="tel" placeholder="10-digit mobile" className="h-10" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="licenseNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Licence number *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. MH0120110012345" className="h-10 font-mono uppercase" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="licenseExpiry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Licence expiry</FormLabel>
                          <FormControl>
                            <Input type="date" className="h-10" {...field} value={(field.value as string) ?? ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="Optional" className="h-10" {...field} value={field.value ?? ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status *</FormLabel>
                          <Select value={field.value ?? DriverStatusEnum.Available} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger className="h-10">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {STATUS_VALUES.map((status) => (
                                <SelectItem key={status} value={status}>
                                  {DRIVER_STATUS_LABELS[status]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <section className="overflow-hidden rounded-xl border">
                    <button
                      type="button"
                      onClick={() => setMoreOpen((open) => !open)}
                      aria-expanded={moreOpen}
                      className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/40"
                    >
                      <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">Photo, address &amp; more</span>
                      {!moreOpen && moreSummary && <span className="hidden truncate text-[11px] text-muted-foreground sm:inline">{moreSummary}</span>}
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Optional</span>
                      <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', moreOpen && 'rotate-180')} />
                    </button>

                    {moreOpen && (
                      <div className="space-y-5 border-t px-4 py-4">
                        <FormField
                          control={form.control}
                          name="photoUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Photo</FormLabel>
                              <FormControl>
                                <SingleImageUpload value={field.value ?? ''} onChange={field.onChange} folder="drivers" alt="Driver photo" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="dateOfBirth"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Date of birth</FormLabel>
                                <FormControl>
                                  <Input type="date" className="h-10" {...field} value={(field.value as string) ?? ''} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="joinedAt"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Joined on</FormLabel>
                                <FormControl>
                                  <Input type="date" className="h-10" {...field} value={(field.value as string) ?? ''} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Address</FormLabel>
                              <FormControl>
                                <Textarea rows={2} className="resize-none" placeholder="House, street, area…" {...field} value={field.value ?? ''} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid gap-4 sm:grid-cols-3">
                          <FormField
                            control={form.control}
                            name="city"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>City</FormLabel>
                                <FormControl>
                                  <Input className="h-10" {...field} value={field.value ?? ''} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="state"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>State</FormLabel>
                                <FormControl>
                                  <Input className="h-10" {...field} value={field.value ?? ''} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="pincode"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Pincode</FormLabel>
                                <FormControl>
                                  <Input inputMode="numeric" className="h-10" {...field} value={field.value ?? ''} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="notes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Notes</FormLabel>
                              <FormControl>
                                <Textarea rows={3} className="resize-none" placeholder="Anything dispatch should know…" {...field} value={field.value ?? ''} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </section>
                </div>

                <DialogFooter className="gap-2 border-t bg-muted/30 px-6 py-3 sm:justify-between">
                  <p className={cn('hidden items-center gap-1.5 text-xs sm:flex', isDirty ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground')}>
                    {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                    {isDirty ? 'Unsaved changes' : 'No changes yet'}
                  </p>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row">
                    <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
                      Cancel
                    </Button>
                    <Button type="submit" loading={isSaving}>
                      {isEdit ? 'Save changes' : 'Add driver'}
                    </Button>
                  </div>
                </DialogFooter>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmBox
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        onSubmit={() => {
          setShowLeaveConfirm(false);
          onClose(false);
        }}
        heading="Discard changes?"
        bodyText="This driver has unsaved changes. Closing now will lose them."
        noButtonText="Keep editing"
        yesButtonText="Discard"
      />
    </>
  );
}
