// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes, soft glows and canvas text; the dimming is one translucent veil
// laid over everything, so the whole room darkens together.
import { BREATH, FIELD, FONT, PALETTE, WHEEL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_GOODNIGHT = 'goodnight';

const TWO_PI = Math.PI * 2;

/** The three names of the night, one per ring that settles. */
const PHASE_NAMES = ['Dusk', 'Night', 'Deep night'];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function drawSky(state, now) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of state.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(now * star.speed + star.phase));
      context.globalAlpha = twinkle * 0.85;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, TWO_PI);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon() {
    const { x, moonY } = WHEEL;
    const glow = context.createRadialGradient(x, moonY, 8, x, moonY, 90);
    glow.addColorStop(0, 'rgba(245, 237, 208, 0.35)');
    glow.addColorStop(1, 'rgba(245, 237, 208, 0)');
    context.fillStyle = glow;
    context.fillRect(x - 90, moonY - 90, 180, 180);
    // A crescent: a full disc with a bite taken out of it.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(x, moonY, 34, 0, TWO_PI);
    context.fill();
    context.fillStyle = PALETTE.skyTop;
    context.beginPath();
    context.arc(x + 15, moonY - 7, 30, 0, TWO_PI);
    context.fill();
    // The moonbeam: a faint shaft from the moon down to the top of the wheel.
    const beam = context.createLinearGradient(0, moonY + 30, 0, WHEEL.y - 260);
    beam.addColorStop(0, 'rgba(245, 237, 208, 0.28)');
    beam.addColorStop(1, 'rgba(245, 237, 208, 0)');
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(x - 7, moonY + 30);
    context.lineTo(x + 7, moonY + 30);
    context.lineTo(x + 26, WHEEL.y - 258);
    context.lineTo(x - 26, WHEEL.y - 258);
    context.closePath();
    context.fill();
  }

  function petalPath(radius, width, start, end) {
    context.beginPath();
    context.arc(WHEEL.x, WHEEL.y, radius + width / 2, start, end);
    context.arc(WHEEL.x, WHEEL.y, radius - width / 2, end, start, true);
    context.closePath();
  }

  function drawWheel(state, selected) {
    // The hub: a small still disc the rings turn around.
    context.fillStyle = '#1c2342';
    context.beginPath();
    context.arc(WHEEL.x, WHEEL.y, 52, 0, TWO_PI);
    context.fill();
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(WHEEL.x, WHEEL.y, 14, 0, TWO_PI);
    context.fill();

    for (const ring of state.rings) {
      const { radius, width, petals } = ring.def;
      const segment = TWO_PI / petals;
      const ringColor = [PALETTE.ringDusk, PALETTE.ringNight, PALETTE.ringDeep][ring.index];
      for (let petal = 0; petal < petals; petal += 1) {
        const start = ring.angle + petal * segment + 0.06;
        const end = ring.angle + (petal + 1) * segment - 0.06;
        const isKey = petal === 0;
        if (isKey) {
          context.fillStyle = ring.locked ? PALETTE.moonGlow : ringColor;
          petalPath(radius, width + 10, start, end);
          context.fill();
          // The key petal carries a small star at its middle.
          const mid = ring.angle + segment / 2;
          const starX = WHEEL.x + Math.cos(mid) * radius;
          const starY = WHEEL.y + Math.sin(mid) * radius;
          context.fillStyle = PALETTE.moon;
          context.beginPath();
          context.arc(starX, starY, ring.locked ? 9 : 6, 0, TWO_PI);
          context.fill();
        } else {
          context.fillStyle = ring.locked ? ringColor : PALETTE.petalDim;
          context.globalAlpha = ring.locked ? 0.95 : 0.55;
          petalPath(radius, width, start, end);
          context.fill();
          context.globalAlpha = 1;
        }
      }
      // A thin guide circle under the petals, brighter on the selected ring.
      context.strokeStyle = ring.index === selected ? 'rgba(232, 228, 212, 0.5)' : 'rgba(232, 228, 212, 0.16)';
      context.lineWidth = ring.index === selected ? 2 : 1;
      context.beginPath();
      context.arc(WHEEL.x, WHEEL.y, radius, 0, TWO_PI);
      context.stroke();
      // A settled ring rests: a soft halo marks it done.
      if (ring.locked) {
        context.strokeStyle = 'rgba(245, 237, 208, 0.35)';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(WHEEL.x, WHEEL.y, radius + width / 2 + 8, 0, TWO_PI);
        context.stroke();
      }
    }
  }

  function drawHud(state, selected) {
    const phase = PHASE_NAMES[Math.min(state.locks, 2)];
    const locked = state.locks === 3 ? 'The wheel is still.' : `${phase} — ${state.locks} of 3 rings settled`;
    text(locked, FIELD.width / 2, 690, 20, PALETTE.muted, 'center');
    const ringName = ['Dusk', 'Night', 'Deep night'][selected];
    text(`Drag a ring to turn it · ← → nudge the ${ringName} ring · 1 2 3 choose a ring · M sound`, FIELD.width / 2, 34, 18, PALETTE.muted, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34 + 84;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16, 20, 44, 0.82)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = 'rgba(232, 228, 212, 0.25)';
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 78, 52, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 138 + index * 34, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 22, PALETTE.moonGlow, 'center');
  }

  function drawBreath(state, now) {
    const breath = state.breath;
    const phaseLength = breath.phase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
    const progress = Math.min(1, breath.t / phaseLength);
    // Ease in and out so the circle never hurries: slow at both ends of the breath.
    const eased = breath.phase === 'in'
      ? 0.5 - 0.5 * Math.cos(Math.PI * progress)
      : 0.5 + 0.5 * Math.cos(Math.PI * progress);
    const radius = lerp(64, 168, eased);
    const glow = context.createRadialGradient(WHEEL.x, WHEEL.y, 10, WHEEL.x, WHEEL.y, radius + 60);
    glow.addColorStop(0, 'rgba(201, 212, 242, 0.20)');
    glow.addColorStop(1, 'rgba(201, 212, 242, 0)');
    context.fillStyle = glow;
    context.fillRect(WHEEL.x - radius - 60, WHEEL.y - radius - 60, (radius + 60) * 2, (radius + 60) * 2);
    context.fillStyle = 'rgba(201, 212, 242, 0.28)';
    context.beginPath();
    context.arc(WHEEL.x, WHEEL.y, radius, 0, TWO_PI);
    context.fill();
    context.strokeStyle = 'rgba(232, 228, 212, 0.6)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(WHEEL.x, WHEEL.y, radius, 0, TWO_PI);
    context.stroke();
    const word = breath.phase === 'in' ? 'breathe in…' : 'breathe out…';
    // The word sits inside the circle, at the wheel's still centre, so it never
    // collides with the petals — and it is drawn after the dim veil, so the cue
    // glows through the dark instead of sinking into it.
    text(word, WHEEL.x, WHEEL.y, 30, PALETTE.breath, 'center', 'middle');
    const count = `breath ${Math.min(breath.breath + 1, BREATH.count)} of ${BREATH.count}`;
    text(count, FIELD.width / 2, WHEEL.y + 230, 19, PALETTE.muted, 'center');
    void now;
  }

  /** Paint one frame: the sky, the wheel, then the screen's own layer, then the dim veil.
   * The breathing cue is painted after the veil, so it glows through the dark. */
  function draw(state, screen, selected, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state, now);
    drawMoon();
    drawWheel(state, selected);
    if (screen === SCREEN_TITLE) {
      drawPanel('Lullock', [
        'One slow wheel, three rings, and the room going dark.',
        'Turn each ring until its star meets the moonbeam.',
        'No score, no timer, nothing to win — just the turning.',
      ], 'Click, or press Space, to begin');
    } else if (screen === SCREEN_PLAY) {
      drawHud(state, selected);
    } else if (screen === SCREEN_GOODNIGHT) {
      drawPanel('Good night.', [
        'The wheel is still, the room is dark, the sound has gone quiet.',
        'Sleep well — the wheel will be here tomorrow.',
      ], 'Click, or press Space, to begin again');
    }
    // The dimming veil: the whole scene darkens together as the session goes on.
    if (state.dim > 0) {
      context.fillStyle = `rgba(4, 6, 16, ${state.dim.toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_BREATHE) drawBreath(state, now);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
