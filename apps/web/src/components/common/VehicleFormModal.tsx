import { VehicleType, type CreateVehicleDto, type IVehicle } from '@taxi/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input, Modal, Select } from '@/components/ui';
import { humanize } from '@/lib/utils';

const currentYear = new Date().getFullYear();

interface VehicleFormModalProps {
  open: boolean;
  onClose: () => void;
  vehicle?: IVehicle | null;
  loading?: boolean;
  onSubmit: (dto: CreateVehicleDto) => void;
}

export function VehicleFormModal({ open, onClose, vehicle, loading, onSubmit }: VehicleFormModalProps) {
  const { register, handleSubmit, reset, formState } = useForm<CreateVehicleDto>();

  useEffect(() => {
    if (open) {
      reset(
        vehicle
          ? { make: vehicle.make, model: vehicle.model, year: vehicle.year, color: vehicle.color, plateNumber: vehicle.plateNumber, type: vehicle.type, seats: vehicle.seats }
          : { type: VehicleType.SEDAN, seats: 4, year: currentYear },
      );
    }
  }, [open, vehicle, reset]);

  const e = formState.errors;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={vehicle ? 'Edit vehicle' : 'Add a vehicle'}
      description="Riders see these details when you accept their ride."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="dark" loading={loading} onClick={handleSubmit((dto) => onSubmit({ ...dto, year: Number(dto.year), seats: Number(dto.seats) }))}>
            {vehicle ? 'Save changes' : 'Add vehicle'}
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(ev) => ev.preventDefault()}>
        <Input label="Make" placeholder="Maruti Suzuki" error={e.make?.message} {...register('make', { required: 'Required' })} />
        <Input label="Model" placeholder="Dzire" error={e.model?.message} {...register('model', { required: 'Required' })} />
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
          placeholder="DL01AB1234"
          className="uppercase"
          error={e.plateNumber?.message}
          {...register('plateNumber', { required: 'Required', minLength: { value: 4, message: 'Too short' } })}
        />
        <Select
          label="Category"
          options={Object.values(VehicleType).map((t) => ({ value: t, label: humanize(t) }))}
          {...register('type')}
        />
        <Input
          label="Passenger seats"
          type="number"
          error={e.seats?.message}
          {...register('seats', { required: 'Required', min: { value: 2, message: 'Min 2' }, max: { value: 8, message: 'Max 8' } })}
        />
      </form>
    </Modal>
  );
}
