// The screenshot scenes behind ?shot=start|play|breathe|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, so the frame is what a real
// session looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_BREATHE, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const STEP_LIMIT = 6000;

function wrap(angle) {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Turn ring `index` until its star sits under the moonbeam, then hold it till it settles. */
function lockRing(world, index) {
  const ring = world.state.rings[index];
  ring.angle = wrap(-ring.key + 0.05);
  for (let step = 0; step < 120 && !ring.locked; step += 1) {
    world.step(STEP, 0, index, 0, -1, false, index);
  }
  return ring.locked;
}

function stepFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    world.step(STEP, 0, -1, 0, -1, false, -1);
  }
}

/**
 * Set `world` to the named scene (start, play, breathe or end; any other name is start)
 * and return the screen to draw over it, the selected ring, and the fixed clock the
 * stars twinkle by.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'breathe' && name !== 'end') {
    stepFor(world, START_SECONDS);
    return { screen: SCREEN_TITLE, selected: 0, now: 12 };
  }
  if (name === 'play') {
    lockRing(world, 0);
    stepFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, selected: 1, now: 12 };
  }
  // Breathe and end: settle all three rings, wait out the still moment, then run the
  // breathing cue — halfway through the second breath for `breathe`, to the end for `end`.
  lockRing(world, 0);
  lockRing(world, 1);
  lockRing(world, 2);
  let guard = 0;
  while (!world.state.breath.active && !world.state.done && guard < STEP_LIMIT) {
    world.step(STEP, 0, -1, 0, -1, false, -1);
    guard += 1;
  }
  if (name === 'breathe') {
    stepFor(world, 12);
    return { screen: SCREEN_BREATHE, selected: 0, now: 12 };
  }
  guard = 0;
  while (!world.state.done && guard < STEP_LIMIT) {
    world.step(STEP, 0, -1, 0, -1, false, -1);
    guard += 1;
  }
  return { screen: SCREEN_GOODNIGHT, selected: 0, now: 12 };
}
