// Character select / creation ("gate lobby"): animated vista with a framed sheet on the right.
import { el, button, esc } from './dom.js';
import { HEROES, LOBBY_ORDER, SKILL_LEVELS } from '../data/heroes.js';
import { drawMedallion } from '../art/portraits.js';
import { drawLogo, drawGem } from '../art/logo.js';
import { icon } from '../art/icons.js';
import { randomName } from '../data/names.js';
import { newHero } from '../sim/hero.js';
import { loadHeroes, deleteHero, exportHero, importHeroFile, upsertHero, storageAvailable, SLOTS } from '../core/save.js';
import { GateScene } from './gateScene.js';
import { regionFor } from '../data/regions.js';

const PREVIEW_SOUND = [['saber', 'cyclone', 'surge'], ['blaster', 'flame', 'birds'], ['push', 'hold', 'slam']];

export class Lobby {
  constructor(game, onStart) {
    this.game = game;
    this.onStart = onStart;
    this.hue = 0;
    this.name = '';
    this.playing = -1;
    this.root = null;
    this.raf = 0;
  }

  show() {
    this.mode = loadHeroes().length ? 'list' : 'create';
    this.root?.remove();
    const r = (this.root = el('main', 'gateLobby'));
    r.style.setProperty('--class-light', HEROES[this.hue].theme);
    const vista = el('div', 'vista');
    const scene = el('canvas', 'gateScene');
    scene.width = 640;
    scene.height = 360;
    vista.append(scene);
    this.gate = new GateScene(scene);
    const mark = el('h1', 'lobbyMark');
    this.logo = el('canvas');
    this.logo.width = 260;
    this.logo.height = 72;
    this.logo.setAttribute('aria-label', 'WAYBOUND');
    mark.append(this.logo, el('span', '', 'Ashfall Outpost'));
    this.gateName = el('div', 'gateName');
    this.snd = button('gateSound', '', () => {
      const s = this.game.settings;
      s.muted = !s.muted;
      this.game.saveSettings();
      this.game.audio.unlock();
      this.renderSound();
    });
    vista.append(mark, this.gateName, this.snd);
    const cradle = el('div', 'gateCradle');
    this.sheet = el('div', 'lobbySheet');
    cradle.append(this.sheet);
    r.append(vista, cradle);
    document.body.append(r);
    this.renderSound();
    this.renderName();
    this.render();
    cancelAnimationFrame(this.raf);
    const loop = (now) => {
      const t = now / 1000;
      this.gate.draw(t, this.hue);
      drawLogo(this.logo, t);
      for (const [i, c] of this.faces) drawMedallion(c, i, t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  hide() {
    cancelAnimationFrame(this.raf);
    this.root?.remove();
    this.root = null;
  }

  renderSound() {
    const m = this.game.settings.muted;
    this.snd.innerHTML = `<img class="icon" src="${icon(m ? 'mute' : 'sound')}" alt="">`;
    this.snd.setAttribute('aria-label', m ? 'Enable sound' : 'Mute sound');
  }

  renderName() {
    const h = HEROES[this.hue];
    this.gateName.innerHTML = `<strong>${h.name}</strong><span>${h.role}</span>`;
    this.root.style.setProperty('--class-light', h.theme);
  }

  setHue(h) {
    if (h === this.hue) return;
    this.hue = h;
    this.playing = -1;
    this.gate.preview(-1);
    this.renderName();
    this.game.audio.play('click');
  }

  sheetHead(title) {
    const s = this.sheet;
    s.innerHTML = '';
    this.faces = [];
    const gem = el('canvas', 'lobbyGem');
    gem.width = 140;
    gem.height = 18;
    gem.setAttribute('aria-hidden', 'true');
    drawGem(gem);
    s.append(gem, el('h2', '', title));
  }

  render() {
    if (this.mode === 'list') return this.renderList();
    this.sheetHead('Create character');
    const s = this.sheet;
    const body = el('div', 'lobbyBody');
    const picker = el('div', 'classPicker');
    for (const i of LOBBY_ORDER) {
      const b = button('lobbyClass', '', () => {
        this.setHue(i);
        this.render();
      }, { 'aria-pressed': String(i === this.hue) });
      const face = el('canvas', 'lobbyFace');
      face.width = face.height = 90;
      face.setAttribute('aria-hidden', 'true');
      this.faces.push([i, face]);
      b.append(face, el('span', '', HEROES[i].short));
      picker.append(b);
    }
    const def0 = HEROES[this.hue];
    const stats = el('div', 'lobbyStats');
    for (const [label, value] of [['Life', def0.hp], [def0.resource, def0.mana], ['Armor', def0.armor], ['Crit', def0.critical + '%']]) {
      stats.append(el('span', '', `<small>${esc(label)}</small><b>${esc(String(value))}</b>`));
    }
    body.append(picker, stats, el('p', 'lobbyNote classBlurb', esc(HEROES[this.hue].description)), el('div', 'lobbyRule', 'Preview skills'));
    const skills = el('div', 'firstSkills');
    const def = HEROES[this.hue];
    def.skills.forEach(([name, ic, detail], k) => {
      const lvl = SKILL_LEVELS[k];
      const desc = k === 0 ? 'Learned at level 1.' : `Learn at level ${lvl} for 1 skill point.`;
      const b = button('lobbySkill' + (this.playing === k ? ' playing' : ''), '', () => {
        this.playing = k;
        this.gate.preview(k);
        this.game.audio.unlock();
        this.game.audio.play(PREVIEW_SOUND[this.hue][k]);
        this.render();
      }, { 'aria-label': `Preview ${name}. ${desc}`, title: detail });
      b.innerHTML = `<span class="lobbySkillArt"><img class="icon" src="${icon(ic)}" alt=""><kbd>${['F', 'Q', 'R'][k]}</kbd></span><span>${esc(name)}</span><small class="${k ? 'lobbyAccess' : 'lobbyLearned'}">${k ? 'Lv ' + lvl : 'Learned'}</small>`;
      skills.append(b);
    });
    body.append(skills);
    if (this.playing >= 0) body.append(el('p', 'lobbyNote skillDetail', esc(def.skills[this.playing][2])));
    const lab = el('label', 'nameLabel', 'Name');
    lab.htmlFor = 'lobbyName';
    const entry = el('div', 'nameEntry');
    const input = el('input');
    Object.assign(input, { id: 'lobbyName', maxLength: 16, placeholder: 'Enter name', autocomplete: 'off', spellcheck: false, value: this.name });
    input.addEventListener('input', () => (this.name = input.value));
    input.addEventListener('keydown', (e) => e.key === 'Enter' && this.enter());
    const die = button('suggestName', `<img class="icon" src="${icon('die')}" alt="">`, () => {
      this.name = randomName(this.name);
      input.value = this.name;
      this.game.audio.play('click');
    }, { 'aria-label': 'Random name' });
    entry.append(input, die);
    body.append(lab, entry);
    s.append(body);
    this.warn = el('p', 'lobbyWarning');
    s.append(this.warn, button('lobbyPrimary', 'Enter world', () => this.enter()));
    const tools = el('div', 'lobbyTools');
    tools.append(button('lobbySecondary', 'Import', () => this.importFile()));
    if (loadHeroes().length) tools.append(button('lobbySecondary', 'Characters', () => ((this.mode = 'list'), this.render())));
    s.append(tools);
    if (!storageAvailable()) s.append(el('p', 'lobbyWarning', 'Browser storage unavailable · Play without saving'));
  }

  renderList() {
    this.sheetHead('Saved characters');
    const s = this.sheet;
    const list = el('div', 'characterList');
    const heroes = loadHeroes().sort((a, b) => (b.saved || 0) - (a.saved || 0));
    for (const h of heroes) {
      const row = el('div', 'lobbyRow');
      const play = button('heroPlay', '', () => this.play(h), { 'aria-label': `Play ${h.name}` });
      const face = el('canvas', 'lobbyFace');
      face.width = face.height = 90;
      this.faces.push([h.hue, face]);
      play.append(face, el('span', 'lobbyRowText', `<strong>${esc(h.name)}</strong><small>Level ${h.level} ${HEROES[h.hue].short} · Depth ${h.depth}</small><small class="subdued">${esc(regionFor(h.depth).title)}</small>`));
      const tools = el('span', 'rowTools');
      tools.append(
        button('rowTool', 'Export', () => exportHero(h)),
        button('rowTool discard', 'Delete', () => {
          if (!confirm(`Permanently delete ${h.name}?`)) return;
          deleteHero(h.id);
          if (!loadHeroes().length) this.mode = 'create';
          this.render();
        }),
      );
      row.append(play, tools);
      list.append(row);
    }
    s.append(list);
    if (heroes.length < SLOTS) s.append(button('lobbyPrimary', 'New character', () => ((this.mode = 'create'), this.render())));
    else s.append(el('p', 'lobbyNote', 'No empty slots'));
    const tools = el('div', 'lobbyTools');
    tools.append(button('lobbySecondary', 'Import', () => this.importFile()));
    s.append(tools);
  }

  enter() {
    const name = (this.name || '').trim() || randomName();
    if (storageAvailable() && loadHeroes().length >= SLOTS) {
      this.warn.textContent = 'No empty slots';
      return;
    }
    const hero = newHero(name.slice(0, 16), this.hue);
    upsertHero(hero);
    this.play(hero);
  }

  play(hero) {
    this.game.audio.unlock();
    this.hide();
    this.onStart(hero);
  }

  importFile() {
    const inp = el('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try {
        const hero = await importHeroFile(inp.files[0]);
        if (!upsertHero(hero)) throw new Error(loadHeroes().length >= SLOTS ? 'No empty slots' : 'Unable to save this character');
        this.mode = 'list';
        this.render();
      } catch (e) {
        alert(e.message || 'Invalid WAYBOUND hero');
      }
    };
    inp.click();
  }
}
