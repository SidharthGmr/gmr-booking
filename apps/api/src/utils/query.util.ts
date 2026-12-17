/**
 * Query-string coercion shared by the booking controllers.
 *
 * Express hands every query value through as a string (or an array, when the key repeats),
 * so each controller used to re-implement the same two conversions. An unparseable value
 * becomes `undefined` rather than NaN or false, because the controllers drop undefined keys
 * before building the filter - "not sent" and "sent as nonsense" should both mean "no filter".
 */

export const parseIntQuery = (value: unknown): number | undefined => {
  if (value === undefined || value === '') return undefined;
  const parsed = parseInt(value as string, 10);
  return isNaN(parsed) ? undefined : parsed;
};

export const parseBoolQuery = (value: unknown): boolean | undefined => {
  if (value === undefined || value === '') return undefined;
  return value === 'true' || value === '1';
};

export const parseDateQuery = (value: unknown): Date | undefined => {
  if (value === undefined || value === '') return undefined;
  const date = new Date(value as string);
  return isNaN(date.getTime()) ? undefined : date;
};
