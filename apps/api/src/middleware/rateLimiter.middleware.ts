import rateLimit from "express-rate-limit";
import env from "../config/env";

/**
 * Credential endpoints: login, registration, password recovery.
 *
 * Ten attempts per quarter-hour per IP by default, which is generous for a person and
 * useless for a guesser. The numbers come from config so a local test run can raise its
 * own ceiling; left alone, which is the normal case, they are these.
 */
export const authLimiter = rateLimit({
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    max: env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many attempts. Please try again later.",
    },
});

// Refresh is a routine background call, not a credential guess: with a 5-minute
// access token every open tab refreshes ~3x per window, and offices share one IP.
// It still needs a ceiling, just a far higher one than the login limiter.
export const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many token refresh attempts. Please try again later.",
    },
});


/**
 * Baseline ceiling for every route. Auth routes stack the far stricter
 * `authLimiter` on top of this; this one only exists so a single client cannot
 * saturate the database with an unbounded read loop.
 */
/**
 * The fleet driver's trip link.
 *
 * Thirty a minute is generous for one driver tapping one button and mean for anyone
 * walking the token space - which matters here more than anywhere else in the API,
 * because this is the one route a bearer token does not guard.
 */
export const tripLinkLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please wait a moment and try again.",
    },
});

export const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    // Uptime probes should never be throttled or they will report a false outage.
    skip: (req) => req.path.startsWith('/health'),
    message: {
        success: false,
        message: "Too many requests. Please slow down and try again shortly.",
    },
});


// export const otpLimiter = rateLimit({
//     windowMs: 10 * 60 * 1000, // 10 minutes
//     max: 5,
//     standardHeaders: true,
//     legacyHeaders: false,
//     message: {
//         success: false,
//         message: "Too many OTP requests. Please try again later.",
//     },
// });

// export const passwordResetLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000, // 15 minutes
//     max: 5,
//     standardHeaders: true,
//     legacyHeaders: false,
//     message: {
//         success: false,
//         message: "Too many password reset attempts. Please try again later.",
//     },
// });

// export const signupLimiter = rateLimit({
//     windowMs: 60 * 60 * 1000, // 1 hour
//     max: 5,
//     standardHeaders: true,
//     legacyHeaders: false,
//     message: {
//         success: false,
//         message: "Too many signup attempts. Please try again later.",
//     },
// });