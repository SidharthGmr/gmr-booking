import { VehicleType, type CreateFleetCarDto, type IFleetCar } from '@taxi/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input, Modal, Select } from '@/components/ui';
import { useFleetDrivers } from '@/hooks/service-hooks/useFleetService';
import { humanize } from '@/lib/utils';

const currentYear = new Date().getFullYear();

interface FormValues extends Omit<CreateFleetCarDto, 'defaultDriverId' | 'isActive'> {
  defaultDriverId: string;
  isActive: boolean;
}

interface FleetCarFormModalProps {
  open: boolean;
  onClose: () => void;
  car?: IFleetCar | null;
  loading?: boolean;
  onSubmit: (dto: CreateFleetCarDto) => void;
}

export function FleetCarFormModal({ open, onClose, car, loading, onSubmit }: FleetCarFormModalProps) {
  const { register, handleSubmit, reset, formState } = useForm<FormValues>();
  const { data: drivers } = useFleetDrivers({ isActive: true, limit: 100 });

  useEffect(() => {
    if (open) {
      reset(
        car
          ? {
              make: car.make,
              model: car.model,
              year: car.year,
              color: car.color,
              plateNumber: car.plateNumber,
              type: car.type,
              seats: car.seats,
              defaultDriverId: car.defaultDriverId ?? '',
              isActive: car.isActive,
            }
          : { type: VehicleType.SEDAN, seats: 4, year: currentYear, defaultDriverId: '', isActive: true },
      );
    }
  }, [open, car, reset]);

  const e = formState.errors;

  const driverOptions = (drivers?.items ?? []).map((d) => ({ value: d.id, label: `${d.name} · ${d.phone}` }));
  // Keep an inactive current driver visible so editing doesn't silently clear it.
  if (car?.defaultDriver && !driverOptions.some((o) => o.value === car.defaultDriver!.id)) {
    driverOptions.push({ value: car.defaultDriver.id, label: `${car.defaultDriver.name} (inactive)` });
  }

  const submit = handleSubmit((v) =>
    onSubmit({
      ...v,
      year: Number(v.year),
      seats: Number(v.seats),
      defaultDriverId: v.defaultDriverId || null,
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={car ? 'Edit car' : 'Add a car to your fleet'}
      description="Your own car, rented out by you with your driver."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="dark" loading={loading} onClick={submit}>
            {car ? 'Save changes' : 'Add car'}
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(ev) => ev.preventDefault()}>
        <Input label="Make" placeholder="Toyota" error={e.make?.message} {...register('make', { required: 'Required' })} />
        <Input label="Model" placeholder="Innova Crysta" error={e.model?.message} {...register('model', { required: 'Required' })} />
        <Input
          label="Year"
          type="number"
          error={e.year?.message}
          {...register('year', {
            required: 'Required',
            min: { value: currentYear - 20, message: `${currentYear - 20} or newer` },
            max: { value: currentYear + 1, message: 'Invalid year' },
          })}
        />
        <Input label="Colour" placeholder="White" error={e.color?.message} {...register('color', { required: 'Required' })} />
        <Input
          label="Plate number"
          placeholder="DL3CAB1234"
          className="uppercase"
          error={e.plateNumber?.message}
          {...register('plateNumber', { required: 'Required', minLength: { value: 4, message: 'Too short' } })}
        />
        <Select label="Category" options={Object.values(VehicleType).map((t) => ({ value: t, label: humanize(t) }))} {...register('type')} />
        <Input
          label="Passenger seats"
          type="number"
          error={e.seats?.message}
          {...register('seats', { required: 'Required', min: { value: 2, message: 'Min 2' }, max: { value: 8, message: 'Max 8' } })}
        />
        <Select
          label="Default driver"
          placeholder="— No default driver —"
          options={driverOptions}
          hint="Pre-selected when you book this car"
          {...register('defaultDriverId')}
        />
        {car && (
          <label className="flex items-center gap-2 text-sm text-ink-700 sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 rounded border-ink-300 accent-ink-900" {...register('isActive')} />
            Active — available for new bookings
          </label>
        )}
      </form>
    </Modal>
  );
}
