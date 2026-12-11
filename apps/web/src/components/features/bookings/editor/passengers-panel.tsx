'use client';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CreateBookingModel } from '@cms/types';
import { Plus, Star, Trash2, Users } from 'lucide-react';
import { useFieldArray, UseFormReturn } from 'react-hook-form';

interface PassengersPanelProps {
  form: UseFormReturn<CreateBookingModel>;
}

const COUNT_FIELDS = [
  { key: 'adultCount', label: 'Adults' },
  { key: 'childCount', label: 'Children' },
  { key: 'infantCount', label: 'Infants' },
  { key: 'seatsRequired', label: 'Seats' },
] as const;

/**
 * The travelling party.
 *
 * One row covers the common case - a lead passenger and their counts. A group split across
 * families gets a row each, which is why this is a list rather than three more number
 * boxes. The head count shown here is what the server will store as `passengerCount`.
 */
export default function PassengersPanel({ form }: PassengersPanelProps) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'passengers' });
  const passengers = form.watch('passengers') ?? [];

  const heads = passengers.reduce(
    (total, passenger) => total + (Number(passenger?.adultCount) || 0) + (Number(passenger?.childCount) || 0) + (Number(passenger?.infantCount) || 0),
    0
  );
  const seats = passengers.reduce((total, passenger) => total + (Number(passenger?.seatsRequired) || 0), 0);

  // Exactly one primary: marking a row clears the others, so the driver always has one
  // name to ask for at the pickup point.
  const makePrimary = (index: number) => {
    passengers.forEach((_, i) => form.setValue(`passengers.${i}.isPrimary`, i === index, { shouldDirty: true }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Passengers</p>
          <p className="text-xs text-muted-foreground">
            {fields.length === 0
              ? 'Optional — add rows to record who is travelling.'
              : `${heads} ${heads === 1 ? 'person' : 'people'}, ${seats} ${seats === 1 ? 'seat' : 'seats'} needed.`}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => append({ fullName: '', phone: '', adultCount: 1, childCount: 0, infantCount: 0, seatsRequired: 1, notes: '', isPrimary: fields.length === 0 })}
        >
          <Plus className="h-3.5 w-3.5" />
          Add passenger
        </Button>
      </div>

      {fields.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-muted-foreground">
          <Users className="h-6 w-6 text-muted-foreground/40" />
          <span className="text-xs">No passenger rows — the booking just records a head count.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {fields.map((field, index) => {
            const isPrimary = !!passengers[index]?.isPrimary;
            return (
              <div key={field.id} className={cn('rounded-lg border p-4', isPrimary && 'border-primary/40 bg-primary/[0.03]')}>
                <div className="flex flex-wrap items-start gap-3">
                  <FormField
                    control={form.control}
                    name={`passengers.${index}.fullName`}
                    render={({ field: nameField }) => (
                      <FormItem className="min-w-[180px] flex-1">
                        <FormLabel className="text-xs">Name</FormLabel>
                        <FormControl>
                          <Input className="h-9" placeholder="Passenger name" {...nameField} value={nameField.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`passengers.${index}.phone`}
                    render={({ field: phoneField }) => (
                      <FormItem className="min-w-[140px]">
                        <FormLabel className="text-xs">Phone</FormLabel>
                        <FormControl>
                          <Input className="h-9" placeholder="Optional" {...phoneField} value={phoneField.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {COUNT_FIELDS.map((count) => (
                    <FormField
                      key={count.key}
                      control={form.control}
                      name={`passengers.${index}.${count.key}`}
                      render={({ field: countField }) => (
                        <FormItem className="w-[84px]">
                          <FormLabel className="text-xs">{count.label}</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              className="h-9 tabular-nums"
                              value={countField.value ?? ''}
                              onChange={(event) => countField.onChange(event.target.value === '' ? 0 : Number(event.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}

                  <div className="flex items-end gap-1 pb-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn('h-9 w-9', isPrimary ? 'text-amber-500' : 'text-muted-foreground')}
                      onClick={() => makePrimary(index)}
                      aria-pressed={isPrimary}
                      aria-label="Mark as the main passenger"
                      title={isPrimary ? 'Main passenger' : 'Mark as main passenger'}
                    >
                      <Star className={cn('h-4 w-4', isPrimary && 'fill-current')} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive"
                      onClick={() => remove(index)}
                      aria-label="Remove this passenger"
                      title="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
