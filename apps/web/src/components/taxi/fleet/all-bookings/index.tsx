'use client';
import { useFleetBase } from '../fleet-base';
import { DateRangePicker } from '@/components/common/date-range-picker';
import ListPageHeader from '@/components/common/list-page-header';
import ListPagination from '@/components/common/list-pagination';
import ListToolbar from '@/components/common/list-toolbar';
import { StatusOption } from '@/components/common/list-toolbar/status-select';
import { CustomDataTable } from '@/components/Table/data-table';
import { messageOf } from '@/components/taxi/format';
import { Button, Card } from '@/components/taxi/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import config from '@/config';
import { useFleetBookings, useFleetCarOptions, useSetFleetBookingStatus } from '@/hooks/service-hooks/useFleetService';
import { useCustomDataTable } from '@/hooks/use-custom-table';
import { cn } from '@/lib/utils';
import { FLEET_BOOKING_STATUS_LABELS, FleetBookingDto, FleetBookingFilterParams, FleetBookingStatus, FleetBookingStatusEnum } from '@cms/types';
import { format } from 'date-fns';
import { CalendarRange, ListChecks, Plus, X, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { DateRange } from 'react-day-picker';
import { formatSlot, tripLinkUrl, whatsAppTripUrl } from '../fleet-ui';
import { useFleetBookingColumns } from './columns';

const STATUS_OPTIONS: StatusOption<FleetBookingStatus | null>[] = [
  { label: 'All', value: null },
  { label: FLEET_BOOKING_STATUS_LABELS.CONFIRMED, value: 'CONFIRMED', dot: 'bg-sky-500' },
  { label: FLEET_BOOKING_STATUS_LABELS.ON_TRIP, value: 'ON_TRIP', dot: 'bg-amber-400' },
  { label: FLEET_BOOKING_STATUS_LABELS.COMPLETED, value: 'COMPLETED', dot: 'bg-emerald-500' },
  { label: FLEET_BOOKING_STATUS_LABELS.CANCELLED, value: 'CANCELLED', dot: 'bg-ink-300' },
];

const ALL_CARS = 'all';

/**
 * Every counter rental ever taken, searchable and paged.
 *
 * The sibling screen, /admin/fleet/bookings, is the desk for a single day: a wall chart of
 * who is out and when. This one is the register - it answers "find that booking" and "what
 * did February look like", which a day view cannot, and so it is paged and filtered rather
 * than drawn to scale.
 */
export default function FleetAllBookings() {
  const router = useRouter();
  const base = useFleetBase();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<FleetBookingStatus | null>(null);
  const [carId, setCarId] = useState<string>(ALL_CARS);
  const [range, setRange] = useState<DateRange | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.recordPerPage);

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState<FleetBookingDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const cars = useFleetCarOptions();
  const setBookingStatus = useSetFleetBookingStatus();

  const params = useMemo<FleetBookingFilterParams>(
    () => ({
      search: search || undefined,
      status: status ?? undefined,
      carId: carId === ALL_CARS ? undefined : Number(carId),
      // Sent as plain day keys, never as a Date: the API compares them against a stored
      // midnight-UTC day, and a timestamp with a local offset lands on the wrong side.
      startDate: range?.from ? format(range.from, 'yyyy-MM-dd') : undefined,
      endDate: range?.to ? format(range.to, 'yyyy-MM-dd') : undefined,
      page,
      recordPerPage: pageSize,
    }),
    [search, status, carId, range, page, pageSize]
  );

  const query = useFleetBookings(params);
  const rows = query.data?.data ?? [];
  const total = query.data?.totalRecord ?? 0;

  /** Any change to what is being looked at sends you back to the first page. */
  const onFirstPage =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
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

  const columns = useFleetBookingColumns({
    edit: (b) => router.push(`${base}/bookings/${b.id}/edit`),
    copyLink: (b) => void copyLink(b),
    whatsApp: (b) => window.open(whatsAppTripUrl(b), '_blank', 'noopener'),
    cancel: (b) => {
      setCancelReason('');
      setCancelling(b);
    },
    copiedId,
  });

  const table = useCustomDataTable({
    columns,
    data: rows,
    manualFiltering: true,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1))),
    pagination: { pageIndex: page - 1, pageSize },
  });

  const isFiltered = search !== '' || status !== null || carId !== ALL_CARS || range?.from != null;

  const resetFilters = () => {
    setSearch('');
    setStatus(null);
    setCarId(ALL_CARS);
    setRange(undefined);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <ListPageHeader
        icon={ListChecks}
        title="All fleet bookings"
        description={query.isPending ? 'Every counter rental' : `${total} ${total === 1 ? 'booking' : 'bookings'} in this view`}
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href={`${base}/bookings`}>
                <CalendarRange className="h-4 w-4" />
                Day schedule
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`${base}/bookings/new`}>
                <Plus className="h-4 w-4" />
                New booking
              </Link>
            </Button>
          </>
        }
      />

      <ListToolbar
        search={{ value: search, onChange: onFirstPage(setSearch), placeholder: 'Reference, customer, phone, address or plate' }}
        status={{
          value: status,
          onChange: onFirstPage(setStatus),
          options: STATUS_OPTIONS,
          total: query.isPending ? undefined : total,
          loading: query.isFetching,
        }}
        isFiltered={isFiltered}
        onReset={resetFilters}
        leading={
          <>
            <DateRangePicker
              mode="range"
              value={range}
              selected={range}
              onSelect={onFirstPage(setRange)}
              placeholder="Any date"
              numberOfMonthsToShow={2}
              buttonClass="h-9"
            />
            <Select value={carId} onValueChange={onFirstPage(setCarId)}>
              <SelectTrigger className="h-9 w-[9.5rem]">
                <SelectValue placeholder="Any car" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CARS}>Any car</SelectItem>
                {(cars.data?.data ?? []).map((car) => (
                  <SelectItem key={car.id} value={String(car.id)}>
                    {car.registrationNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      {problem && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {problem}
        </p>
      )}

      {query.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load bookings</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </Card>
      ) : (
        <Card className={cn('overflow-hidden p-0', query.isFetching && !query.isPending && 'opacity-60 transition-opacity')}>
          <CustomDataTable
            columns={columns}
            table={table}
            isLoading={query.isPending}
            flush
            emptyMessage={
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <ListChecks className="h-6 w-6 text-muted-foreground/40" />
                <span className="text-sm">
                  {isFiltered ? 'No bookings match these filters.' : 'No fleet bookings yet - use "New booking" to take the first one.'}
                </span>
              </div>
            }
          />
        </Card>
      )}

      {total > pageSize && (
        <Card className="px-4 py-3">
          <ListPagination
            page={page}
            pageSize={pageSize}
            total={total}
            loading={query.isFetching}
            onPageChange={setPage}
            onPageSizeChange={onFirstPage(setPageSize)}
          />
        </Card>
      )}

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
