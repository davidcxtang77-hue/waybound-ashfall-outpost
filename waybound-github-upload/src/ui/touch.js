// On-screen touch controls: virtual stick (left half) and action buttons, shown on coarse pointers.
import { el, button } from './dom.js';

export class Touch {
  constructor(game, root) {
    this.game = game;
    this.enabled = matchMedia('(pointer: coarse)').matches;
    if (!this.enabled) return;
    const pad = (this.pad = el('div', 'touchPad'));
    const stick = el('div', 'touchStick', '<i></i>');
    pad.append(stick);
    const knob = stick.firstChild;
    let id = null, ox = 0, oy = 0;
    const input = game.input;
    pad.addEventListener('pointerdown', (e) => {
      id = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      stick.style.left = ox + 'px';
      stick.style.top = oy + 'px';
      stick.classList.add('on');
      input.touchStick = true;
      pad.setPointerCapture(id);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      let dx = (e.clientX - ox) / 48, dy = (e.clientY - oy) / 48;
      const l = Math.hypot(dx, dy);
      if (l > 1) (dx /= l), (dy /= l);
      input.stick.x = dx;
      input.stick.y = dy;
      knob.style.transform = `translate(${dx * 30}px,${dy * 30}px)`;
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      input.stick.x = input.stick.y = 0;
      input.touchStick = false;
      stick.classList.remove('on');
      knob.style.transform = '';
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    const acts = el('div', 'touchActions');
    for (const [a, label] of [['f', 'F'], ['q', 'Q'], ['r', 'R'], [' ', '⤳'], ['1', '+'], ['e', 'E']]) {
      const b = button('touchBtn', label);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        input.tap(a, true);
      });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => input.tap(a, false));
      acts.append(b);
    }
    root.append(pad, acts);
  }
}
