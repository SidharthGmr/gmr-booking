import {
  FLEET_BOOKING_STATUS_LABELS,
  FLEET_TRIP_TYPE_LABELS,
  FleetBookingStatus,
  FleetBookingType,
  FleetReturnState,
  FleetTripType,
  type IFleetBooking,
  type IFleetCarSchedule,
} from '@taxi/shared';
import {
  ArrowRight,
  CalendarRange,
  CheckCheck,
  Home,
  Link2,
  MapPin,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Repeat,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  DayToggle,
  driverLinkUrl,
  FleetStatusBadge,
  formatFleetDate,
  formatSlot,
  ReturnStateBadge,
  TripTypeBadge,
  useFleetDays,
  whatsAppTripUrl,
} from '@/components/fleet/fleet-ui';
import { FleetBookingFormModal } from '@/components/fleet/FleetBookingFormModal';
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FilterChips,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  type Column,
} from '@/components/ui';
import {
  useCreateFleetBooking,
  useFleetAvailability,
  useFleetBookings,
  useMarkBackAtBase,
  useUpdateFleetBooking,
  useUpdateFleetBookingStatus,
} from '@/hooks/service-hooks/useFleetService';
import { useListParams } from '@/hooks/useListParams';
import { cn, formatMoney, shortAddress, timeAgo } from '@/lib/utils';

const MINUTES_IN_DAY = 24 * 60;
const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

const BLOCK_COLORS: Record<FleetBookingStatus, string> = {
  CONFIRMED: 'bg-sky-500/90 text-white',
  ONGOING: 'bg-amber-400 text-ink-900',
  COMPLETED: 'bg-emerald-500/80 text-white',
  CANCELLED: 'bg-ink-200 text-ink-500',
};

/** One row per car with its bookings drawn on a 24-hour bar. */
function DaySchedule({
  date,
  onBook,
  onOpen,
}: {
  date: string;
  onBook: (carId: string) => void;
  onOpen: (b: IFleetBooking) => void;
}) {
  const { data, isLoading } = useFleetAvailability(date);

  if (isLoading) {
    return (
      <div className="space-y-2 p-5">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    );
  }
  if (!data?.cars.length) {
    return <EmptyState title="No cars in your fleet" description="Add cars under Fleet cars to start booking." />;
  }

  return (
    <div className="divide-y divide-ink-100">
      <div className="hidden items-center gap-4 px-5 py-2 md:flex">
        <div className="w-56 shrink-0" />
        <div className="relative h-4 flex-1 text-[10px] font-medium text-ink-400">
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
            <span key={h} className="absolute -translate-x-1/2" style={{ left: `${(h / 24) * 100}%` }}>
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        <div className="w-20 shrink-0" />
      </div>
      {data.cars.map((row: IFleetCarSchedule) => (
        <div key={row.car.id} className="flex flex-col gap-3 px-5 py-3 md:flex-row md:items-center md:gap-4">
          <div className="w-56 shrink-0">
            <p className="truncate text-sm font-semibold text-ink-900">
              {row.car.make} {row.car.model}
              {!row.car.isActive && <span className="ml-1 text-xs font-normal text-ink-400">(inactive)</span>}
            </p>
            <p className="text-xs text-ink-500">
              <span className="font-mono">{row.car.plateNumber}</span>
              {row.car.defaultDriver && ` · ${row.car.defaultDriver.name}`}
            </p>
          </div>

          {/* Timeline (desktop) */}
          <div className="relative hidden h-9 flex-1 overflow-hidden rounded-lg bg-ink-50 md:block">
            {[3, 6, 9, 12, 15, 18, 21].map((h) => (
              <span key={h} className="absolute inset-y-0 w-px bg-ink-100" style={{ left: `${(h / 24) * 100}%` }} />
            ))}
            {row.bookings.map((b) => {
              const full = b.type === FleetBookingType.FULL_DAY;
              const left = full ? 0 : (toMinutes(b.startTime!) / MINUTES_IN_DAY) * 100;
              const width = full ? 100 : ((toMinutes(b.endTime!) - toMinutes(b.startTime!)) / MINUTES_IN_DAY) * 100;
              // Round trip: tick where the return leg starts, as % of this block's width.
              const startMin = full ? 0 : toMinutes(b.startTime!);
              const spanMin = full ? MINUTES_IN_DAY : toMinutes(b.endTime!) - startMin;
              const returnPct = b.returnTime ? ((toMinutes(b.returnTime) - startMin) / spanMin) * 100 : null;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onOpen(b)}
                  title={`${b.bookingNumber} · ${b.customerName} · ${formatSlot(b)} · ${FLEET_TRIP_TYPE_LABELS[b.tripType]}${b.returnTime ? ` (back ${b.returnTime})` : ''} · ${FLEET_BOOKING_STATUS_LABELS[b.status]}`}
                  className={cn(
                    'absolute inset-y-1 overflow-hidden truncate rounded-md px-2 text-left text-[11px] font-semibold leading-7 transition hover:brightness-110',
                    BLOCK_COLORS[b.status],
                  )}
                  style={{ left: `${left}%`, width: `max(${width}%, 6px)` }}
                >
                  {b.tripType === FleetTripType.ROUND_TRIP && <Repeat className="mr-1 inline h-3 w-3" />}
                  {formatSlot(b)} · {b.customerName}
                  {returnPct !== null && (
                    <span className="absolute inset-y-0 w-0.5 bg-white/80" style={{ left: `${returnPct}%` }} aria-hidden />
                  )}
                </button>
              );
            })}
          </div>

          {/* Chips (mobile) */}
          <div className="flex flex-wrap gap-1.5 md:hidden">
            {row.bookings.length === 0 && <span className="text-xs font-medium text-emerald-700">Free all day</span>}
            {row.bookings.map((b) => (
              <button key={b.id} type="button" onClick={() => onOpen(b)} className={cn('rounded-md px-2 py-1 text-[11px] font-semibold', BLOCK_COLORS[b.status])}>
                {formatSlot(b)} · {b.customerName}
              </button>
            ))}
          </div>

          <div className="w-20 shrink-0 md:text-right">
            <Button size="sm" variant="secondary" disabled={row.fullyBooked || !row.car.isActive} onClick={() => onBook(row.car.id)}>
              {row.fullyBooked ? 'Booked' : 'Book'}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Cars that dropped a one-way customer and are driving back empty — a chance to sell the return. */
function ReturningEmptyCard({
  onBookReturn,
  onBackAtBase,
  pendingId,
}: {
  onBookReturn: (b: IFleetBooking) => void;
  onBackAtBase: (b: IFleetBooking) => void;
  pendingId?: string;
}) {
  const { data } = useFleetBookings({ returnState: FleetReturnState.RETURNING_EMPTY, limit: 20 });
  const items = data?.items ?? [];
  if (!items.length) return null;

  return (
    <Card className="mb-6 overflow-hidden border-amber-200 bg-amber-50/40">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Undo2 className="h-4 w-4 text-amber-600" />
            Returning empty · {items.length}
          </span>
        }
        description="These cars dropped a one-way customer and are heading back with no passenger. Book a return customer to earn on the ride back."
      />
      <div className="divide-y divide-amber-100">
        {items.map((b) => (
          <div key={b.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">
                {b.car.make} {b.car.model} <span className="font-mono text-xs text-ink-500">{b.car.plateNumber}</span>
                <span className="font-normal text-ink-500"> · {b.driver.name}</span>
              </p>
              <p className="flex items-center gap-1 text-xs text-ink-600">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate" title={b.to.address}>Empty at {shortAddress(b.to.address)}</span>
                {b.droppedAt && <span className="shrink-0">· dropped {timeAgo(b.droppedAt)}</span>}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="dark" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onBookReturn(b)}>
                Book return customer
              </Button>
              <Button size="sm" variant="secondary" icon={<Home className="h-3.5 w-3.5" />} loading={pendingId === b.id} onClick={() => onBackAtBase(b)}>
                Back at base
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function FleetBookingsPage() {
  const days = useFleetDays();
  const [day, setDay] = useState<string | undefined>(days[0].value);
  const { params, search, setSearch, filters, setFilter, setPage } = useListParams<{ status?: FleetBookingStatus }>({});
  const { data, isLoading, error, refetch } = useFleetBookings({ ...params, date: day });

  const create = useCreateFleetBooking();
  const update = useUpdateFleetBooking();
  const setStatus = useUpdateFleetBookingStatus();
  const backAtBase = useMarkBackAtBase();

  const [form, setForm] = useState<{ booking?: IFleetBooking; carId?: string; returnFor?: IFleetBooking } | null>(null);

  const copyDriverLink = async (b: IFleetBooking) => {
    try {
      await navigator.clipboard.writeText(driverLinkUrl(b.driverLink));
      toast.success(`Driver link for ${b.bookingNumber} copied`);
    } catch {
      toast.error('Could not copy — open the WhatsApp option instead');
    }
  };
  const [cancelling, setCancelling] = useState<IFleetBooking | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const changeStatus = (b: IFleetBooking, status: typeof FleetBookingStatus.ONGOING | typeof FleetBookingStatus.COMPLETED) =>
    setStatus.mutate({ id: b.id, dto: { status } });

  const columns: Column<IFleetBooking>[] = [
    {
      key: 'booking',
      header: 'Booking',
      cell: (b) => (
        <div>
          <p className="font-mono text-xs font-semibold text-ink-900">{b.bookingNumber}</p>
          <p className="text-sm text-ink-900">{b.customerName}</p>
          <p className="text-xs text-ink-500">{b.customerPhone}</p>
        </div>
      ),
    },
    {
      key: 'when',
      header: 'When',
      cell: (b) => (
        <div className="space-y-1">
          <p className="text-sm font-medium text-ink-900">{formatFleetDate(b.bookingDate)}</p>
          <p className="text-xs text-ink-500">{formatSlot(b)}</p>
          <TripTypeBadge tripType={b.tripType} returnTime={b.returnTime} />
        </div>
      ),
    },
    {
      key: 'car',
      header: 'Car & driver',
      hideOnMobile: true,
      cell: (b) => (
        <div>
          <p className="text-sm text-ink-900">
            {b.car.make} {b.car.model} <span className="font-mono text-xs text-ink-500">{b.car.plateNumber}</span>
          </p>
          <p className="text-xs text-ink-500">{b.driver.name}</p>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Route',
      hideOnMobile: true,
      cell: (b) => (
        <div className="flex max-w-xs items-center gap-1.5 text-xs text-ink-700">
          <span className="truncate" title={b.from.address}>{shortAddress(b.from.address)}</span>
          <ArrowRight className="h-3 w-3 shrink-0 text-ink-400" />
          <span className="truncate" title={b.to.address}>{shortAddress(b.to.address)}</span>
        </div>
      ),
    },
    { key: 'price', header: 'Price', hideOnMobile: true, cell: (b) => <span className="font-semibold">{formatMoney(b.price)}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (b) => (
        <div className="space-y-1">
          <FleetStatusBadge status={b.status} />
          {b.returnState && (
            <div>
              <ReturnStateBadge state={b.returnState} />
            </div>
          )}
          {b.returnBookingNumber && <p className="text-xs text-ink-500">Return: <span className="font-mono">{b.returnBookingNumber}</span></p>}
          {b.returnForBookingNumber && <p className="text-xs text-ink-500">Return leg of <span className="font-mono">{b.returnForBookingNumber}</span></p>}
          {b.cancellationReason && <p className="max-w-[10rem] truncate text-xs text-ink-500" title={b.cancellationReason}>{b.cancellationReason}</p>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      cell: (b) => (
        <div className="flex flex-wrap justify-end gap-1">
          {(b.status === FleetBookingStatus.CONFIRMED || b.status === FleetBookingStatus.ONGOING) && (
            <>
              <Button size="sm" variant="ghost" icon={<Link2 className="h-3.5 w-3.5" />} onClick={() => copyDriverLink(b)} aria-label="Copy driver link" title="Copy driver trip link" />
              <a
                href={whatsAppTripUrl(b)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center justify-center rounded-lg px-2 text-emerald-600 transition hover:bg-emerald-50"
                aria-label="Send trip link on WhatsApp"
                title="Send trip link to driver on WhatsApp"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </a>
            </>
          )}
          {b.status === FleetBookingStatus.CONFIRMED && b.bookingDate <= days[0].value && (
            <Button size="sm" variant="secondary" icon={<Play className="h-3.5 w-3.5" />} onClick={() => changeStatus(b, FleetBookingStatus.ONGOING)} loading={setStatus.isPending && setStatus.variables?.id === b.id}>
              Start
            </Button>
          )}
          {b.status === FleetBookingStatus.ONGOING && (
            <Button size="sm" variant="success" icon={<CheckCheck className="h-3.5 w-3.5" />} onClick={() => changeStatus(b, FleetBookingStatus.COMPLETED)} loading={setStatus.isPending && setStatus.variables?.id === b.id}>
              Complete
            </Button>
          )}
          {b.status === FleetBookingStatus.CONFIRMED && (
            <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setForm({ booking: b })} aria-label="Edit" />
          )}
          {(b.status === FleetBookingStatus.CONFIRMED || b.status === FleetBookingStatus.ONGOING) && (
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600 hover:bg-red-50"
              icon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => {
                setCancelReason('');
                setCancelling(b);
              }}
              aria-label="Cancel booking"
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Fleet bookings"
        description="Rent your own cars with your drivers. Bookings can be made for today or tomorrow."
        actions={
          <Button variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => setForm({})}>
            New booking
          </Button>
        }
      />

      <ReturningEmptyCard
        onBookReturn={(b) => setForm({ returnFor: b })}
        onBackAtBase={(b) => backAtBase.mutate(b.id)}
        pendingId={backAtBase.isPending ? backAtBase.variables : undefined}
      />

      <div className="mb-5">
        <DayToggle value={day} onChange={setDay} extra="All dates" />
      </div>

      {day && (
        <Card className="mb-6 overflow-hidden">
          <CardHeader
            title={`Schedule · ${formatFleetDate(day)}`}
            description="Click a booking to edit it, or Book to reserve a free car."
            action={
              <div className="hidden items-center gap-3 text-[11px] text-ink-500 sm:flex">
                {(['CONFIRMED', 'ONGOING', 'COMPLETED'] as const).map((s) => (
                  <span key={s} className="flex items-center gap-1">
                    <span className={cn('h-2.5 w-2.5 rounded-sm', BLOCK_COLORS[s])} />
                    {FLEET_BOOKING_STATUS_LABELS[s]}
                  </span>
                ))}
              </div>
            }
          />
          <DaySchedule
            date={day}
            onBook={(carId) => setForm({ carId })}
            onOpen={(b) => b.status === FleetBookingStatus.CONFIRMED && setForm({ booking: b })}
          />
        </Card>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips
          value={filters.status}
          onChange={(v) => setFilter('status', v)}
          options={Object.values(FleetBookingStatus).map((s) => ({ value: s, label: FLEET_BOOKING_STATUS_LABELS[s] }))}
        />
        <SearchInput value={search} onChange={setSearch} placeholder="Search booking, customer, plate" />
      </div>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={data?.items}
          rowKey={(b) => b.id}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          empty={{
            icon: <CalendarRange className="h-6 w-6" />,
            title: day ? `No bookings for ${formatFleetDate(day)}` : 'No fleet bookings yet',
            description: 'Use “New booking” when a customer asks to rent a car.',
          }}
          footer={<Pagination meta={data?.meta} onPageChange={setPage} />}
        />
      </Card>

      <FleetBookingFormModal
        open={form !== null}
        booking={form?.booking}
        returnFor={form?.returnFor}
        initialCarId={form?.carId}
        initialDate={day}
        onClose={() => setForm(null)}
        loading={create.isPending || update.isPending}
        onSubmit={(dto) =>
          form?.booking
            ? update.mutate({ id: form.booking.id, dto }, { onSuccess: () => setForm(null) })
            : create.mutate(dto, { onSuccess: () => setForm(null) })
        }
      />

      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={`Cancel ${cancelling?.bookingNumber}?`}
        description={`${cancelling?.customerName}’s booking (${cancelling ? formatSlot(cancelling).toLowerCase() : ''}) will be cancelled and the car freed.`}
        confirmLabel="Cancel booking"
        tone="danger"
        loading={setStatus.isPending}
        onConfirm={() =>
          cancelling &&
          setStatus.mutate(
            { id: cancelling.id, dto: { status: FleetBookingStatus.CANCELLED, reason: cancelReason || undefined } },
            { onSuccess: () => setCancelling(null) },
          )
        }
      >
        <Input label="Reason (optional)" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Customer changed plans" />
      </ConfirmDialog>
    </>
  );
}
