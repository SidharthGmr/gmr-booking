/**
 * The two sounds a ride makes.
 *
 * `playAcceptedChime` is the rider's: a short two-note lift when a driver takes their ride.
 * `startIncomingAlarm` is the driver's: a repeating double-chirp that keeps going until the
 * request is dealt with, because a driver with the phone in a dashboard cradle is not
 * looking at it, and a single beep missed is a fare missed.
 *
 * Synthesised with WebAudio rather than shipped as audio files: these are two tones, and a
 * tone costs nothing to load, never 404s, and cannot be cached stale.
 *
 * ## Stopping is the hard part
 *
 * A loop that outlives what it is announcing is worse than no sound at all, so nothing here
 * decides on its own when to stop. The driver dashboard drives `startIncomingAlarm` and
 * `stopIncomingAlarm` from the request list itself, so accepting, declining, going offline,
 * the request expiring, or simply leaving the screen all silence it by the same path. The
 * socket event only ever *starts* it.
 */

/** Milliseconds between chirps. Long enough to talk over, short enough not to be ignored. */
const LOOP_INTERVAL_MS = 2200;

/** Shared across both sounds; browsers cap how many contexts a page may open. */
let context: AudioContext | null = null;
let loopTimer: ReturnType<typeof setInterval> | null = null;
/** True while the driver alarm is meant to be sounding - survives an autoplay block. */
let alarmWanted = false;
/** Set while a first-gesture listener is pending, so we never attach two. */
let waitingForGesture = false;

const getContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;

  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  try {
    if (!context || context.state === 'closed') context = new Ctor();
    return context;
  } catch {
    return null;
  }
};

/**
 * Browsers refuse audio until the page has been interacted with. Rather than swallow that,
 * the sound is re-armed on the first gesture - so a driver who opened the dashboard and has
 * not touched it yet still gets the alarm the moment they do.
 */
const resumeOnFirstGesture = (ctx: AudioContext): void => {
  if (waitingForGesture) return;
  waitingForGesture = true;

  const onGesture = () => {
    waitingForGesture = false;
    window.removeEventListener('pointerdown', onGesture);
    window.removeEventListener('keydown', onGesture);
    void ctx.resume().then(() => {
      // Only resume the loop if it is still wanted; the ride may have been taken by then.
      if (alarmWanted) startIncomingAlarm();
    });
  };

  window.addEventListener('pointerdown', onGesture, { once: true });
  window.addEventListener('keydown', onGesture, { once: true });
};

/** Defeats narrowing: `ctx.state` can change under us when `resume()` settles. */
const readState = (ctx: AudioContext): AudioContextState => ctx.state;

/** One note. `at` is an offset in seconds from now, so a pair can be scheduled in one go. */
const note = (ctx: AudioContext, frequency: number, at: number, duration: number, peak: number): void => {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);

  // Ramped, never stepped: a square-edged gain change is heard as a click.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
};

/** Fires the sound, reporting whether the browser actually let it through. */
const sound = (play: (ctx: AudioContext) => void): boolean => {
  const ctx = getContext();
  if (!ctx) return false;

  if (ctx.state !== 'running') {
    void ctx.resume();
    // resume() is async and the browser may refuse it outright, so the state is re-read
    // rather than assumed. Read through `readState`: control-flow analysis narrows
    // `ctx.state` to the literals checked above and would call a direct re-read impossible.
    if (readState(ctx) !== 'running') {
      resumeOnFirstGesture(ctx);
      return false;
    }
  }

  try {
    play(ctx);
    return true;
  } catch {
    return false;
  }
};

/** The rider's sound: a driver has accepted. Two notes going up - something good happened. */
export const playAcceptedChime = (): void => {
  sound((ctx) => {
    note(ctx, 660, 0, 0.18, 0.22);
    note(ctx, 990, 0.16, 0.32, 0.22);
  });
  try {
    navigator.vibrate?.([120, 60, 120]);
  } catch {
    // Not supported, or blocked on a desktop browser. Never worth an error.
  }
};

/** One iteration of the driver alarm: an insistent two-chirp, same note twice. */
const incomingChirp = (): boolean =>
  sound((ctx) => {
    note(ctx, 880, 0, 0.16, 0.25);
    note(ctx, 880, 0.24, 0.16, 0.25);
  });

/**
 * Start the driver's alarm, and keep it going until `stopIncomingAlarm`.
 *
 * Safe to call repeatedly - a second request arriving while the first is still ringing must
 * not start a second, louder loop on top of the first.
 */
export const startIncomingAlarm = (): void => {
  alarmWanted = true;
  if (loopTimer !== null) return;

  const audible = incomingChirp();
  // Blocked by autoplay: `resumeOnFirstGesture` will call back in here once it is allowed,
  // and starting a silent timer in the meantime would only mean a dead interval to clear.
  if (!audible) return;

  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* as above */
  }

  loopTimer = setInterval(() => {
    incomingChirp();
    try {
      navigator.vibrate?.([200, 100, 200]);
    } catch {
      /* as above */
    }
  }, LOOP_INTERVAL_MS);
};

/** Silence the driver's alarm. Safe to call when nothing is playing. */
export const stopIncomingAlarm = (): void => {
  alarmWanted = false;
  if (loopTimer !== null) {
    clearInterval(loopTimer);
    loopTimer = null;
  }
  try {
    navigator.vibrate?.(0);
  } catch {
    /* as above */
  }
};
