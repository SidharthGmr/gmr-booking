'use client';

import { useFleetBase } from './fleet-base';
import { FleetBookingForm, isEditable } from '@/components/taxi/fleet/booking-form';
import { useCreateFleetBooking, useFleetBooking, useReturnLegDraft, useUpdateFleetBooking } from '@/hooks/service-hooks/useFleetService';
import { CreateFleetBookingModel, FleetBookingDto, FleetTripType, FleetTripTypeEnum } from '@cms/types';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

 


function messageOf(error: unknown, fallback: string): string {
  const response = (error as { response?: { data?: { message?: string } } })?.response;
  return response?.data?.message || fallback;
}

export default function FleetBookingPage({ bookingId }: { bookingId?: number }) {
  const router = useRouter();
  const LIST = `${useFleetBase()}/bookings/`;
  const params = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  const editing = bookingId != null;
  const booking = useFleetBooking(editing ? bookingId : null);

  const create = useCreateFleetBooking();
  const update = useUpdateFleetBooking();

 
  const returnDraft = useReturnLegDraft();
  const returnFor = Number(params.get('returnFor')) || null;
  // The desk's One way / Two way buttons arrive here; anything else in the query is ignored.
  const rawTripType = params.get('tripType');
  const tripTypeParam: FleetTripType | undefined =
    rawTripType === FleetTripTypeEnum.OneWay || rawTripType === FleetTripTypeEnum.RoundTrip ? rawTripType : undefined;
  const [draft, setDraft] = useState<CreateFleetBookingModel | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const askedForDraft = useRef(false);

  useEffect(() => {
    if (!returnFor || askedForDraft.current) return;
    askedForDraft.current = true;
    returnDraft.mutate(returnFor, {
      onSuccess: (data) => setDraft(data ?? null),
      onError: (error) => setDraftError(messageOf(error, 'We could not prepare the return leg.')),
    });
  }, [returnFor, returnDraft]);

  const leave = () => router.push(LIST);

  const save = (model: CreateFleetBookingModel) => {
    setServerError(null);
    const onError = (error: unknown) => setServerError(messageOf(error, 'We could not save that booking.'));
    // router.push on success rather than router.back(): the office may have arrived here from
    // the schedule, a return-leg card or a fresh tab, and the list is the right place to land.
    if (editing) update.mutate({ id: bookingId, model }, { onSuccess: leave, onError });
    else create.mutate(model, { onSuccess: leave, onError });
  };

  const record: FleetBookingDto | null = booking.data ?? null;
  const uneditable = editing && record != null && !isEditable(record);

  return (
    <FleetBookingForm
      booking={record}
      returnDraft={draft}
      initialCarId={Number(params.get('carId')) || undefined}
      initialDate={params.get('date') ?? undefined}
      initialTripType={tripTypeParam}
      isLoading={editing ? booking.isLoading : Boolean(returnFor) && draft == null && draftError == null}
      loadError={editing ? booking.isError || uneditable : Boolean(draftError)}
      loadErrorTitle={uneditable ? 'This booking can no longer be edited' : undefined}
      loadErrorBody={uneditable ? 'Only a confirmed booking can be changed. Go back to the list.' : (draftError ?? undefined)}
      pending={create.isPending || update.isPending}
      serverError={serverError}
      onClose={leave}
      onSubmit={save}
    />
  );
}
