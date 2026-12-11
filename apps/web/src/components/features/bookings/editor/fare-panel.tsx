'use client';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { CreateBookingModel } from '@cms/types';
import { Calculator, Loader2 } from 'lucide-react';
import { UseFormReturn } from 'react-hook-form';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });

/** The lines that add up, in the order they appear on a receipt. */
const CHARGE_FIELDS = [
  { name: 'baseFare', label: 'Base fare' },
  { name: 'distanceFare', label: 'Distance' },
  { name: 'nightSurcharge', label: 'Night surcharge' },
  { name: 'waitingCharge', label: 'Waiting' },
  { name: 'tollCharge', label: 'Toll' },
  { name: 'parkingCharge', label: 'Parking' },
  { name: 'extraCharge', label: 'Extra' },
  { name: 'taxAmount', label: 'Tax' },
] as const;

interface FarePanelProps {
  form: UseFormReturn<CreateBookingModel>;
  onQuote: () => void;
  quoting: boolean;
  canQuote: boolean;
}

/**
 * The fare breakdown.
 *
 * Every line is editable - the admin is allowed to overrule the price card - but the total
 * and the balance are computed here and recomputed again server-side, so what is shown and
 * what is stored cannot drift.
 */
export default function FarePanel({ form, onQuote, quoting, canQuote }: FarePanelProps) {
  const values = form.watch();

  const charges = CHARGE_FIELDS.reduce((sum, field) => sum + (Number(values[field.name]) || 0), 0);
  const discount = Number(values.discountAmount) || 0;
  const total = Math.max(0, charges - discount);
  const advance = Math.min(Number(values.advancePaid) || 0, total);
  const balance = total - advance;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Fare</p>
          <p className="text-xs text-muted-foreground">Quote from the cab class, then adjust any line by hand.</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={onQuote} disabled={!canQuote || quoting}>
          {quoting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Calculator className="h-3.5 w-3.5" />}
          Quote fare
        </Button>
      </div>

      {!canQuote && (
        <p className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
          Choose a cab class and enter an estimated distance to get a quote.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CHARGE_FIELDS.map((charge) => (
          <FormField
            key={charge.name}
            control={form.control}
            name={charge.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{charge.label}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    className="h-9 tabular-nums"
                    value={field.value ?? ''}
                    onChange={(event) => field.onChange(event.target.value === '' ? 0 : Number(event.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        <FormField
          control={form.control}
          name="discountAmount"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs">Discount</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  className="h-9 tabular-nums"
                  value={field.value ?? ''}
                  onChange={(event) => field.onChange(event.target.value === '' ? 0 : Number(event.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="advancePaid"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs">Advance paid</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  className="h-9 tabular-nums"
                  value={field.value ?? ''}
                  onChange={(event) => field.onChange(event.target.value === '' ? 0 : Number(event.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <Separator />

      <div className="flex flex-wrap items-end justify-end gap-6 text-right">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</p>
          <p className="text-lg font-bold tabular-nums">{currency.format(total)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Advance</p>
          <p className="text-lg font-semibold tabular-nums text-muted-foreground">{currency.format(advance)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Balance due</p>
          <p className={balance > 0 ? 'text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400' : 'text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400'}>
            {currency.format(balance)}
          </p>
        </div>
      </div>
    </div>
  );
}
