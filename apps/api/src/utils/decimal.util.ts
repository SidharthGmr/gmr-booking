import { Prisma } from "@prisma/client";

/**
 * Money and coordinates are stored as Prisma `Decimal`, which is an object on the server
 * and a string once it has been through JSON. Neither is what a screen wants, so every
 * repository converts on the way out and the DTOs can honestly promise `number`.
 *
 * The columns are Decimal(10,2) for money and Decimal(10,7) for latitude/longitude, so
 * every value is far inside what a double represents exactly to the stored precision -
 * the conversion is lossless here, even though it would not be for an arbitrary Decimal.
 */
export const toNumber = (value: Prisma.Decimal | number | null | undefined): number => {
  if (value == null) return 0;
  return typeof value === 'number' ? value : value.toNumber();
};

/** Same conversion, but a null column stays null rather than becoming 0. */
export const toNullableNumber = (value: Prisma.Decimal | number | null | undefined): number | null => {
  if (value == null) return null;
  return typeof value === 'number' ? value : value.toNumber();
};

/**
 * Rounds to paise before the value is written. JavaScript arithmetic on a fare
 * (base + distance + surcharge - discount) routinely lands on 1234.5600000000002, and
 * Prisma would reject or silently truncate that against a Decimal(10,2) column.
 */
export const toMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;
