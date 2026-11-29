// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// The wheel's centre and the three rings around it.
export const WHEEL = { x: 640, y: 372, moonY: 108 };

export const RINGS = [
  // Dusk — the outer ring, twelve soft petals, turns slowest.
  { radius: 252, width: 46, petals: 12, autoSpeed: 0.021, name: 'Dusk' },
  // Night — the middle ring, nine petals.
  { radius: 190, width: 42, petals: 9, autoSpeed: -0.016, name: 'Night' },
  // Deep night — the inner ring, six petals, turns the other way.
  { radius: 128, width: 38, petals: 6, autoSpeed: 0.012, name: 'Deep night' },
];

// How close a ring's key petal must be to the moonbeam (radians) before it settles and locks.
export const LOCK_TOLERANCE = 0.10;
// How close it must be before the wheel starts easing it gently into place.
export const EASE_TOLERANCE = 0.22;

// Keyboard nudge speed for the selected ring, radians per second.
export const NUDGE_SPEED = 0.55;

// The room darkens with each ring that locks, and creeps a little darker with time.
// At the breathing cue it deepens further; the good-night screen is the darkest.
export const DIM = {
  perLock: 0.16,
  creepPerSecond: 0.00045,
  breathe: 0.62,
  goodnight: 0.66,
};

// The sound quiets the same way: the pad starts soft and fades toward a whisper.
export const QUIET = { start: 0.5, perLock: 0.11, breathe: 0.10, goodnight: 0.05 };

// The closing breathing cue: three slow breaths, in for 4 s, out for 6 s.
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };
// A short still moment after the last ring locks, before the breathing begins.
export const STILL_SECONDS = 2.5;

export const PALETTE = {
  backdrop: '#0a0d1f',
  skyTop: '#131a3a',
  skyBottom: '#0a0d1f',
  moon: '#f5edd0',
  moonGlow: '#e8d9a0',
  star: '#dfe6ff',
  ringDusk: '#8fa3d9',
  ringNight: '#b08fd0',
  ringDeep: '#d9a0b8',
  petalDim: '#3a4470',
  beam: '#f5edd0',
  text: '#e8e4d4',
  muted: '#9aa3c4',
  breath: '#c9d4f2',
};

export const FONT = 'Georgia, "Times New Roman", serif';
