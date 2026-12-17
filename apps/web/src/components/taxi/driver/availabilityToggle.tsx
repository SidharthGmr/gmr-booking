'use client';

import { useDriverAvailability, useSetDriverAvailability } from '@/hooks/service-hooks/useDriverPortalService';
import { Power, Radio } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, CardBody } from '../ui';
import { CardDescription, CardTitle } from '@/components/ui/card';

const apiMessage = (error: unknown, fallback: string): string =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;

export function AvailabilityToggle() {
  const [error, setError] = useState<string | null>(null);

  const availability = useDriverAvailability();

  const online = availability.data?.isOnline === true;
  // The driver's own switch is `isOnline`; `isAvailable` is the system's, and it drops on
  // its own while a ride is in hand. Showing both keeps "online but busy" from looking broken.
  const engaged = online && availability.data?.isAvailable === false;

  // The API refuses this for an unverified driver, and that refusal is the honest
  // answer to show: going online is a promise to customers, not a switch.
  const toggle = useSetDriverAvailability();
  const toggleOnline = () =>
    toggle.mutate(!online, {
      onSuccess: () => setError(null),
      onError: (err: unknown) => setError(apiMessage(err, 'We could not change your status.')),
    });

  return (
    <Card className={`h-full  ${online ? 'border-ink-800 bg-gradient-to-br from-ink-900 via-ink-800 to-emerald-900' : 'bg-background'}`}>
      <CardBody className="h-full space-y-3 flex flex-col justify-center align-center"> 
          <div className="flex items-center gap-3">
            <div>
              <CardTitle className={online ? 'text-white' : ''}>{online ? "You're online" : "You're offline"}</CardTitle>
              <CardDescription className={online ? 'text-white' : ''}>
                {engaged
                  ? 'On a ride - new requests resume when it ends.'
                  : online
                    ? 'New ride requests appear below automatically.'
                    : 'Go online to start receiving ride requests.'}
              </CardDescription>
            </div>
            <span
              aria-hidden
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${online ? 'bg-success text-success' : 'bg-ink-100 text-ink-400'}`}
            >
              {/* Broadcasting: a ring ripples out while on air. motion-safe keeps both
                  still for anyone who asked their OS for reduced motion. */}
              {online ? <span className="absolute inset-0 rounded-xl bg-success/40 motion-safe:animate-ping" /> : null}
              <Radio className={`h-5 w-5 ${online ? 'relative text-white motion-safe:animate-pulse' : ''}`} />
            </span>
          </div>
          <Button
            variant={online ? 'secondary' : 'success'}
            loading={toggle.isPending || availability.isLoading}
            icon={<Power className="h-4 w-4" />}
            onClick={toggleOnline}
          >
            {online ? 'Go offline' : 'Go online'}
          </Button>
         
        {error ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">
            {error}
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}
