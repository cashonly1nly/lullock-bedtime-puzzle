// The wheel's rules and state, with no drawing and no browser in it: three rings turning
// slowly on their own, the player's drag and nudges, the locks, and the dimming and quieting
// that build as the rings settle. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about screens or sound.
// There is no score, no timer and no fail state: a ring either settles or it does not, and
// the wheel keeps turning either way.
import { BREATH, DIM, EASE_TOLERANCE, LOCK_TOLERANCE, NUDGE_SPEED, QUIET, RINGS, STILL_SECONDS, WHEEL } from './config.js';

export const EVENT_LOCK = 1;
export const EVENT_BREATH_START = 2;
export const EVENT_BREATH_DONE = 4;

const TWO_PI = Math.PI * 2;

function wrap(angle) {
  let a = angle % TWO_PI;
  if (a > Math.PI) a -= TWO_PI;
  if (a < -Math.PI) a += TWO_PI;
  return a;
}

export function createWorld(random) {
  // One star field, fixed for the session: ninety stars scattered over the sky.
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: 24 + random() * 1232,
      y: 16 + random() * 470,
      r: 0.7 + random() * 1.5,
      phase: random() * TWO_PI,
      speed: 0.25 + random() * 0.5,
    });
  }

  const rings = RINGS.map((def, index) => ({
    def,
    index,
    // Each ring starts turned a little way off its lock, a different amount each ring,
    // so the first minutes are spent finding the way home rather than watching it arrive.
    angle: [1.9, -1.2, 2.6][index],
    locked: false,
    // The key petal's offset within the ring: the ring locks when its key petal's middle
    // sits under the moonbeam at the top, so the offset is a quarter turn plus half a
    // petal (the petal's middle sits half a segment past its start).
    key: Math.PI / 2 + Math.PI / def.petals,
  }));

  const state = {
    rings,
    stars,
    elapsed: 0,
    locks: 0,
    dim: 0,
    quiet: QUIET.start,
    still: 0,
    breath: { active: false, t: 0, breath: 0, phase: 'in' },
    done: false,
  };

  function reset() {
    for (let index = 0; index < rings.length; index += 1) {
      rings[index].angle = [1.9, -1.2, 2.6][index];
      rings[index].locked = false;
    }
    state.elapsed = 0;
    state.locks = 0;
    state.dim = 0;
    state.quiet = QUIET.start;
    state.still = 0;
    state.breath = { active: false, t: 0, breath: 0, phase: 'in' };
    state.done = false;
  }

  /** How far, in radians, a ring's key petal is from the moonbeam at the top. */
  function errorOf(ring) {
    return wrap(ring.angle + ring.key);
  }

  function settle(ring) {
    ring.angle = wrap(-ring.key);
    ring.locked = true;
    state.locks += 1;
    state.dim = Math.min(DIM.breathe, state.dim + DIM.perLock);
    state.quiet = Math.max(QUIET.breathe, QUIET.start - QUIET.perLock * state.locks);
    if (state.locks === rings.length) state.still = STILL_SECONDS;
    return EVENT_LOCK;
  }

  /**
   * One fixed step. `drag` is the radians to turn the ring the player is holding, or 0;
   * `nudge` is -1, 0 or 1 for the selected ring's keyboard nudge; `heldRing` is the ring
   * the player is holding right now, or -1. With `harmless` set (the title screen's
   * backdrop) the wheel turns but nothing locks and nothing dims. A ring only settles
   * while the player is holding it: left alone it turns slowly past the moonbeam and
   * keeps going, so the session is something you do, not something you watch.
   */
  function step(dt, drag, dragRing, nudge, nudgeRing, harmless, heldRing) {
    let events = 0;
    state.elapsed += dt;

    if (state.breath.active) {
      const breath = state.breath;
      breath.t += dt;
      const phaseLength = breath.phase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
      if (breath.t >= phaseLength) {
        breath.t = 0;
        if (breath.phase === 'in') breath.phase = 'out';
        else {
          breath.phase = 'in';
          breath.breath += 1;
          if (breath.breath >= BREATH.count) {
            breath.active = false;
            state.done = true;
            state.dim = DIM.goodnight;
            state.quiet = QUIET.goodnight;
            events |= EVENT_BREATH_DONE;
          }
        }
      }
      state.dim = DIM.breathe;
      state.quiet = QUIET.breathe;
      return events;
    }

    if (state.still > 0) {
      state.still -= dt;
      if (state.still <= 0) {
        state.breath.active = true;
        state.breath.t = 0;
        state.breath.breath = 0;
        state.breath.phase = 'in';
        events |= EVENT_BREATH_START;
      }
      return events;
    }

    for (const ring of rings) {
      if (ring.locked) continue;
      // The wheel turns on its own, gently, whether or not the player touches it.
      ring.angle = wrap(ring.angle + ring.def.autoSpeed * dt);
      if (dragRing === ring.index) ring.angle = wrap(ring.angle + drag);
      if (nudgeRing === ring.index) ring.angle = wrap(ring.angle + nudge * NUDGE_SPEED * dt);
      if (harmless) continue;
      const held = heldRing === ring.index || (nudgeRing === ring.index && nudge !== 0);
      if (!held) continue;
      const error = errorOf(ring);
      if (Math.abs(error) <= LOCK_TOLERANCE) {
        events |= settle(ring);
      } else if (Math.abs(error) <= EASE_TOLERANCE) {
        // Close: the wheel eases the last little way on its own, so a lock feels
        // like arriving rather than snapping.
        ring.angle = wrap(ring.angle - error * dt * 1.5);
      }
    }

    // The room creeps darker as the minutes pass, even between locks — but only while
    // a session is running, never on the title screen before it begins.
    if (!harmless) {
      const creep = DIM.perLock * state.locks + DIM.creepPerSecond * state.elapsed;
      state.dim = Math.min(DIM.breathe, Math.max(state.dim, creep));
    }
    return events;
  }

  /** The ring whose band a point (in field coordinates) falls on, or -1. */
  function ringAt(x, y) {
    const dx = x - WHEEL.x;
    const dy = y - WHEEL.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    for (const ring of rings) {
      const half = ring.def.width / 2 + 8;
      if (Math.abs(distance - ring.def.radius) <= half) return ring.index;
    }
    return -1;
  }

  /** The angle, around the wheel, of a point in field coordinates. */
  function angleAt(x, y) {
    return Math.atan2(y - WHEEL.y, x - WHEEL.x);
  }

  return { state, reset, step, ringAt, angleAt, errorOf };
}
