// Keyboard + gamepad + touch input, normalised into action ids from keybinds.js.
import { actionFor, eventKey } from './keybinds.js';

const PAD_MAP = { 0: 'f', 1: ' ', 2: 'q', 3: 'r', 4: '1', 5: 'e', 9: 'escape', 8: 'm', 12: 'k', 13: 'i', 14: 'c', 15: 'j' };

export class Input {
  constructor(getKeys) {
    this.getKeys = getKeys;
    this.held = new Set();
    this.touchActions = new Set();
    this.padActions = new Set();
    this.listeners = [];
    this.stick = { x: 0, y: 0 }; // analog move from gamepad or touch
    this.capture = null; // when set, the next key press is delivered here (rebinding)
    this.padPrev = null;

    addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable) return;
      const key = eventKey(e);
      if (this.capture) {
        e.preventDefault();
        const cb = this.capture;
        this.capture = null;
        cb(key);
        return;
      }
      // Space/Enter on a focused button should activate the button, not the game.
      if ((key === ' ' || key === 'enter') && t instanceof HTMLButtonElement) return;
      const action = actionFor(this.getKeys(), key);
      if (!action) return;
      if (action === ' ' || action.startsWith('arrow') || action === 'tab') e.preventDefault();
      if (!e.repeat) this.emit(action);
      this.held.add(action);
    });
    addEventListener('keyup', (e) => {
      const action = actionFor(this.getKeys(), eventKey(e));
      if (action) this.held.delete(action);
    });
    addEventListener('blur', () => this.held.clear());
  }

  on(fn) {
    this.listeners.push(fn);
  }

  emit(action) {
    for (const fn of this.listeners) fn(action);
  }

  isDown(action) {
    return this.held.has(action) || this.touchActions.has(action) || this.padActions.has(action);
  }

  // Movement vector from WASD/arrows, gamepad stick or touch stick, clamped to length 1.
  move() {
    let x = 0, y = 0;
    if (this.isDown('a') || this.isDown('arrowleft')) x -= 1;
    if (this.isDown('d') || this.isDown('arrowright')) x += 1;
    if (this.isDown('w') || this.isDown('arrowup')) y -= 1;
    if (this.isDown('s') || this.isDown('arrowdown')) y += 1;
    x += this.stick.x;
    y += this.stick.y;
    const l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }

  // Poll the first connected gamepad once per frame.
  pollGamepad() {
    const pad = navigator.getGamepads?.()?.[0];
    if (!pad) {
      if (this.padPrev) {
        this.padActions.clear();
        this.padPrev = null;
        if (!this.touchStick) this.stick.x = this.stick.y = 0;
      }
      return;
    }
    const dz = (v) => (Math.abs(v) < 0.2 ? 0 : v);
    if (!this.touchStick) {
      this.stick.x = dz(pad.axes[0] || 0);
      this.stick.y = dz(pad.axes[1] || 0);
    }
    const prev = this.padPrev || {};
    const now = {};
    for (const [i, action] of Object.entries(PAD_MAP)) {
      const down = !!pad.buttons[i]?.pressed;
      now[i] = down;
      if (down) this.padActions.add(action);
      else this.padActions.delete(action);
      if (down && !prev[i]) this.emit(action);
    }
    this.padPrev = now;
  }

  // Called by on-screen touch controls.
  tap(action, down) {
    if (down) {
      this.touchActions.add(action);
      this.emit(action);
    } else this.touchActions.delete(action);
  }
}
