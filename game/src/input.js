// Keyboard for both players on one keyboard, plus mouse clicks on the title and
// end screens. Held keys are a live set; pressed keys are a per-frame queue the
// world consumes, so a tap is never lost between frames.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

/** Per-player control scheme: move keys, jump, block, and the three attacks. */
export const SCHEMES = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
];

export function createInput(canvas) {
  const held = new Set();
  const pressed = [];
  let clicked = false;
  let clickX = 0;
  let clickY = 0;

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.push(event.code);
    held.add(event.code);
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    clickX = ((event.clientX - rect.left) / rect.width) * 1280;
    clickY = ((event.clientY - rect.top) / rect.height) * 720;
    clicked = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** Held direction for a player: -1, 0 or 1. */
    direction(index) {
      const s = SCHEMES[index];
      const left = held.has(s.left) ? 1 : 0;
      const right = held.has(s.right) ? 1 : 0;
      return right - left;
    },
    blocking(index) {
      return held.has(SCHEMES[index].block);
    },
    /** Keys pressed since the last call, as a fresh array. */
    takePressed() {
      const out = pressed.splice(0, pressed.length);
      return out;
    },
    /** Was this key pressed since the last call, for a player? */
    pressedFor(index, action) {
      return pressed.includes(SCHEMES[index][action]);
    },
    /** Global actions (confirm / pause / restart / mute) pressed since last call.
     * Only the global keys are consumed; the fighters' keys stay queued for the
     * world to read, so a tap is never eaten by the menu handling. */
    takeActions() {
      let actions = 0;
      const global = new Set(['Enter', 'Space', 'KeyP', 'Escape', 'KeyR', 'KeyM']);
      const rest = [];
      for (const code of pressed) {
        if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
        else if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
        else if (code === 'KeyR') actions |= ACTION_RESTART;
        else if (code === 'KeyM') actions |= ACTION_MUTE;
        else if (!global.has(code)) rest.push(code);
      }
      pressed.length = 0;
      pressed.push(...rest);
      return actions;
    },
    /** A mouse click since the last call, in logical 1280x720 coordinates. */
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    /** True while the key is held (used by the demo autopilot's jump checks). */
    isHeld(code) {
      return held.has(code);
    },
    /** Feed a synthetic key press (used by the screenshot stager and tests). */
    inject(code) {
      pressed.push(code);
      held.add(code);
    },
    release(code) {
      held.delete(code);
    },
  };
}
