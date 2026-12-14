import rateLimit from 'express-rate-limit';

const message = (text: string) => ({ success: false, message: text, code: 'RATE_LIMITED' });

/** Generic API limiter. */
export const apiRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many requests. Please slow down.'),
});

/** Stricter limiter for credential endpoints to slow down brute-force attempts. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many sign-in attempts. Please try again in a few minutes.'),
});

/** Public driver trip links: enough for a phone polling its page, too little to guess tokens. */
export const tripLinkRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many requests. Please wait a minute and try again.'),
});
