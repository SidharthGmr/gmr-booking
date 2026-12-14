import type { CreateFleetDriverDto, IFleetDriver } from '@taxi/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Input, Modal, Textarea } from '@/components/ui';

interface FormValues {
  name: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: string;
  notes: string;
  isActive: boolean;
}

interface FleetDriverFormModalProps {
  open: boolean;
  onClose: () => void;
  driver?: IFleetDriver | null;
  loading?: boolean;
  onSubmit: (dto: CreateFleetDriverDto) => void;
}

export function FleetDriverFormModal({ open, onClose, driver, loading, onSubmit }: FleetDriverFormModalProps) {
  const { register, handleSubmit, reset, formState } = useForm<FormValues>();

  useEffect(() => {
    if (open) {
      reset({
        name: driver?.name ?? '',
        phone: driver?.phone ?? '',
        licenseNumber: driver?.licenseNumber ?? '',
        licenseExpiry: driver?.licenseExpiry ?? '',
        notes: driver?.notes ?? '',
        isActive: driver?.isActive ?? true,
      });
    }
  }, [open, driver, reset]);

  const e = formState.errors;

  const submit = handleSubmit((v) =>
    onSubmit({
      name: v.name.trim(),
      phone: v.phone.trim(),
      licenseNumber: v.licenseNumber.trim(),
      licenseExpiry: v.licenseExpiry || null,
      notes: v.notes.trim() || null,
      isActive: v.isActive,
    }),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={driver ? 'Edit driver' : 'Add a driver'}
      description="Your own driver. They don’t need an app account."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="dark" loading={loading} onClick={submit}>
            {driver ? 'Save changes' : 'Add driver'}
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(ev) => ev.preventDefault()}>
        <Input label="Full name" placeholder="Ramesh Kumar" error={e.name?.message} {...register('name', { required: 'Required', minLength: { value: 2, message: 'Too short' } })} />
        <Input
          label="Phone"
          type="tel"
          placeholder="+919812345678"
          error={e.phone?.message}
          {...register('phone', { required: 'Required', pattern: { value: /^\+?[0-9]{10,15}$/, message: '10–15 digits, optional +' } })}
        />
        <Input label="Licence number" placeholder="DL-0420230012345" className="uppercase" error={e.licenseNumber?.message} {...register('licenseNumber', { required: 'Required', minLength: { value: 5, message: 'Too short' } })} />
        <Input label="Licence expiry" type="date" hint="Optional" {...register('licenseExpiry')} />
        <Textarea label="Notes" placeholder="Languages, shift timings…" wrapperClassName="sm:col-span-2" className="min-h-[72px]" {...register('notes', { maxLength: { value: 500, message: 'Max 500 characters' } })} error={e.notes?.message} />
        {driver && (
          <label className="flex items-center gap-2 text-sm text-ink-700 sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 rounded border-ink-300 accent-ink-900" {...register('isActive')} />
            Active — can be assigned to bookings
          </label>
        )}
      </form>
    </Modal>
  );
}
