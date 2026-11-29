// Keyboard and pointer input. Held keys nudge the selected ring; one-shot presses (begin,
// begin again, mute) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. Dragging a ring turns it: the pointer's
// angle around the wheel is tracked and its change, each frame, is the turn.

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const SELECT = new Map([['Digit1', 0], ['Digit2', 1], ['Digit3', 2]]);

export function createInput(target, toField) {
  let left = false;
  let right = false;
  let actions = 0;
  let selected = 0;
  // The drag in progress: which ring, and the pointer's last angle around the wheel.
  let dragRing = -1;
  let dragAngle = 0;
  let dragDelta = 0;
  let pointerDown = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SELECT.has(event.code)) {
      selected = SELECT.get(event.code);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragRing = -1;
    pointerDown = false;
  });

  target.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    const point = toField(event.clientX, event.clientY);
    dragRing = -1;
    dragAngle = 0;
    dragDelta = 0;
    if (point) {
      dragRing = point.ring;
      dragAngle = point.angle;
      if (dragRing >= 0) selected = dragRing;
    }
    // A press anywhere is also a confirm (begin, begin again); the loop takes it only
    // on the screens where a confirm means something.
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (!pointerDown || dragRing < 0) return;
    const point = toField(event.clientX, event.clientY);
    if (!point) return;
    let delta = point.angle - dragAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dragAngle = point.angle;
    dragDelta += delta;
  });
  function endPointer() {
    pointerDown = false;
    dragRing = -1;
    dragDelta = 0;
  }
  target.addEventListener('pointerup', endPointer);
  target.addEventListener('pointercancel', endPointer);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    selected() {
      return selected;
    },
    /** The ring the pointer is holding right now, or -1. */
    heldRing() {
      return pointerDown ? dragRing : -1;
    },
    /** The radians the held ring turned since the last call, consumed once. */
    takeDrag() {
      const taken = dragDelta;
      dragDelta = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
