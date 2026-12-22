// Landing Pier fishing: cast, wait for the float to dip, reel in during the bite window.
import { el, button, esc } from './dom.js';
import { FISH, makeItem } from '../data/items.js';
import { HEROES } from '../data/heroes.js';

export class Fishing {
  constructor(game, host, feedback) {
    Object.assign(this, { game, feedback, state: 'idle', t: 0 });
    this.canvas = el('canvas', 'fishView');
    this.canvas.width = 160;
    this.canvas.height = 60;
    this.status = el('p', 'lead', 'Press Cast, then reel in when the float dips.');
    this.btn = button('lobbyPrimary', 'Cast a line', () => this.action());
    this.log = el('ul', 'fishRow');
    host.append(this.canvas, this.status, this.btn, this.log);
    this.renderLog();
    this.draw();
  }

  action() {
    const g = this.game;
    if (this.state === 'idle') {
      this.state = 'wait';
      this.t = 1.5 + Math.random() * 3;
      this.status.textContent = 'Wait for the float to dip…';
      this.btn.textContent = 'Reel in';
      g.audio.play('splash');
    } else if (this.state === 'wait') {
      this.state = 'idle';
      this.status.textContent = 'Too early — it slipped away.';
      this.btn.textContent = 'Cast a line';
    } else if (this.state === 'bite') this.catch();
  }

  catch() {
    const g = this.game, h = g.hero;
    let r = Math.random(), fish = FISH[0];
    for (const f of FISH) {
      if ((r -= f.weight) < 0) {
        fish = f;
        break;
      }
    }
    h.fish[fish.id] = (h.fish[fish.id] || 0) + 1;
    let reward = '';
    if (fish.reward === 'credits') (h.gold += fish.amount), (reward = `+${fish.amount} credits`);
    else if (fish.reward === 'potion') (h.potions = Math.min(h.potionMax + 3, h.potions + 1)), (reward = '+1 tonic');
    else if (fish.reward === 'shard') (h.shards += 1), (reward = '+1 shard');
    else if (fish.reward === 'ring') {
      const it = makeItem(Math.max(1, h.depthMax), (Math.random() * 2 ** 31) | 0, HEROES[h.hue].id, 2, 'ring');
      reward = g.addItem(it) ? it.name : 'bag full';
    }
    this.state = 'idle';
    this.status.textContent = `Caught a ${fish.name}! ${reward}`;
    this.btn.textContent = 'Cast a line';
    g.audio.play('loot');
    this.feedback(`${fish.name} · ${reward}`);
    this.renderLog();
    g.save();
  }

  renderLog() {
    const h = this.game.hero;
    this.log.innerHTML = FISH.map((f) => `<li style="color:${f.color}">${esc(f.name)} <b>${h.fish[f.id] || 0}</b></li>`).join('');
  }

  tick(dt) {
    this.time = (this.time || 0) + dt;
    if (this.state === 'wait' && (this.t -= dt) <= 0) {
      this.state = 'bite';
      this.t = 0.75;
      this.status.textContent = 'Bite! Reel in now!';
      this.game.audio.play('bite');
    } else if (this.state === 'bite' && (this.t -= dt) <= 0) {
      this.state = 'idle';
      this.status.textContent = 'It slipped away.';
      this.btn.textContent = 'Cast a line';
    }
    this.draw();
  }

  draw() {
    const g = this.canvas.getContext('2d');
    const t = this.time || 0;
    g.fillStyle = '#1d3c4e';
    g.fillRect(0, 0, 160, 60);
    g.fillStyle = '#2c566a';
    for (let i = 0; i < 12; i++) g.fillRect((i * 31 + t * 10) % 160, 10 + ((i * 17) % 44), 6, 1);
    if (this.state !== 'idle') {
      const dip = this.state === 'bite' ? 4 + Math.sin(t * 30) * 2 : Math.sin(t * 3);
      g.fillStyle = '#d8462a';
      g.fillRect(100, 28 + dip, 3, 3);
      g.fillStyle = '#f0e8d8';
      g.fillRect(100, 26 + dip, 3, 2);
      g.fillStyle = '#c8c0a8';
      for (let i = 0; i < 20; i++) g.fillRect(100 - i * 5, 26 + dip - i * 1.2, 1, 1);
    }
  }

  stop() {
    this.state = 'closed';
  }
}
