// Crystal assay: nine crystals, one is lighter. Two weighings on a balance, then one guess.
import { el, button } from './dom.js';

const FEE = 12;
const PLACES = ['Bench', 'Left', 'Right'];

export class Assay {
  constructor(game, host, feedback) {
    Object.assign(this, { game, feedback, state: 'ready', history: [], places: Array(9).fill(0) });
    this.status = el('p', 'lead', 'One of nine crystals is lighter. Find it in two weighings.');
    this.beam = el('div', 'assayBeam');
    this.rack = el('div', 'assayRack');
    this.gems = Array.from({ length: 9 }, (_, i) => button('assayGem', '', () => this.choose(i)));
    this.rack.append(...this.gems);
    this.results = el('ol', 'legend');
    this.control = button('lobbyPrimary', '', () => this.action());
    this.identify = button('', 'Identify crystal', () => this.toggleGuess());
    host.append(this.status, this.beam, this.rack, this.results, this.control, this.identify);
    this.render();
  }

  action() {
    const g = this.game;
    if (this.state === 'ready' || this.state === 'result') {
      if (g.hero.gold < FEE) {
        this.status.textContent = `You need ${FEE} credits for a sample tray.`;
        return g.audio.play('deny');
      }
      g.hero.gold -= FEE;
      this.fake = Math.floor(Math.random() * 9);
      this.places.fill(0);
      this.history = [];
      this.results.replaceChildren();
      this.state = 'weigh';
      this.status.textContent = 'Place the same number of crystals on each pan.';
    } else if (this.state === 'weigh') {
      const left = [], right = [];
      this.places.forEach((p, i) => (p === 1 ? left : p === 2 ? right : []).push(i));
      if (!left.length || left.length !== right.length) {
        this.status.textContent = 'Both pans need the same number of crystals.';
        return g.audio.play('deny');
      }
      const tilt = Number(right.includes(this.fake)) - Number(left.includes(this.fake));
      this.history.push(tilt);
      const verdict = tilt < 0 ? 'Left rises (lighter)' : tilt > 0 ? 'Right rises (lighter)' : 'Balanced';
      this.results.append(el('li', '', `[${left.map((i) => i + 1)}] vs [${right.map((i) => i + 1)}] · ${verdict}`));
      this.places.fill(0);
      this.state = this.history.length === 2 ? 'guess' : 'weigh';
      this.status.textContent = this.state === 'guess' ? `${verdict}. Select the lighter crystal.` : `${verdict}. One weighing left.`;
      g.audio.play('click');
    }
    this.render();
  }

  toggleGuess() {
    if (this.state === 'weigh') this.state = 'guess';
    else if (this.state === 'guess' && this.history.length < 2) this.state = 'weigh';
    this.render();
  }

  choose(i) {
    const g = this.game;
    if (this.state === 'weigh') {
      this.places[i] = (this.places[i] + 1) % 3;
      g.audio.play('click');
    } else if (this.state === 'guess') {
      const won = i === this.fake;
      this.state = 'result';
      if (won) g.hero.shards += 2;
      this.status.textContent = won ? 'Correct assay · +2 shards' : `Crystal ${this.fake + 1} was the lighter one.`;
      g.audio.play(won ? 'loot' : 'deny');
      this.feedback(this.status.textContent);
      g.save();
    }
    this.render();
  }

  render() {
    const active = this.state === 'weigh' || this.state === 'guess';
    this.rack.hidden = !active;
    this.control.hidden = this.state === 'guess';
    this.control.textContent = this.state === 'weigh' ? 'Weigh' : `New tray · ${FEE} credits`;
    this.identify.hidden = !active || this.history.length === 2;
    this.identify.textContent = this.state === 'guess' ? 'Back to weighing' : 'Identify crystal';
    this.beam.style.transform = `rotate(${-(this.history.at(-1) || 0) * 8}deg)`;
    this.gems.forEach((b, i) => {
      const p = this.places[i];
      b.textContent = `◆ ${i + 1}${this.state === 'weigh' && p ? ' · ' + PLACES[p] : ''}`;
      b.classList.toggle('chosen', this.state === 'weigh' && p !== 0);
    });
  }

  tick() {}
  stop() {
    this.state = 'closed';
  }
}
