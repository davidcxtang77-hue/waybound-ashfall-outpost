// Cantina spotchka tap: hold to pour, stop inside the target band. Each order pays credits.
import { el, button } from './dom.js';

export class Cantina {
  constructor(game, host, feedback) {
    Object.assign(this, { game, feedback, fill: 0, pouring: false, state: 'ready' });
    this.newOrder();
    this.canvas = el('canvas', 'tapView');
    this.canvas.width = 40;
    this.canvas.height = 64;
    this.status = el('p', 'lead');
    this.btn = button('lobbyPrimary', 'Hold to pour');
    const down = (e) => {
      e.preventDefault();
      if (this.state === 'done') return this.reset();
      this.pouring = true;
    };
    const up = () => {
      if (this.pouring) this.serve();
      this.pouring = false;
    };
    this.btn.addEventListener('pointerdown', down);
    this.btn.addEventListener('pointerup', up);
    this.btn.addEventListener('pointerleave', up);
    host.append(el('div', 'lobbyRule', 'The spotchka tap'), this.canvas, this.status, this.btn);
    this.render();
  }

  newOrder() {
    this.lo = 0.45 + Math.random() * 0.35;
    this.hi = this.lo + 0.08 + Math.random() * 0.06;
  }

  reset() {
    this.fill = 0;
    this.state = 'ready';
    this.newOrder();
    this.render();
  }

  // E (interact) also works as the pour button: press to start, press again to stop.
  action() {
    if (this.state === 'done') return this.reset();
    if (this.pouring) {
      this.pouring = false;
      this.serve();
    } else this.pouring = true;
  }

  serve() {
    const g = this.game, h = g.hero;
    this.state = 'done';
    const ok = this.fill >= this.lo && this.fill <= this.hi;
    const pay = ok ? 8 + Math.floor(h.depthMax * 2) : 0;
    if (ok) {
      h.gold += pay;
      g.audio.play('coin');
      g.save();
    } else g.audio.play('deny');
    this.status.textContent = ok ? `Perfect pour! +${pay} credits` : this.fill > this.hi ? 'Overflowed! Try again.' : 'Too short. Try again.';
    this.btn.textContent = 'Serve another';
    this.feedback(this.status.textContent);
    this.render();
  }

  tick(dt) {
    if (this.pouring && this.state === 'ready') {
      this.fill += dt * 0.42;
      if (this.fill >= 1) {
        this.fill = 1;
        this.pouring = false;
        this.serve();
      }
      this.render();
    }
  }

  render() {
    const g = this.canvas.getContext('2d');
    g.clearRect(0, 0, 40, 64);
    g.fillStyle = '#2a3a44';
    g.fillRect(8, 4, 24, 56);
    g.fillStyle = '#0e1418';
    g.fillRect(10, 6, 20, 52);
    g.fillStyle = 'rgba(255,215,106,0.35)';
    g.fillRect(10, 58 - this.hi * 52, 20, (this.hi - this.lo) * 52);
    g.fillStyle = '#7fe0f0';
    g.fillRect(10, 58 - this.fill * 52, 20, this.fill * 52);
    g.fillStyle = '#d8f8ff';
    g.fillRect(10, 58 - this.fill * 52, 20, 1);
    if (this.state === 'ready') {
      this.status.textContent = 'Fill the glass to the gold band.';
      this.btn.textContent = this.pouring ? 'Pouring…' : 'Hold to pour';
    }
  }

  stop() {
    this.pouring = false;
    this.state = 'closed';
  }
}
