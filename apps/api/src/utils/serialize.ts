import { Prisma } from '@prisma/client';

export const toIso = (date: Date): string => date.toISOString();

export const toIsoOrNull = (date: Date | null | undefined): string | null =>
  date ? date.toISOString() : null;

/** Date-only columns serialised as YYYY-MM-DD. */
export const toDateOnlyOrNull = (date: Date | null | undefined): string | null =>
  date ? date.toISOString().slice(0, 10) : null;

export const toNumber = (value: Prisma.Decimal | number | string): number => Number(value);

export const toNumberOrNull = (value: Prisma.Decimal | number | null | undefined): number | null =>
  value === null || value === undefined ? null : Number(value);
