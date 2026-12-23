'use client';

import { SelectSearch } from '@/components/common/select-search';
import { cn } from '@/lib/utils';
import DropdownBasicDto from '@/types/dropdown-basic.dto';
import { useMemo, useState } from 'react';

/**
 * A time slot picked as two columns: the clock on the left, AM or PM on the right.
 *
 * The native `<input type="time">` this replaces renders in whatever format the browser's
 * locale happens to use, so a counter in India could be handed a 24-hour box and have to
 * work out that the 2pm airport run is "14:00". The clock the office and its drivers speak
 * is 12-hour, so that is what the control shows - while the value it stores stays "HH:mm"
 * in 24-hour time, which is what the shared schema validates and the database holds.
 *
 * Splitting the period into its own column keeps both lists short: twelve clock times
 * instead of ninety-six, and the AM/PM choice always one click away rather than buried
 * halfway down a scroll. The clock itself is the back-office's own SelectSearch, so a clerk
 * can type "10" and land on it instead of running a finger down the list.
 */

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

type Period = 'AM' | 'PM';

/** "14:30" -> "2:30 PM". Display only - the stored value stays 24-hour. */
export function formatTime12(value: string): string {
  const [hours, minutes] = value.split(':').map(Number) as [number, number];
  const period = hours < 12 ? 'AM' : 'PM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`;
}

/** Whole minutes between two "HH:mm" times, or null when either is missing or malformed. */
export function minutesBetween(from: string | null | undefined, to: string | null | undefined): number | null {
  if (!from || !to || !HH_MM.test(from) || !HH_MM.test(to)) return null;
  const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const span = toMinutes(to) - toMinutes(from);
  return span > 0 ? span : null;
}

/** "5h 30m", "6h", "45m" - how long a slot runs, for the hint under the two pickers. */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

/** The clock face: 12:00, 1:00 ... 11:00. Whole hours, which is how the counter books. */
const CLOCK_TIMES: string[] = Array.from({ length: 12 }, (_, index) => `${index === 0 ? 12 : index}:00`);

/** "1:30" + PM -> "13:30". The only place the two halves of the control are joined. */
const to24Hour = (clock: string, period: Period): string => {
  const [hour12, minutes] = clock.split(':').map(Number) as [number, number];
  const hours = period === 'AM' ? hour12 % 12 : (hour12 % 12) + 12;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

/** "13:30" -> { clock: "1:30", period: "PM" }, or null when there is nothing to split. */
const split12Hour = (value: string | null | undefined): { clock: string; period: Period } | null => {
  if (!value || !HH_MM.test(value)) return null;
  const hours = Number(value.slice(0, 2));
  const minutes = value.slice(3, 5);
  return { clock: `${hours % 12 === 0 ? 12 : hours % 12}:${minutes}`, period: hours < 12 ? 'AM' : 'PM' };
};

interface TimeSelectProps {
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  /** Grey out anything not after this time - an end time measured against its own start. */
  after?: string | null;
  placeholder?: string;
  className?: string;
  id?: string;
}

export default function TimeSelect({ value, onChange, after, placeholder = 'Time', className, id }: TimeSelectProps) {
  const parsed = split12Hour(value);
  const limit = after && HH_MM.test(after) ? after : null;

  /*
   * Which half of the day the clock column is read against, before a time is chosen.
   *
   * It follows the start time when there is one, so picking a 2 PM start does not leave the
   * end control sitting on AM with every option greyed out.
   */
  const [pickedPeriod, setPickedPeriod] = useState<Period | null>(null);
  const period: Period = parsed?.period ?? pickedPeriod ?? split12Hour(limit)?.period ?? 'AM';

  const clockTimes = useMemo(() => {
    // A booking taken through the API, or before this control existed, can sit at 9:20 or
    // 9:30 - off the whole-hour face. Its own time joins the list so that opening it to
    // change the price does not quietly move the car to 9:00.
    if (parsed && !CLOCK_TIMES.includes(parsed.clock)) {
      return [...CLOCK_TIMES, parsed.clock].sort(
        (a, b) => Number(to24Hour(a, period).replace(':', '')) - Number(to24Hour(b, period).replace(':', ''))
      );
    }
    return CLOCK_TIMES;
  }, [parsed, period]);

  // Hiding is a courtesy, not the rule: the shared schema still refuses end <= start. A
  // search list drops what cannot be chosen rather than greying it, so typing "10" against
  // a 2 PM start turns up nothing in the morning instead of a row that refuses to take.
  const tooEarly = (clock: string, inPeriod: Period) => Boolean(limit) && to24Hour(clock, inPeriod) <= limit!;
  const periodIsSpent = (inPeriod: Period) => clockTimes.every((clock) => tooEarly(clock, inPeriod));

  /*
   * A half of the day with nothing left in it is dropped rather than shown dead: against a
   * 2 PM start, "AM" can produce no end time at all, and a row that silently refuses to be
   * picked is worse than one that is not offered.
   */
  const periodItems: DropdownBasicDto[] = (['AM', 'PM'] as Period[])
    .filter((option) => !periodIsSpent(option))
    .map((option) => ({ label: option, value: option }));

  const clockItems: DropdownBasicDto[] = useMemo(
    () => clockTimes.filter((clock) => !(limit && to24Hour(clock, period) <= limit)).map((clock) => ({ label: clock, value: clock })),
    [clockTimes, period, limit]
  );

  const emit = (clock: string | null, inPeriod: Period) => {
    setPickedPeriod(inPeriod);
    onChange(clock ? to24Hour(clock, inPeriod) : null);
  };

  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)_5.25rem] gap-2', className)}>
      <SelectSearch
        items={clockItems}
        placeholder={placeholder}
        value={parsed?.clock ?? ''}
        onChange={(clock) => emit(String(clock), period)}
        containerName={id ?? 'time'}
        buttonClass="h-10 min-w-0 rounded-lg border-input bg-background font-normal"
      />

      <SelectSearch
        items={periodItems}
        placeholder="AM"
        value={period}
        onChange={(next) => emit(parsed?.clock ?? null, next as Period)}
        containerName={`${id ?? 'time'}-period`}
        disableSearch
        buttonClass="h-10 min-w-0 rounded-lg border-input bg-background font-normal"
      />
    </div>
  );
}
