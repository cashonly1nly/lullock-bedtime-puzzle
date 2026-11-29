// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves between four screens: title, play, the closing breathing cue,
// and good night. There is no score, no timer and no fail state.
//
// ?seed=N fixes the sky. ?shot=start|play|breathe|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { FIELD, STEP, WHEEL } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH_DONE, EVENT_BREATH_START, EVENT_LOCK } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATHE, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
// A read handle for local testing (drag a ring, watch it lock); the game never needs it.
window.__lullock = world;
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Map a pointer's client coordinates into the playfield, with the ring and angle there. */
function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const x = (clientX - rect.left - (rect.width - FIELD.width * scale) / 2) / scale;
  const y = (clientY - rect.top - (rect.height - FIELD.height * scale) / 2) / scale;
  if (x < 0 || x > FIELD.width || y < 0 || y > FIELD.height) return null;
  return { x, y, ring: world.ringAt(x, y), angle: world.angleAt(x, y) };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.selected, scene.now);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toField);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.begin();
    announce('Playing. Turn each ring until its star meets the moonbeam.');
  }

  function beginBreathing() {
    screen = SCREEN_BREATHE;
    announce('The wheel is still. Breathe in, breathe out — three slow breaths.');
  }

  function endSession() {
    screen = SCREEN_GOODNIGHT;
    announce('Good night. The wheel is still and the room is dark.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT)) startSession();
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT) {
      world.step(STEP, 0, -1, 0, -1, true, -1);
      return;
    }
    if (screen !== SCREEN_PLAY && screen !== SCREEN_BREATHE) return;
    const held = input.heldRing();
    const drag = input.takeDrag();
    const events = world.step(STEP, drag, held, input.direction(), input.selected(), false, held);
    audio.setQuiet(world.state.quiet);
    if (events & EVENT_LOCK) {
      audio.chime();
      const names = ['Dusk', 'Night', 'Deep night'];
      announce(`${names[Math.min(world.state.locks - 1, 2)]} ring settled. ${world.state.locks} of 3.`);
    }
    if (events & EVENT_BREATH_START) beginBreathing();
    else if (events & EVENT_BREATH_DONE) endSession();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATHE || screen === SCREEN_GOODNIGHT)) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, input.selected(), now / 1000);
  }

  announce('Lullock. Turn the rings until their stars meet the moonbeam. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
