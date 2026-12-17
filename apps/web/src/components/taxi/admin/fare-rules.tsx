'use client';

import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import type IUnitOfService from '@/services/interfaces/IUnitOfService';
import type { CreateFareRuleModel, FareRuleDto } from '@cms/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalculatorIcon, PlusCircleIcon, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatDateTime, formatKm, formatMoney } from '../format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader } from '../ui';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

function NumberField({
  id,
  label,
  value,
  onChange,
  step = '0.01',
  suffix,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: string;
  suffix?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-800">
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          min="0"
          step={step}
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full rounded-xl border border-ink-200 px-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
        />
        {suffix ? <span className="shrink-0 text-xs text-ink-500">{suffix}</span> : null}
      </div>
    </div>
  );
}

/**
 * What this rule would charge for a trip of a given length.
 *
 * Worked out in the browser from the numbers on the form, and labelled as a preview for
 * that reason: the real fare is always the server's. It exists so nobody has to publish a
 * price card to find out what it does, which is how a wrong per-km rate reaches customers.
 */
function RulePreview({
  rule,
}: {
  rule: { baseFare: number; baseKm: number; perKmRate: number; minimumFare: number; nightSurchargePercent: number };
}) {
  const [distance, setDistance] = useState('8');
  const [night, setNight] = useState(false);

  const km = Number(distance);
  const valid = Number.isFinite(km) && km >= 0;

  const chargeableKm = valid ? Math.max(0, km - rule.baseKm) : 0;
  const beforeFloor = rule.baseFare + chargeableKm * rule.perKmRate;
  const surcharge = night ? (beforeFloor * rule.nightSurchargePercent) / 100 : 0;
  const computed = beforeFloor + surcharge;
  const total = Math.max(computed, rule.minimumFare);
  const flooredApplied = total > computed;

  return (
    <Card>
      <CardHeader title="What this would charge" description="A preview from the numbers above, not a saved quote." />
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="preview-km" className="mb-1.5 block text-sm font-semibold text-ink-800">
              Trip distance
            </label>
            <div className="flex items-center gap-2">
              <input
                id="preview-km"
                type="number"
                min="0"
                step="0.5"
                value={distance}
                onChange={(event) => setDistance(event.target.value)}
                className="h-11 w-28 rounded-xl border border-ink-200 px-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
              />
              <span className="text-xs text-ink-500">km</span>
            </div>
          </div>
          <label className="flex h-11 cursor-pointer items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={night} onChange={(event) => setNight(event.target.checked)} className="h-4 w-4 rounded border-ink-300" />
            At night
          </label>
        </div>

        {valid ? (
          <div className="space-y-2 rounded-xl border border-ink-100 bg-ink-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">Base fare, covering {formatKm(rule.baseKm)}</span>
              <span className="font-medium text-ink-900">{formatMoney(rule.baseFare)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">
                {formatKm(chargeableKm)} at {formatMoney(rule.perKmRate)}/km
              </span>
              <span className="font-medium text-ink-900">{formatMoney(chargeableKm * rule.perKmRate)}</span>
            </div>
            {night ? (
              <div className="flex justify-between">
                <span className="text-ink-500">Night surcharge, {rule.nightSurchargePercent}%</span>
                <span className="font-medium text-ink-900">{formatMoney(surcharge)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-ink-200 pt-2 font-bold text-ink-900">
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
            {flooredApplied ? (
              <p className="text-xs text-amber-700">The minimum fare of {formatMoney(rule.minimumFare)} applies to this trip.</p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-ink-500">Enter a distance to see what this rule charges.</p>
        )}
      </CardBody>
    </Card>
  );
}

function FareRuleForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [vehicleTypeId, setVehicleTypeId] = useState('');
  const [baseFare, setBaseFare] = useState('50');
  const [baseKm, setBaseKm] = useState('2');
  const [perKmRate, setPerKmRate] = useState('14');
  const [minimumFare, setMinimumFare] = useState('80');
  const [nightSurchargePercent, setNightSurchargePercent] = useState('0');
  const [error, setError] = useState<string | null>(null);

  const types = useQuery({
    queryKey: ['vehicle-type-options'],
    queryFn: async () => (await unitOfService.VehicleTypeService.getAll({ page: 1, recordPerPage: 100 })).data.data?.data ?? [],
  });

  const numbers = {
    baseFare: Number(baseFare) || 0,
    baseKm: Number(baseKm) || 0,
    perKmRate: Number(perKmRate) || 0,
    minimumFare: Number(minimumFare) || 0,
    nightSurchargePercent: Number(nightSurchargePercent) || 0,
  };

  const create = useMutation({
    mutationFn: async () => {
      const model: CreateFareRuleModel = {
        name: name.trim(),
        vehicleTypeId: vehicleTypeId ? Number(vehicleTypeId) : null,
        ...numbers,
        isActive: true,
      };
      return unitOfService.TaxiAdminService.createFareRule(model);
    },
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['fare-rules'] });
      onDone();
    },
    onError: (err: unknown) => setError(apiMessage(err, 'We could not save that rule.')),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title="New fare rule" description="Rules take effect for new quotes only; rides already booked keep the price they were given." />
        <CardBody>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="rule-name" className="mb-1.5 block text-sm font-semibold text-ink-800">
                Name <span className="text-red-600">*</span>
              </label>
              <input
                id="rule-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Standard city rate"
                className="h-11 w-full rounded-xl border border-ink-200 px-3 text-sm text-ink-900 outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
              />
            </div>

            <div>
              <label htmlFor="rule-class" className="mb-1.5 block text-sm font-semibold text-ink-800">
                Cab class
              </label>
              <select
                id="rule-class"
                value={vehicleTypeId}
                onChange={(event) => setVehicleTypeId(event.target.value)}
                className="h-11 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
              >
                <option value="">Every class (fallback rule)</option>
                {(types.data ?? []).map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-ink-500">A rule for a specific class is used ahead of the fallback.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField id="base-fare" label="Base fare" value={baseFare} onChange={setBaseFare} required />
              <NumberField id="base-km" label="Kilometres it covers" value={baseKm} onChange={setBaseKm} step="0.1" suffix="km" />
              <NumberField id="per-km" label="Per kilometre after that" value={perKmRate} onChange={setPerKmRate} required />
              <NumberField id="minimum" label="Minimum fare" value={minimumFare} onChange={setMinimumFare} />
              <NumberField id="night" label="Night surcharge" value={nightSurchargePercent} onChange={setNightSurchargePercent} step="1" suffix="%" />
            </div>

            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </p>
            ) : null}

            <div className="flex gap-2">
              <Button type="submit" loading={create.isPending} disabled={!name.trim()}>
                Save rule
              </Button>
              <Button type="button" variant="ghost" onClick={onDone}>
                Cancel
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <RulePreview rule={numbers} />
    </div>
  );
}

function RuleRow({ rule }: { rule: FareRuleDto }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: async () => unitOfService.TaxiAdminService.deleteFareRule(rule.id),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['fare-rules'] });
    },
    onError: (err: unknown) => setError(apiMessage(err, 'We could not remove that rule.')),
  });

  return (
    <div className="border-b border-ink-100 px-5 py-4 last:border-0">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink-900">{rule.name}</p>
            <Badge tone={rule.isActive ? 'green' : 'neutral'}>{rule.isActive ? 'Live' : 'Off'}</Badge>
            <Badge tone="neutral">{rule.vehicleTypeName ?? 'Every class'}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-500">
            {formatMoney(rule.baseFare)} for the first {formatKm(rule.baseKm)}, then {formatMoney(rule.perKmRate)}/km - minimum{' '}
            {formatMoney(rule.minimumFare)}
            {rule.nightSurchargePercent > 0 ? ` - ${rule.nightSurchargePercent}% at night` : ''}
          </p>
          <p className="mt-0.5 text-xs text-ink-400">In effect from {formatDateTime(rule.effectiveFrom)}</p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
          icon={<Trash2 className="h-4 w-4" />}
          loading={remove.isPending}
          onClick={() => remove.mutate()}
        >
          Remove
        </Button>
      </div>
      {error ? (
        <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FareRulesScreen() {
  const [adding, setAdding] = useState(false);

  const rules = useQuery({
    queryKey: ['fare-rules'],
    queryFn: async () => (await unitOfService.TaxiAdminService.getFareRules({ page: 1, recordPerPage: 100 })).data.data,
  });

  return (
    <>
      <PageHeader
        title="Fare rules"
        description="What a trip costs. Every quote and every completed fare is priced from these."
        action={
          !adding ? (
            <Button icon={<PlusCircleIcon className="h-4 w-4" />} onClick={() => setAdding(true)}>
              New rule
            </Button>
          ) : null
        }
      />

      {adding ? (
        <div className="mb-6">
          <FareRuleForm onDone={() => setAdding(false)} />
        </div>
      ) : null}

      <Card>
        {rules.isLoading ? (
          <LoadingState label="Loading fare rules" />
        ) : rules.isError ? (
          <ErrorState onRetry={() => void rules.refetch()} />
        ) : (rules.data?.data?.length ?? 0) === 0 ? (
          <EmptyState
            title="No fare rules yet"
            body="Until a rule exists nothing can be quoted. Add a fallback rule that covers every cab class first."
            action={
              <Button icon={<CalculatorIcon className="h-4 w-4" />} onClick={() => setAdding(true)}>
                Add the first rule
              </Button>
            }
          />
        ) : (
          <CardBody className="p-0">
            {(rules.data?.data ?? []).map((rule) => (
              <RuleRow key={rule.id} rule={rule} />
            ))}
          </CardBody>
        )}
      </Card>
    </>
  );
}
