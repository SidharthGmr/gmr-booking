import { randomInt } from 'crypto';

/**
 * 4-digit one-time code the rider shares with the driver to start a trip.
 * Cryptographically random so it cannot be guessed from earlier rides.
 */
export const generateStartOtp = (): string => randomInt(0, 10_000).toString().padStart(4, '0');
