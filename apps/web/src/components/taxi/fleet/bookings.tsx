'use client';


import { useFleetBase } from './fleet-base';
import { useRouter } from 'next/navigation';
import { messageOf } from '@/components/taxi/format';
import { Avatar, Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorState, LoadingState, Stat } from '@/components/taxi/ui';
import {
  useFleetBookings,
  useFleetSchedule,
  useMarkBackAtBase,
  useReturningEmpty,
  useRotateTripToken,
  useSetFleetBookingStatus,
} from '@/hooks/service-hooks/useFleetService';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  FLEET_BOOKING_STATUS_LABELS,
  FleetBookingDto,
  FleetBookingStatus,
  FleetBookingStatusEnum,
  FleetScheduleRowDto,
  ReturningEmptyDto,
  FleetTripType,
  FleetTripTypeEnum,
  fleetToday,
} from '@cms/types';
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarCheck,
  CarFront,
  Check,
  CheckCheck,
  Home,
  Link2,
  ListChecks,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Route,
  Undo2,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from '../format';
import { isEditable } from './booking-form';
import {
  BLOCK_COLORS,
  STATUS_DOTS,
  DayToggle,
  FleetStatusBadge,
  TripTypeBadge,
  fleetDateOf,
  formatFleetDate,
  formatSlot,
  minutesInFleetDay,
  tripLinkUrl,
  whatsAppTripUrl,
} from './fleet-ui';
import Link from 'next/link';

const MINUTES_IN_DAY = 24 * 60;
const STATUSES: FleetBookingStatus[] = ['CONFIRMED', 'ON_TRIP', 'COMPLETED', 'CANCELLED'];
const PAGE_SIZE = 20;

/** How many recent bookings the strip at the foot of the desk shows. */
const RECENT_COUNT = 5;

/** A car's registration, drawn as the number plate it is. */
function Plate({ number }: { number: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-ink-900/20 bg-brand-300/70 px-1.5 py-px font-mono text-[11px] font-bold tracking-wide text-ink-900">
      {number}
    </span>
  );
}

/**
 * The day at a glance, derived from the schedule the board below already fetched - React
 * Query serves both from the same cache entry, so this row costs no extra request.
 */
function DayStats({ rows }: { rows: FleetScheduleRowDto[] }) {
  const active = rows.filter((row) => row.car.isActive);
  const free = active.filter((row) => row.bookings.length === 0).length;
  const blocks = rows.reduce((sum, row) => sum + row.bookings.length, 0);
  const onTrip = rows.reduce((sum, row) => sum + row.bookings.filter((b) => b.status === FleetBookingStatusEnum.OnTrip).length, 0);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Fleet cars" value={rows.length} hint={`${active.length} on the road`} tone="ink" icon={<CarFront />} />
      <Stat label="Free today" value={free} hint="active cars with no booking" tone="green" icon={<CheckCheck />} />
      <Stat label="Booked slots" value={blocks} hint="across the day" tone="brand" icon={<CalendarCheck />} />
      <Stat label="On trip now" value={onTrip} hint="customers being driven" tone="amber" icon={<Route />} />
    </div>
  );
}

/** One row per car, its day drawn on a 24-hour bar. The office's wall chart. */
function DaySchedule({ date, onBook, onOpen }: { date: string; onBook: (carId: number, tripType: FleetTripType) => void; onOpen: (b: FleetBookingDto) => void }) {
  const schedule = useFleetSchedule(date);

  if (schedule.isLoading) return <LoadingState label="Loading the schedule" />;
  if (schedule.isError) return <ErrorState onRetry={() => void schedule.refetch()} />;

  const rows = schedule.data ?? [];
  if (rows.length === 0) return <EmptyState title="No cars in the fleet" body="Add cars under Fleet Cars to start taking bookings." />;

  // The red now-line, only on today's chart - a chart of tomorrow has no "now".
  const nowPct = date === fleetToday() ? (minutesInFleetDay(new Date()) / MINUTES_IN_DAY) * 100 : null;

  return (
    <div className="divide-y divide-ink-100">
      {/* Hour ruler */}
      <div className="hidden items-center gap-4 px-5 py-2 md:flex">
        <div className="w-52 shrink-0" />
        <div className="relative h-4 flex-1 text-[10px] font-medium text-ink-400">
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: `${(h / 24) * 100}%` }}>
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        <div className="w-20 shrink-0" />
      </div>

      {rows.map((row: FleetScheduleRowDto) => (
        <div key={row.car.id} className="flex flex-col gap-3 px-5 py-3 transition-colors hover:bg-ink-50/40 md:flex-row md:items-center md:gap-4">
          <div className="flex w-52 shrink-0 items-center gap-3">
            <span
              aria-hidden
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
                row.car.isActive ? 'bg-ink-900 text-brand-300 ring-ink-700' : 'bg-ink-100 text-ink-400 ring-ink-200'
              )}
            >
              <CarFront className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-900">
                {[row.car.make, row.car.model].filter(Boolean).join(' ') || row.car.registrationNumber}
                {!row.car.isActive && <span className="ml-1 text-xs font-normal text-ink-400">(off the road)</span>}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-ink-500">
                <Plate number={row.car.registrationNumber} />
                {row.car.defaultDriverName ? <span className="truncate">{row.car.defaultDriverName}</span> : null}
              </p>
            </div>
          </div>

          {/* Timeline (desktop) */}
          <div className="relative hidden h-10 flex-1 overflow-hidden rounded-xl bg-ink-50 ring-1 ring-inset ring-ink-100 md:block">
            {[3, 6, 9, 12, 15, 18, 21].map((h) => (
              <span key={h} className="absolute inset-y-0 w-px bg-ink-200/60" style={{ left: `${(h / 24) * 100}%` }} />
            ))}
            {row.bookings.length === 0 && (
              <span aria-hidden className="absolute inset-0 flex items-center justify-center text-[11px] font-medium text-success/80">
                Free all day
              </span>
            )}
            {row.bookings.map((b) => {
              const start = b.isFullDay ? 0 : minutesInFleetDay(b.slotStart);
              const span = b.isFullDay ? MINUTES_IN_DAY : Math.max(minutesInFleetDay(b.slotEnd) - start, 1);
              // Round trips: a white tick where the customer turns back, as % of this block.
              const returnPct = b.returnAt ? ((minutesInFleetDay(b.returnAt) - start) / span) * 100 : null;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onOpen(b)}
                  title={`${b.reference} - ${b.customerName} - ${formatSlot(b)} - ${FLEET_BOOKING_STATUS_LABELS[b.status]}`}
                  className={`absolute inset-y-1 overflow-hidden truncate rounded-lg px-2 text-left text-[11px] font-semibold leading-8 shadow-sm transition hover:brightness-110 ${BLOCK_COLORS[b.status]}`}
                  style={{ left: `${(start / MINUTES_IN_DAY) * 100}%`, width: `max(${(span / MINUTES_IN_DAY) * 100}%, 6px)` }}
                >
                  {formatSlot(b)} - {b.customerName}
                  {returnPct !== null && <span aria-hidden className="absolute inset-y-0 w-0.5 bg-white/80" style={{ left: `${returnPct}%` }} />}
                </button>
              );
            })}
            {nowPct !== null && (
              <span aria-hidden className="pointer-events-none absolute inset-y-0 z-10 w-px bg-destructive" style={{ left: `${nowPct}%` }}>
                <span className="absolute -left-[3px] -top-px h-[7px] w-[7px] rounded-full bg-destructive" />
              </span>
            )}
          </div>

          {/* Chips (mobile) */}
          <div className="flex flex-wrap gap-1.5 md:hidden">
            {row.bookings.length === 0 && <span className="text-xs font-medium text-success">Free all day</span>}
            {row.bookings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onOpen(b)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold shadow-sm ${BLOCK_COLORS[b.status]}`}
              >
                {formatSlot(b)} - {b.customerName}
              </button>
            ))}
          </div>

          {/* Booking starts here with the trip already shaped: one way out, or out
              and back. The form opens on that choice and it can still be changed. */}
          <div className="flex shrink-0 gap-1.5 md:w-48 md:justify-end">
            {row.isFullyBooked || !row.car.isActive ? (
              <Button size="sm" variant="secondary" disabled>
                {row.isFullyBooked ? 'Booked' : 'Off the road'}
              </Button>
            ) : (
              <>
                <Button size="sm" variant="secondary" title="Book a one-way trip" onClick={() => onBook(row.car.id, FleetTripTypeEnum.OneWay)}>
                  <ArrowRight className="h-3.5 w-3.5" />
                  One way
                </Button>
                <Button size="sm" variant="secondary" title="Book a round trip - out and back" onClick={() => onBook(row.car.id, FleetTripTypeEnum.RoundTrip)}>
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Two way
                </Button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Cars driving home empty after a one-way drop - each one a return trip waiting to be sold. */
function ReturningEmptyCard({ onBookReturn }: { onBookReturn: (item: ReturningEmptyDto) => void }) {
  const board = useReturningEmpty();
  const backAtBase = useMarkBackAtBase();
  const items = board.data ?? [];
  if (items.length === 0) return null;

  return (
    <Card className="border-warning/40 bg-gradient-to-br from-warning/10 via-card to-card">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning/20 text-brand-800">
              <Undo2 className="h-4 w-4" />
            </span>
            Returning empty - {items.length}
          </span>
        }
        description="These cars dropped a one-way customer and are heading back with no passenger. Book a return customer to earn on the ride home."
      />
      <div className="divide-y divide-ink-100">
        {items.map((item) => (
          <div key={item.bookingId} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                <Plate number={item.registrationNumber} /> {item.driverName}
              </p>
              <p className="truncate text-xs text-ink-600" title={item.emptyAt}>
                Empty at {item.emptyAt} - returning to {item.returningTo}
              </p>
              {item.returnBookingReference && (
                <p className="text-xs text-success">
                  Return booked: <span className="font-mono">{item.returnBookingReference}</span>
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              {!item.returnBookingReference && (
                <Button size="sm" onClick={() => onBookReturn(item)}>
                  <Plus className="h-3.5 w-3.5" />
                  Book return customer
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                loading={backAtBase.isPending && backAtBase.variables === item.bookingId}
                onClick={() => backAtBase.mutate(item.bookingId)}
              >
                <Home className="h-3.5 w-3.5" />
                Back at base
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function FleetBookingsScreen() {
  const router = useRouter();
  const base = useFleetBase();
  const [day, setDay] = useState<string | undefined>(fleetToday());
  const [status, setStatus] = useState<FleetBookingStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [cancelling, setCancelling] = useState<FleetBookingDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const bookings = useFleetBookings({ page, recordPerPage: PAGE_SIZE, bookingDate: day, status });

  /*
   * The last few rentals taken, whatever day they are for and whatever is on the chart above.
   *
   * Deliberately not filtered: the box above answers "who is out today", and this one
   * answers "what came in lately" - tying it to the same date would make it a copy of its
   * neighbour on a busy day and blank on a quiet one. Anything more than a glance belongs
   * to /admin/fleet/bookings/all, which is built for searching.
   */
  const recent = useFleetBookings({ page: 1, recordPerPage: RECENT_COUNT });
  // The same query the schedule board runs; the stats row reads it from the cache.
  const schedule = useFleetSchedule(day ?? null);

  const setBookingStatus = useSetFleetBookingStatus();
  const rotate = useRotateTripToken();

  /*
   * The form is a page of its own now, so every way in is a link.
   *
   * Only ids and a date travel in the query string - never a customer's or driver's name or
   * an address. A URL is kept in history and written to server logs, and none of that
   * belongs there; the page asks the API for whatever else it needs.
   */
  const newBookingHref = (carId?: number, tripType?: FleetTripType) => {
    const query = new URLSearchParams();
    if (carId) query.set('carId', String(carId));
    if (day) query.set('date', day);
    if (tripType) query.set('tripType', tripType);
    const qs = query.toString();
    return `${base}/bookings/new${qs ? `?${qs}` : ''}`;
  };

  const openForm = (href: string) => router.push(href);

  /** The return leg: the page asks the API for the reversed draft behind this id. */
  const openReturnForm = (item: ReturningEmptyDto) => {
    setProblem(null);
    router.push(`${base}/bookings/new?returnFor=${item.bookingId}`);
  };

  const copyLink = async (b: FleetBookingDto) => {
    setProblem(null);
    try {
      await navigator.clipboard.writeText(tripLinkUrl(b.tripToken));
      setCopiedId(b.id);
      setTimeout(() => setCopiedId((current) => (current === b.id ? null : current)), 2000);
    } catch {
      setProblem('Could not copy the link - use the WhatsApp button instead.');
    }
  };

  const moveTo = (b: FleetBookingDto, next: FleetBookingStatus) => {
    setProblem(null);
    setBookingStatus.mutate(
      { id: b.id, model: { status: next } },
      { onError: (error) => setProblem(messageOf(error, 'We could not update that booking.')) }
    );
  };

  const rows = bookings.data?.data ?? [];
  const total = bookings.data?.totalRecord ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const recentRows = recent.data?.data ?? [];
  const today = fleetToday();

  return (
    <div className="space-y-6">
      {/* Hero: the section's own navy-black band, with the one primary action on it. */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-950 px-6 py-6 shadow-card ring-1 ring-inset ring-white/10 sm:px-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand-400/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-ink-500/30 blur-3xl" />
        <CarFront aria-hidden className="pointer-events-none absolute -bottom-6 right-8 hidden h-28 w-28 text-white/[0.07] sm:block" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300">Own fleet</p>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Fleet bookings</h1>
            <p className="mb-0 mt-1 text-sm text-ink-300">Counter rentals of the company&apos;s own cars. Bookings can be taken from today up to two months ahead.</p>
          </div>
          {/* <Button onClick={() => openForm(newBookingHref())} className="shrink-0">
            <Plus className="h-4 w-4" />
            New booking
          </Button> */}

             <Button asChild className="shrink-0" >
            <Link href={`${base}/bookings/new`}>
              <Plus className="h-4 w-4" />
                New booking
            </Link>
          </Button>


        </div>
      </section>

      <ReturningEmptyCard onBookReturn={openReturnForm} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <DayToggle
          value={day}
          onChange={(value) => {
            setDay(value);
            setPage(1);
          }}
          extra="All dates"
        />

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter: one segmented pill, each status wearing its chart colour. */}
          <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-ink-100 bg-card p-1 shadow-card">
            <button
              type="button"
              onClick={() => {
                setStatus(undefined);
                setPage(1);
              }}
              className={cn(
                'rounded-xl px-3.5 py-2 text-xs font-semibold transition',
                status === undefined ? 'bg-ink-900 text-white shadow-sm' : 'text-ink-600 hover:bg-ink-100'
              )}
            >
              All
            </button>
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition',
                  status === s ? 'bg-ink-900 text-white shadow-sm' : 'text-ink-600 hover:bg-ink-100'
                )}
              >
                <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOTS[s])} />
                {FLEET_BOOKING_STATUS_LABELS[s]}
              </button>
            ))}
          </div>

          <Button asChild variant="secondary" size="sm">
            <Link href={`${base}/bookings/all`}>
              <ListChecks className="h-4 w-4" />
              All bookings
            </Link>
          </Button>
        </div>
      </div>

      {day && schedule.data ? <DayStats rows={schedule.data} /> : null}

      {day && (
        <Card className="overflow-hidden">
          <CardHeader
            title={`Schedule - ${formatFleetDate(day)}`}
            description="Click a block to open the booking, or Book to reserve a free car."
            action={
              <div className="hidden items-center gap-3 text-[11px] text-ink-500 sm:flex">
                {(['CONFIRMED', 'ON_TRIP', 'COMPLETED'] as const).map((s) => (
                  <span key={s} className="flex items-center gap-1">
                    <span className={`h-2.5 w-2.5 rounded-sm ${BLOCK_COLORS[s]}`} />
                    {FLEET_BOOKING_STATUS_LABELS[s]}
                  </span>
                ))}
              </div>
            }
          />
          <DaySchedule
            date={day}
            onBook={(carId, tripType) => openForm(newBookingHref(carId, tripType))}
            onOpen={(b) => isEditable(b) && openForm(`${base}/bookings/${b.id}/edit`)}
          />
        </Card>
      )}

      {problem && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {problem}
        </p>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          title={day ? `Bookings - ${formatFleetDate(day)}` : 'Bookings'}
          description={
            bookings.isLoading ? 'Loading' : `${total} ${total === 1 ? 'booking' : 'bookings'}${status ? ` - ${FLEET_BOOKING_STATUS_LABELS[status].toLowerCase()}` : ''}`
          }
        />
        {bookings.isLoading ? (
          <LoadingState label="Loading bookings" />
        ) : bookings.isError ? (
          <ErrorState onRetry={() => void bookings.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={day ? `No bookings for ${formatFleetDate(day)}` : 'No fleet bookings yet'}
            body='Use "New booking" when a customer asks to rent a car.'
          />
        ) : (
          <div className="divide-y divide-ink-100">
            {rows.map((b) => {
              const live = b.status === FleetBookingStatusEnum.Confirmed || b.status === FleetBookingStatusEnum.OnTrip;
              const statusBusy = setBookingStatus.isPending && setBookingStatus.variables?.id === b.id;
              return (
                <div key={b.id} className="group relative flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-ink-50/50 lg:flex-row lg:items-center lg:gap-5">
                  {/* Status accent: the row's left edge wears the chart colour of its status. */}
                  <span aria-hidden className={cn('absolute inset-y-3 left-0 w-1 rounded-r-full', STATUS_DOTS[b.status])} />

                  <Avatar name={b.customerName} size="md" className="hidden sm:flex" />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ink-900">{b.reference}</span>
                      <FleetStatusBadge status={b.status} />
                      <TripTypeBadge tripType={b.tripType} returnAt={b.returnAt} />
                      {b.returningEmptyAt && !b.backAtBaseAt && !b.returnBookingId && (
                        <Badge tone="amber" dot pulse>
                          Returning empty
                        </Badge>
                      )}
                      {b.returnBookingReference && (
                        <span className="text-xs text-ink-500">
                          Return: <span className="font-mono">{b.returnBookingReference}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-ink-900">
                      {b.customerName} <span className="font-normal text-ink-500">{b.customerPhone}</span>
                    </p>
                    {/* The itinerary: a green origin, a brand destination. */}
                    <p className="flex items-center gap-1.5 text-xs text-ink-600">
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-success ring-2 ring-success/20" />
                      <span className="truncate" title={b.fromAddress}>
                        {b.fromAddress}
                      </span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-ink-400" />
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-brand-500 ring-2 ring-brand-400/25" />
                      <span className="truncate" title={b.toAddress}>
                        {b.toAddress}
                      </span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
                      {formatFleetDate(b.bookingDate)} - {formatSlot(b)} - <Plate number={b.car.registrationNumber} /> {b.car.driverName}
                    </p>
                    {b.cancellationReason && <p className="text-xs text-ink-500">Cancelled: {b.cancellationReason}</p>}
                  </div>

                  <div className="flex shrink-0 flex-row items-center gap-3 lg:flex-col lg:items-end lg:gap-2">
                    <p className="text-lg font-extrabold tabular-nums tracking-tight text-ink-900">{formatMoney(b.price)}</p>

                    <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                      {live && (
                        <>
                          {/* Icon-only actions: the tooltip carries the words, and aria-label keeps
                              each control named for screen readers, which a tooltip alone does not. */}
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button size="sm" variant="ghost" aria-label="Copy the driver trip link" onClick={() => void copyLink(b)}>
                                {copiedId === b.id ? <Check className="h-3.5 w-3.5 text-success" /> : <Link2 className="h-3.5 w-3.5" />}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{copiedId === b.id ? 'Copied!' : 'Copy the driver trip link'}</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <a
                                href={whatsAppTripUrl(b)}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Send the trip link to the driver on WhatsApp"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-success transition hover:bg-success/10"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            </TooltipTrigger>
                            <TooltipContent>Send the trip link to the driver on WhatsApp</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Issue a new link"
                                loading={rotate.isPending && rotate.variables === b.id}
                                onClick={() => rotate.mutate(b.id, { onError: (error) => setProblem(messageOf(error, 'We could not issue a new link.')) })}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Issue a new link; the old one stops working</TooltipContent>
                          </Tooltip>
                        </>
                      )}
                      {b.status === FleetBookingStatusEnum.Confirmed && fleetDateOf(b.bookingDate) <= today && (
                        <Button size="sm" variant="secondary" loading={statusBusy} onClick={() => moveTo(b, FleetBookingStatusEnum.OnTrip)}>
                          <Play className="h-3.5 w-3.5" />
                          Start
                        </Button>
                      )}
                      {b.status === FleetBookingStatusEnum.OnTrip && (
                        <Button size="sm" variant="secondary" loading={statusBusy} onClick={() => moveTo(b, FleetBookingStatusEnum.Completed)}>
                          <CheckCheck className="h-3.5 w-3.5" />
                          Complete
                        </Button>
                      )}
                      {isEditable(b) && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button size="sm" variant="ghost" aria-label="Edit booking" onClick={() => openForm(`${base}/bookings/${b.id}/edit`)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit booking</TooltipContent>
                        </Tooltip>
                      )}
                      {live && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="Cancel booking"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => {
                                setCancelReason('');
                                setCancelling(b);
                              }}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Cancel booking</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {total > PAGE_SIZE && (
          <CardBody className="flex items-center justify-between border-t border-ink-100">
            <p className="text-xs text-ink-500">
              Page {page} of {lastPage} - {total} bookings
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button size="sm" variant="secondary" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </CardBody>
        )}
      </Card>

      {/* The last few taken, at a glance - a compact strip, not a second copy of the list
          above: one line each, and anything more goes to the register. */}
      <Card className="overflow-hidden">
        <CardHeader
          title="Latest bookings"
          description={`The ${RECENT_COUNT} most recently booked rentals, whatever day they run.`}
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href={`${base}/bookings/all`}>
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        />
        {recent.isLoading ? (
          <LoadingState label="Loading recent bookings" />
        ) : recent.isError ? (
          <ErrorState onRetry={() => void recent.refetch()} />
        ) : recentRows.length === 0 ? (
          <EmptyState title="Nothing booked yet" body="New rentals will show up here as they are taken." />
        ) : (
          <ul className="m-0 list-none divide-y divide-ink-100 p-0">
            {recentRows.map((b) => (
              <li key={b.id}>
                <Link
                  href={`${base}/bookings/${b.id}/edit`}
                  className="relative flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 no-underline transition-colors hover:bg-ink-50/60"
                >
                  <span aria-hidden className={cn('absolute inset-y-2.5 left-0 w-1 rounded-r-full', STATUS_DOTS[b.status])} />
                  <span className="font-mono text-xs font-semibold text-ink-900">{b.reference}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-900">{b.customerName}</span>
                  <span className="hidden min-w-0 max-w-[16rem] flex-1 truncate text-xs text-ink-500 md:block" title={`${b.fromAddress} to ${b.toAddress}`}>
                    {b.fromAddress} &rarr; {b.toAddress}
                  </span>
                  <span className="whitespace-nowrap text-xs text-ink-500">{formatFleetDate(b.bookingDate)}</span>
                  <span className="whitespace-nowrap text-sm font-semibold text-ink-900">{formatMoney(b.price)}</span>
                  <FleetStatusBadge status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Cancel, with a reason the customer may hear quoted back */}
      {cancelling && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl border border-ink-100 bg-card p-6 shadow-lift">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                  <XCircle className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-bold text-ink-900">Cancel {cancelling.reference}?</h2>
              </div>
              <button
                type="button"
                onClick={() => setCancelling(null)}
                className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-ink-500">
              {cancelling.customerName}&apos;s booking ({formatSlot(cancelling).toLowerCase()}) will be cancelled and the car freed.
            </p>
            <label className="mt-4 block space-y-1.5">
              <span className="text-sm font-medium text-ink-700">Reason (optional)</span>
              <input
                className="w-full rounded-lg border border-ink-200 bg-background px-3 py-2 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Customer changed plans"
                maxLength={500}
              />
            </label>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setCancelling(null)}>
                Keep it
              </Button>
              <Button
                variant="danger"
                loading={setBookingStatus.isPending}
                onClick={() =>
                  setBookingStatus.mutate(
                    { id: cancelling.id, model: { status: FleetBookingStatusEnum.Cancelled, cancellationReason: cancelReason.trim() || null } },
                    {
                      onSuccess: () => setCancelling(null),
                      onError: (error) => {
                        setCancelling(null);
                        setProblem(messageOf(error, 'We could not cancel that booking.'));
                      },
                    }
                  )
                }
              >
                Cancel booking
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
