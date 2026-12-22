// In-game DOM interface: identity, objective, navigation + minimap, world tags, belt with orbs and
// action sockets, floating combat text, toasts, boss bar, prompts. Panels live in panels.js.
import { el, button, esc } from './dom.js';
import { icon } from '../art/icons.js';
import { HEROES, SKILL_LEVELS } from '../data/heroes.js';
import { keyLabel, moveLabel } from '../core/keybinds.js';
import { drawOrb } from './orbs.js';
import { drawBust } from '../art/portraits.js';
import { statPoints, skillPoints, xpToNext } from '../sim/hero.js';
import { Panels } from './panels.js';
import { TACTICS } from '../data/regions.js';
import { TIER_COLORS } from '../data/items.js';
import { dist } from '../core/math.js';
import { Touch } from './touch.js';

const BIG = ['zone', 'seal', 'level', 'death', 'learn'];
const MANA_COLOR = ['#3a7ad8', '#e8902a', '#3aa8d8'];
const SLOT_KEYS = ['f', 'q', 'r', ' ', '1', 'x'];

export class UI {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('interface');
    this.panels = new Panels(game, this);
    this.modal = null;
    this.dirty = true;
    this.flashT = [0, 0, 0, 0, 0, 0];
    this.tagEls = new Map();
    this.labelEls = new Map();
    this.scale = 1;
  }

  // ---------------------------------------------------------------------------------------
  enterGame() {
    const r = this.root;
    r.innerHTML = '';
    r.hidden = false;
    document.getElementById('world').hidden = false;
    this.labels = el('div', 'combatLabels');
    this.tags = el('div', 'tags');
    r.append(this.labels, this.tags);
    const hero = el('div');
    hero.id = 'hero';
    this.bust = el('canvas', 'bust');
    this.bust.width = this.bust.height = 48;
    const id = el('span', 'identity');
    this.lvl = el('b', 'level');
    const names = el('span', 'names');
    this.nameEl = el('strong');
    this.classEl = el('span');
    this.classEl.id = 'className';
    names.append(this.nameEl, this.classEl);
    this.xpBar = el('i', 'xpBar', '<i></i>');
    id.append(this.bust, this.lvl, names, this.xpBar);
    hero.append(id);
    this.quest = el('div');
    this.quest.id = 'quest';
    const nav = el('div');
    nav.id = 'navigation';
    const btns = el('div', 'navButtons');
    btns.append(
      button('action tool', `<img class="icon" src="${icon('menu')}" alt="">`, () => this.open('menu'), { 'aria-label': 'Menu (Esc)' }),
      button('action tool', `<img class="icon" src="${icon('map')}" alt="">`, () => this.open('map'), { 'aria-label': 'Map (M)' }),
    );
    this.minimap = el('canvas', 'minimap');
    this.minimap.width = 128;
    this.minimap.height = 128;
    this.clockEl = el('span', 'clock');
    nav.append(btns, this.minimap, this.clockEl);
    this.boss = el('div', 'bossBar', '<span></span><i><i></i></i>');
    this.boss.hidden = true;
    this.herald = el('div');
    this.herald.id = 'herald';
    this.notice = el('div');
    this.notice.id = 'notice';
    r.append(hero, this.quest, nav, this.boss, this.herald, this.notice);
    // bottom bar
    const bar = el('div');
    bar.id = 'bar';
    this.lifeOrb = this.orb('blood');
    this.manaOrb = this.orb('spirit');
    const casting = el('div', 'casting');
    const belt = el('div');
    belt.id = 'belt';
    const left = el('div');
    left.id = 'leftItems';
    const right = el('div');
    right.id = 'rightItems';
    this.jBtn = this.tool('journal', 'j', 'journal');
    this.cBtn = this.tool('character', 'c', 'character');
    this.kBtn = this.tool('skills', 'k', 'skills');
    this.iBtn = this.tool('bag', 'i', 'inventory');
    this.statBadge = el('span', 'points');
    this.skillBadge = el('span', 'points');
    left.append(this.statBadge, this.jBtn, this.cBtn);
    right.append(this.kBtn, this.iBtn, this.skillBadge);
    const skills = el('div');
    skills.id = 'skills';
    this.actions = SLOT_KEYS.map((key, i) => {
      const b = button('action', '', () => this.press(i));
      const img = el('img', 'icon');
      img.alt = '';
      const cd = el('canvas', 'recast');
      cd.width = cd.height = 32;
      const lock = el('span', 'lockMark');
      const count = el('b', 'count');
      const kbd = el('kbd');
      b.append(img, cd, lock, count, kbd);
      skills.append(b);
      return { b, img, cd, kbd, lock, count, key, state: '' };
    });
    belt.append(left, skills, right);
    casting.append(belt);
    bar.append(this.lifeOrb.root, casting, this.manaOrb.root);
    this.hint = el('div');
    this.hint.id = 'hint';
    this.prompt = el('div', 'prompt');
    this.panelHost = el('div', 'panelHost');
    r.append(bar, this.hint, this.prompt, this.panelHost);
    this.touch = new Touch(this.game, r);
    this.layout();
    this.refreshStatic();
  }

  leaveGame() {
    this.root.innerHTML = '';
    this.root.hidden = true;
    this.tagEls.clear();
    this.labelEls.clear();
    document.getElementById('world').hidden = true;
    this.game.lobby.show();
  }

  orb(kind) {
    const root = el('div', 'orb ' + kind);
    const c = el('canvas');
    c.width = 128;
    c.height = 96;
    const t = el('span');
    root.append(c, t);
    return { root, c, t, kind };
  }

  tool(ic, key, panel) {
    const b = button('action tool', `<img class="icon" src="${icon(ic)}" alt=""><kbd></kbd>`, () => this.open(panel));
    b.dataset.key = key;
    return b;
  }

  press(i) {
    const s = this.game.skills;
    if (this.modal) return;
    if (i < 3) s.use(i);
    else if (i === 3) s.dodge();
    else if (i === 4) s.potion();
    else s.tactic();
  }

  flash(i) {
    this.flashT[i] = 0.15;
  }

  // UI zoom: reference lays out a 1707x960 CSS box at 1920x1080.
  layout() {
    const u = this.game.settings.uiSize;
    const base = Math.max(0.7, Math.min(1.3, Math.min(innerWidth / 1707, innerHeight / 960)));
    this.scale = base * (u === 0 ? 0.85 : u === 2 ? 1.2 : 1);
    document.documentElement.style.setProperty('--ui-scale', this.scale.toFixed(3));
    document.documentElement.classList.toggle('smoothFont', !!this.game.settings.smoothFont);
  }

  refreshStatic() {
    const g = this.game, h = g.hero, def = HEROES[h.hue], keys = g.settings.keys;
    this.nameEl.textContent = h.name;
    this.classEl.textContent = def.role;
    this.root.style.setProperty('--hero-light', def.theme);
    const icons = [def.skills[0][1], def.skills[1][1], def.skills[2][1], h.hue === 1 ? 'jetpack' : 'dodge', 'bacta', h.tactic ? TACTICS[h.tactic].icon : 'lock'];
    this.actions.forEach((a, i) => {
      a.img.src = icon(icons[i]);
      a.kbd.textContent = keyLabel(keys, a.key);
      const label = i < 3 ? def.skills[i][0] : ['Dodge', 'Tonic', h.tactic ? TACTICS[h.tactic].name : 'Commander tactic'][i - 3];
      a.b.setAttribute('aria-label', `${label} (${a.kbd.textContent})`);
      a.b.title = i < 3 ? `${def.skills[i][0]} — ${def.skills[i][2]}` : label;
      a.state = '';
    });
    this.actions[5].b.hidden = !h.tactics.length;
    for (const b of [this.jBtn, this.cBtn, this.kBtn, this.iBtn]) b.querySelector('kbd').textContent = keyLabel(keys, b.dataset.key);
    this.dirty = true;
  }

  sceneChanged() {
    this.close(true);
    for (const e of this.tagEls.values()) e.remove();
    this.tagEls.clear();
    for (const e of this.labelEls.values()) e.remove();
    this.labelEls.clear();
    this.herald.replaceChildren();
    this.notice.replaceChildren();
    this.refreshStatic();
  }

  say(text, opts = {}) {
    if (!this.herald) return;
    const big = BIG.includes(opts.kind);
    const box = big ? this.herald : this.notice;
    const m = el('div', 'msg ' + (opts.kind || ''), esc(text));
    if (opts.tier !== undefined) m.style.color = TIER_COLORS[opts.tier];
    box.append(m);
    while (box.children.length > (big ? 2 : 4)) box.firstChild.remove();
    setTimeout(() => m.classList.add('fade'), big ? 2600 : 2000);
    setTimeout(() => m.remove(), big ? 3400 : 2600);
  }

  // ---- panels ------------------------------------------------------------------------------
  open(name) {
    if (this.modal === name) return this.close();
    this.close(true);
    const node = this.panels.build(name);
    if (!node) return;
    this.modal = name;
    this.panelHost.append(node);
    this.panelHost.classList.add('open');
    this.game.paused = this.panels.pauses(name);
    this.game.audio.play('open');
    node.querySelector('article')?.focus({ preventScroll: true });
  }

  close(silent) {
    if (!this.modal) return;
    this.panels.closing(this.modal);
    this.modal = null;
    this.panelHost.replaceChildren();
    this.panelHost.classList.remove('open');
    this.game.paused = false;
    this.game.input.capture = null;
    if (!silent) this.game.audio.play('close');
    this.dirty = true;
  }

  refreshPanel() {
    if (!this.modal) return;
    const old = this.panelHost.querySelector('article');
    const scroll = old?.scrollTop || 0;
    this.panels.closing(this.modal, true);
    this.panelHost.replaceChildren();
    const node = this.panels.build(this.modal);
    if (!node) return this.close(true);
    this.panelHost.append(node);
    const a = node.querySelector('article');
    if (a) a.scrollTop = scroll;
  }

  handleKey(a) {
    if (this.game.input.capture) return true;
    if (this.panels.handleKey(this.modal, a)) return true;
    const map = { i: 'inventory', k: 'skills', c: 'character', j: 'journal', m: 'map', p: 'companions', n: 'bestiary', h: 'controls' };
    if (a === 'escape') {
      if (this.modal) this.close();
      else this.open('menu');
      return true;
    }
    if (map[a]) {
      this.open(map[a]);
      return true;
    }
    if (a === 'v') {
      const s = this.game.settings;
      s.muted = !s.muted;
      this.game.saveSettings();
      this.say(s.muted ? 'Sound off' : 'Sound on');
      return true;
    }
    return !!this.modal;
  }

  // ---- per-frame ---------------------------------------------------------------------------
  frame() {
    const g = this.game, w = g.world, h = g.hero, st = g.stats, p = w.player, t = w.time;
    drawOrb(this.lifeOrb.c, p.hp / st.vitality, t, '#c0283a', 'blood');
    drawOrb(this.manaOrb.c, p.mana / st.focus, t + 1, MANA_COLOR[h.hue], 'spirit');
    this.lifeOrb.t.innerHTML = `${Math.ceil(p.hp)}<span class="digits">/${st.vitality}</span>`;
    this.manaOrb.t.innerHTML = `${Math.floor(p.mana)}<span class="digits">/${st.focus}</span>`;
    this.lifeOrb.root.classList.toggle('critical', p.hp < st.vitality * 0.25);
    drawBust(this.bust, h.hue, t);
    const kp = skillPoints(h), sp = statPoints(h);
    this.actions.forEach((a, i) => {
      let lockText = '';
      if ((i === 1 || i === 2) && h.level < SKILL_LEVELS[i]) lockText = 'Lv ' + SKILL_LEVELS[i];
      else if ((i === 1 || i === 2) && h.ranks[i] < 1) lockText = 'Learn';
      const learnable = lockText === 'Learn' && kp > 0;
      const state = lockText + learnable;
      if (a.state !== state) {
        a.state = state;
        a.b.classList.toggle('locked', !!lockText);
        a.b.classList.toggle('learnable', learnable);
        a.lock.innerHTML = lockText ? `${lockText}<img class="icon skillLock" src="${icon('lock')}" alt="">` : '';
      }
      const frac = i < 5 ? p.cds[i] / st.cooldowns[i] : 1 - h.tacticCharge;
      this.flashT[i] = Math.max(0, this.flashT[i] - 1 / 60);
      drawSweep(a.cd, lockText ? 0 : frac, i < 3 && !lockText && p.mana < st.cost[i], this.flashT[i]);
      if (i === 4) {
        if (a.count.textContent !== String(h.potions)) {
          a.count.textContent = h.potions;
          a.img.src = icon(h.potions ? 'bacta' : 'bactaEmpty');
        }
      }
      if (i === 5) a.b.classList.toggle('charged', h.tacticCharge >= 1);
    });
    this.statBadge.textContent = sp ? `Stats +${sp}` : '';
    this.skillBadge.textContent = kp ? `Skills +${kp}` : '';
    this.cBtn.classList.toggle('unspent', !!sp);
    this.kBtn.classList.toggle('unspent', !!kp);
    this.lvl.textContent = h.level;
    this.xpBar.firstChild.style.width = Math.min(100, (100 * h.xp) / xpToNext(h.level)).toFixed(1) + '%';
    if (this.dirty || (this.questT = (this.questT ?? 0) - 1 / 60) <= 0) {
      this.questT = 0.5;
      this.dirty = false;
      const html = this.objective();
      if (html !== this.quest._html) this.quest.innerHTML = this.quest._html = html;
      const clock = g.scene === 'town' ? g.ambience.phase : `Depth ${w.level.depth}`;
      if (this.clockEl.textContent !== clock) this.clockEl.textContent = clock;
    }
    this.updateTags();
    this.updateLabels();
    this.updateBoss();
    this.updatePrompt();
    if ((this.mmT = ((this.mmT || 0) + 1) % 6) === 0) this.drawMinimap();
    if (this.modal) this.panels.tick(this.modal, 1 / 60);
  }

  objective() {
    const g = this.game, h = g.hero, w = g.world;
    const bounty = h.bounty ? (h.bounty.done ? `<small class="claim">Bounty ready · Claim in Journal (J)</small>` : `<small class="bounty">${esc(h.bounty.title)} ${h.bounty.progress}/${h.bounty.count}</small>`) : '';
    if (g.scene === 'town') {
      const next = h.relays.findIndex((x) => !x);
      return `<strong>Ruun's Rest</strong><span>${next < 0 ? 'All relays destroyed · Descend deeper' : 'Enter the Cinder Gate'}</span>${bounty}`;
    }
    const reg = w.level.region;
    const zone = `<strong>${esc(reg.title)} · Depth ${w.level.depth}</strong>`;
    if (w.bossDown) return `${zone}<span>Descend through the gate</span>${bounty}`;
    const left = w.enemies.filter((e) => !e.dead && !e.dummy).length;
    return `${zone}<span>Defeat ${esc(reg.boss)}</span><small>${left} troopers remain</small>${bounty}`;
  }

  // Convert world → CSS px inside the zoomed #interface.
  pos(x, y) {
    const c = this.game.toCSS(x, y);
    return { x: c.x / this.scale, y: c.y / this.scale };
  }

  updateTags() {
    const g = this.game, w = g.world;
    const seen = new Set();
    const near = this.modal ? null : w.nearTarget(28);
    for (const t of w.targets) {
      if (t.kind === 'urn' || ((t.kind === 'chest' || t.kind === 'shrine') && t.used)) continue;
      if (w.level.kind === 'dungeon') {
        const i = w.grid.at(t.x, t.y);
        if (!w.grid.seen[i] || dist(t, w.player) > 140) continue;
      }
      const key = t.id;
      seen.add(key);
      let e = this.tagEls.get(key);
      if (!e) {
        e = button('tag ' + t.kind, esc(t.name), () => (dist(t, w.player) < 32 ? g.useTarget(t) : g.walkTo(t)));
        this.tags.append(e);
        this.tagEls.set(key, e);
      }
      const off = { gate: 44, npc: 33, stone: 30, stash: 22, chest: 16, shrine: 24, pier: 6, yard: 8 }[t.kind] ?? 16;
      const p = this.pos(t.x, t.y - off);
      e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`;
      e.classList.toggle('near', near === t);
      if (t.kind === 'gate') e.classList.toggle('sealed', w.level.kind === 'dungeon' && !t.open);
    }
    for (const [k, e] of this.tagEls) if (!seen.has(k)) (e.remove(), this.tagEls.delete(k));
  }

  updateLabels() {
    const w = this.game.world;
    const live = new Set(w.labels);
    for (const l of w.labels) {
      let e = this.labelEls.get(l);
      if (!e) {
        e = el('span', l.kind, esc(l.text));
        e.style.color = l.color;
        e.style.fontSize = l.big ? '1.5em' : '1.1em';
        this.labels.append(e);
        this.labelEls.set(l, e);
      }
      const p = this.pos(l.x, l.y);
      const k = l.life / l.max;
      const pop = l.big && k > 0.8 ? 1 + (k - 0.8) * 2 : 1;
      e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%) scale(${pop.toFixed(2)})`;
      e.style.opacity = Math.min(1, k * 2.5).toFixed(2);
    }
    for (const [l, e] of this.labelEls) if (!live.has(l)) (e.remove(), this.labelEls.delete(l));
  }

  updateBoss() {
    const g = this.game, w = g.world;
    const locked = g.skills.locked;
    const target = w.enemies.find((e) => e.boss && !e.dead && e.awake) || (locked && !locked.dead && locked.elite ? locked : null);
    this.boss.hidden = !target;
    if (!target) return;
    const name = target.name + (target.mod ? ' · ' + target.mod : '');
    if (this.boss.firstChild.textContent !== name) this.boss.firstChild.textContent = name;
    this.boss.classList.toggle('elite', !target.boss);
    this.boss.querySelector('i i').style.width = ((100 * target.hp) / target.max).toFixed(1) + '%';
  }

  updatePrompt() {
    const g = this.game, w = g.world;
    const t = this.modal ? null : w.nearTarget(28);
    const k = keyLabel(g.settings.keys, 'e');
    let text = '';
    if (t) {
      const verb = { gate: g.scene === 'town' ? 'Enter' : t.open ? 'Descend' : 'Sealed ·', chest: 'Open', shrine: 'Use', pickup: 'Pick up', npc: 'Talk to', stash: 'Open', stone: 'Use', pier: 'Fish at', yard: 'Train at' }[t.kind] || 'Use';
      text = `<kbd>${k}</kbd> ${verb} ${esc(t.name)}`;
    }
    if (this.prompt._t !== text) this.prompt.innerHTML = this.prompt._t = text;
    const hint = g.scene === 'town' && !this.modal ? `${moveLabel(g.settings.keys)} Move · ${k} Interact` : '';
    if (this.hint._t !== hint) this.hint.textContent = this.hint._t = hint;
  }

  drawMinimap() {
    const g = this.game, w = g.world, grid = w.grid, town = w.level.kind === 'town';
    const ctx = this.minimap.getContext('2d');
    const S = 128, c = S / 2, R = c - 4;
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = town ? '#2a2118' : '#0e0c16';
    ctx.fillRect(0, 0, S, S);
    const k = Math.min((R * 2 - 8) / grid.w, (R * 2 - 8) / grid.h);
    const ox = c - (grid.w * k) / 2, oy = c - (grid.h * k) / 2;
    const tile = Math.max(1, Math.ceil(k));
    ctx.fillStyle = town ? '#7a6244' : w.level.region.stone[3];
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++) {
        const i = y * grid.w + x;
        if (grid.walk[i] && grid.seen[i]) ctx.fillRect(Math.round(ox + x * k), Math.round(oy + y * k), tile, tile);
      }
    if (town) {
      ctx.fillStyle = '#2a5a70';
      for (let x = -271; x < 275; x += 5) {
        if (x > 92 && x < 132) continue;
        const [a, b] = w.level.riverBand(x);
        ctx.fillRect(Math.round(ox + ((x - grid.ox) / grid.sx) * k), Math.round(oy + ((a - grid.oy) / grid.sy) * k), Math.max(1, tile), Math.max(1, Math.round(((b - a) / grid.sy) * k)));
      }
    }
    const dot = (x, y, col, s = 2) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(ox + ((x - grid.ox) / grid.sx) * k - s / 2), Math.round(oy + ((y - grid.oy) / grid.sy) * k - s / 2), s, s);
    };
    for (const t of w.targets) {
      if (!grid.seen[grid.at(t.x, t.y)]) continue;
      if (t.kind === 'gate') { dot(t.x, t.y, '#6fd8ff', 4); dot(t.x, t.y, '#e0fbff', 2); }
      else if (t.kind === 'chest' && !t.used) dot(t.x, t.y, '#ffd76a', 3);
      else if (t.kind === 'npc') dot(t.x, t.y, '#f0e2c4', 2);
    }
    for (const e of w.enemies) if (!e.dead && !e.dummy && grid.seen[grid.at(e.x, e.y)] && (g.scanner || e.boss || dist(e, w.player) < 160)) dot(e.x, e.y, e.boss ? '#ff4a3a' : '#d8462a', e.boss ? 3 : 1);
    dot(w.player.x, w.player.y, '#ffffff', 3);
    ctx.restore();
    // compass ticks and a north mark on the bezel
    ctx.strokeStyle = '#c89a58';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r0 = R - (i % 4 === 0 ? 6 : 3);
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      ctx.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe8b0';
    ctx.fillRect(c - 1, 1, 2, 4);
  }
}

function drawSweep(c, frac, noMana, flash) {
  const g = c.getContext('2d');
  g.clearRect(0, 0, 32, 32);
  if (noMana) {
    g.fillStyle = '#1a2a6a88';
    g.fillRect(0, 0, 32, 32);
  }
  if (frac > 0.001) {
    g.fillStyle = '#05040acc';
    g.beginPath();
    g.moveTo(16, 16);
    g.arc(16, 16, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    g.closePath();
    g.fill();
  }
  if (flash > 0) {
    g.fillStyle = `rgba(255,240,200,${Math.min(1, flash * 3)})`;
    g.fillRect(0, 0, 32, 32);
  }
}
