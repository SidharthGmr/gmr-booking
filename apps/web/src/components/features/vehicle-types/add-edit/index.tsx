'use client';
import { SingleImageUpload } from '@/components/common/admin-media/single-image-upload';
import ConfirmBox from '@/components/common/confirm-box';
import StatusCards from '@/components/common/status-cards';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCreateVehicleType, useGetVehicleTypeById, useUpdateVehicleType } from '@/hooks/service-hooks/useVehicleTypeService';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-resolver';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateVehicleTypeModel, StatusEnum, VehicleTypeDto, vehicleTypeFields } from '@cms/types';
import { ChevronDown, Car } from 'lucide-react';
import { KeyboardEvent, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

interface ManageVehicleTypeProps {
  id?: number;
  isOpen: boolean;
  onClose: (refresh: boolean) => void;
}

const DEFAULT_VALUES: CreateVehicleTypeModel = {
  name: '',
  slug: '',
  description: '',
  imageUrl: '',
  passengerCapacity: 4,
  luggageCapacity: 2,
  baseFare: 0,
  baseKm: 0,
  perKmRate: 0,
  perMinuteRate: 0,
  minimumFare: 0,
  waitingChargePerHour: 0,
  nightSurchargePercent: 0,
  cancellationFee: 0,
  status: StatusEnum.Published,
  displayOrder: undefined,
};

/**
 * The price card, in the order the fare is actually built up: a base that covers the first
 * `baseKm`, then distance and time, then the floor, then the extras.
 */
const PRICE_FIELDS = [
  { name: 'baseFare', label: 'Base fare', hint: 'Covers the first few km', step: '0.01' },
  { name: 'baseKm', label: 'Base km', hint: 'Included in the base fare', step: '0.1' },
  { name: 'perKmRate', label: 'Per km', hint: 'Beyond the base km', step: '0.01' },
  { name: 'perMinuteRate', label: 'Per minute', hint: 'Hourly and waiting trips', step: '0.01' },
  { name: 'minimumFare', label: 'Minimum fare', hint: 'The floor for any trip', step: '0.01' },
  { name: 'waitingChargePerHour', label: 'Waiting / hour', hint: 'Charged while held up', step: '0.01' },
  { name: 'nightSurchargePercent', label: 'Night surcharge %', hint: '23:00 to 05:00', step: '0.1' },
  { name: 'cancellationFee', label: 'Cancellation fee', hint: 'Charged on a late call-off', step: '0.01' },
] as const;

export default function ManageVehicleType({ id, isOpen, onClose }: ManageVehicleTypeProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const isEdit = !!id && id > 0;

  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const createVehicleType = useCreateVehicleType();
  const updateVehicleType = useUpdateVehicleType();
  const getVehicleType = useGetVehicleTypeById(id ?? 0, isEdit);

  const form = useForm<CreateVehicleTypeModel>({
    resolver: zodResolver(vehicleTypeFields),
    defaultValues: DEFAULT_VALUES,
  });
  const {
    reset,
    formState: { isDirty },
  } = form;

  const fill = (data: VehicleTypeDto) => {
    reset({
      name: data.name,
      slug: data.slug,
      description: data.description ?? '',
      imageUrl: data.imageUrl ?? '',
      passengerCapacity: data.passengerCapacity,
      luggageCapacity: data.luggageCapacity,
      baseFare: data.baseFare,
      baseKm: data.baseKm,
      perKmRate: data.perKmRate,
      perMinuteRate: data.perMinuteRate,
      minimumFare: data.minimumFare,
      waitingChargePerHour: data.waitingChargePerHour,
      nightSurchargePercent: data.nightSurchargePercent,
      cancellationFee: data.cancellationFee,
      status: data.status,
      displayOrder: data.displayOrder,
    });
  };

  useEffect(() => {
    if (getVehicleType.status === 'success' && getVehicleType.data?.data.data) {
      fill(getVehicleType.data.data.data);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getVehicleType.status, getVehicleType.data?.data?.data]);

  const isSaving = createVehicleType.isPending || updateVehicleType.isPending;
  useUnsavedChangesWarning(isDirty && !isSaving);

  const save = async (model: CreateVehicleTypeModel) => {
    const response = isEdit ? await updateVehicleType.mutateAsync({ id: id!, model }) : await createVehicleType.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201) && response.data.data) {
      toast({ variant: 'success', title: `"${response.data.data.name}" ${isEdit ? 'updated' : 'created'}` });
      reset(model);
      onClose(true);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not save', description: <span>{error}</span> });
    }
  };

  const submit = form.handleSubmit(
    (model) => save(model),
    (errors) => {
      if (errors.slug || errors.description || errors.imageUrl || errors.displayOrder) setMoreOpen(true);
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

  const showSkeleton = isEdit && getVehicleType.isLoading;
  const fetchFailed = isEdit && getVehicleType.isError;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && handleCancel()}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader className="space-y-0 border-b bg-muted/30 px-6 py-4 text-left">
            <div className="flex items-center gap-3 pr-8">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Car className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-base">{isEdit ? 'Edit cab class' : 'New cab class'}</DialogTitle>
                <DialogDescription className="mt-1 text-xs">The price card a booking quotes from.</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {showSkeleton ? (
            <div className="space-y-4 px-6 py-5" aria-busy="true" aria-label="Loading cab class">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : fetchFailed ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-destructive">Could not load this cab class</p>
              <p className="mt-1 text-xs text-muted-foreground">It may have been removed. Close and refresh the list.</p>
            </div>
          ) : (
            <Form {...form}>
              <form autoComplete="off" onSubmit={submit} onKeyDown={onFormKeyDown} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-3">
                          <FormLabel>Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Sedan AC, SUV, Tempo Traveller" autoFocus className="h-10" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="passengerCapacity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Passengers</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              className="h-10 tabular-nums"
                              value={field.value ?? ''}
                              onChange={(event) => field.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="luggageCapacity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bags</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              className="h-10 tabular-nums"
                              value={field.value ?? ''}
                              onChange={(event) => field.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
                            />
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
                          <FormControl>
                            <StatusCards value={field.value ?? StatusEnum.Published} onChange={field.onChange} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Separator />

                  <div>
                    <p className="text-sm font-semibold">Price card</p>
                    <p className="text-xs text-muted-foreground">
                      A quote is the base fare, plus distance past the base km, plus any night surcharge — never less than the minimum fare.
                    </p>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {PRICE_FIELDS.map((price) => (
                        <FormField
                          key={price.name}
                          control={form.control}
                          name={price.name}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs">{price.label}</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min={0}
                                  step={price.step}
                                  className="h-9 tabular-nums"
                                  value={field.value ?? ''}
                                  onChange={(event) => field.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
                                />
                              </FormControl>
                              <FormDescription className="text-[11px]">{price.hint}</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  <section className="overflow-hidden rounded-xl border">
                    <button
                      type="button"
                      onClick={() => setMoreOpen((open) => !open)}
                      aria-expanded={moreOpen}
                      className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/40"
                    >
                      <span className="min-w-0 flex-1 text-sm font-semibold leading-tight">Slug, image &amp; description</span>
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Optional</span>
                      <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', moreOpen && 'rotate-180')} />
                    </button>

                    {moreOpen && (
                      <div className="space-y-5 border-t px-4 py-4">
                        <FormField
                          control={form.control}
                          name="slug"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Slug</FormLabel>
                              <FormControl>
                                <Input placeholder="sedan-ac" className="h-10 font-mono" {...field} value={field.value ?? ''} />
                              </FormControl>
                              <FormDescription className="text-[11px]">Left empty, it is derived from the name and de-duplicated server-side.</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="displayOrder"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Display order</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  className="h-10 tabular-nums sm:max-w-[160px]"
                                  value={field.value ?? ''}
                                  onChange={(event) => field.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
                                />
                              </FormControl>
                              <FormDescription className="text-[11px]">Lower numbers come first on the booking form.</FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="imageUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Image</FormLabel>
                              <FormControl>
                                <SingleImageUpload value={field.value ?? ''} onChange={field.onChange} folder="cab-classes" alt="Cab class image" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea rows={3} className="resize-none" placeholder="What this class is suited to…" {...field} value={field.value ?? ''} />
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
                      {isEdit ? 'Save changes' : 'Create cab class'}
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
        bodyText="This cab class has unsaved changes. Closing now will lose them."
        noButtonText="Keep editing"
        yesButtonText="Discard"
      />
    </>
  );
}
