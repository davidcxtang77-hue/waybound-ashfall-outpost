// Game orchestrator: owns hero/save, world, camera, input, audio, UI; drives scene changes.
import { Camera, VIEW_HEIGHTS } from './core/camera.js';
import { Input } from './core/input.js';
import { makeCanvas } from './render/pixel.js';
import { renderWorld } from './render/worldView.js';
import { World } from './sim/world.js';
import { Skills } from './sim/skills.js';
import { derive, logEvent } from './sim/hero.js';
import { townLevel, dungeonLevel } from './scenes/levels.js';
import { upsertHero, saveSettings, loadSettings } from './core/save.js';
import { Audio } from './audio/synth.js';
import { rating, salvageValue, BAG_SIZE } from './data/items.js';
import { TrainingYard } from './sim/yard.js';
import { spawnCompanion } from './sim/companion.js';
import { dist } from './core/math.js';

export const DEFAULT_SETTINGS = {
  keys: {},
  muted: false,
  volume: { master: 0.8, music: 0.55, effects: 0.8, ambient: 0.5, ui: 0.7 },
  heartbeat: true,
  zoom: 1,
  smoothFont: false,
  uiSize: 1,
  shake: true,
  autoPotion: false,
  autoPotionAt: 0.3,
  autoPickup: true,
  autoEquip: false,
  autoSalvage: false,
  weather: 'cycle',
};

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.view = canvas.getContext('2d');
    this.buf = makeCanvas(640, 360);
    this.settings = loadSettings(DEFAULT_SETTINGS);
    this.camera = new Camera();
    this.input = new Input(() => this.settings.keys);
    this.audio = new Audio(this.settings);
    this.skills = new Skills(this);
    this.yard = new TrainingYard();
    this.hero = null;
    this.world = null;
    this.scene = 'lobby';
    this.paused = false;
    this.ambience = { darkness: 0, rain: false, phase: 'Noon' };
    this.clock = 60;
    this.hitStop = 0;
    this.input.on((a) => this.onAction(a));
    addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => document.hidden && this.save());
    this.resize();
  }

  attachUI(ui) {
    this.ui = ui;
  }

  // Integer upscale so ~480x270 world units are visible at 1080p on the Normal camera.
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    this.canvas.width = W;
    this.canvas.height = H;
    this.view.imageSmoothingEnabled = false;
    this.scale = Math.max(1, Math.round(H / (VIEW_HEIGHTS[this.settings.zoom] ?? 270)));
    this.buf.canvas.width = Math.ceil(W / this.scale);
    this.buf.canvas.height = Math.ceil(H / this.scale);
    this.buf.imageSmoothingEnabled = false;
    this.camera.resize(this.buf.canvas.width, this.buf.canvas.height);
    this.ui?.layout?.();
  }

  get stats() {
    return (this._stats ??= derive(this.hero));
  }

  refreshStats() {
    this._stats = derive(this.hero);
    if (this.world) {
      const p = this.world.player;
      p.hp = Math.min(p.hp, this._stats.vitality);
      p.mana = Math.min(p.mana, this._stats.focus);
    }
    if (this.ui) this.ui.dirty = true;
  }

  // ---- lifecycle -------------------------------------------------------------------------
  start(hero) {
    this.hero = hero;
    this._stats = null;
    this.audio.unlock();
    hero.potions = Math.min(hero.potions, hero.potionMax + 3);
    this.ui.enterGame();
    this.enterTown(true);
    logEvent(hero, `${hero.name} arrived at Ruun's Rest`);
    this.save();
  }

  enterTown(first = false) {
    this.skills.reset();
    this.scene = 'town';
    this.hero.buff = null;
    this._stats = null;
    this.world = new World(this, townLevel());
    const p = this.world.player;
    if (!first) (p.x = 53), (p.y = -36);
    this.camera.snap(p.x, p.y);
    this.audio.setScene('town');
    this.yard.reset();
    this.world.addEnemy('trooper', -433, 18, { dummy: true });
    this.ui.sceneChanged();
    this.ui.say("Ruun's Rest", { kind: 'zone' });
  }

  enterDungeon(depth) {
    const h = this.hero;
    const hp = this.scene === 'dungeon' ? this.world.player.hp : null;
    const mana = this.scene === 'dungeon' ? this.world.player.mana : null;
    this.skills.reset();
    h.depth = depth;
    h.floorSeed = (h.floorSeed || 1) + 1;
    this.scene = 'dungeon';
    const lv = dungeonLevel(depth, h.floorSeed);
    this.world = new World(this, lv);
    if (hp !== null) (this.world.player.hp = hp), (this.world.player.mana = mana);
    this.camera.snap(this.world.player.x, this.world.player.y);
    this.audio.setScene('dungeon');
    this.audio.play('gate');
    if (h.companion) spawnCompanion(this);
    this.ui.sceneChanged();
    this.ui.say(`${lv.region.title}  ·  Depth ${depth}`, { kind: 'zone' });
    this.save();
  }

  returnToTown() {
    if (this.scene !== 'dungeon') return;
    this.audio.play('gate');
    this.enterTown();
    this.save();
  }

  onDeath() {
    const h = this.hero;
    h.deaths++;
    logEvent(h, `Fell at depth ${h.depth}`);
    this.ui.say('You have fallen  ·  Gear and credits kept', { kind: 'death' });
    this.deathT = 2.6;
  }

  save() {
    if (!this.hero) return;
    if (!upsertHero(this.hero) && !this.warnedSave) {
      this.warnedSave = true;
      this.ui?.say('Unable to save · Browser storage unavailable', { kind: 'warn' });
    }
    saveSettings(this.settings);
  }

  saveSettings() {
    saveSettings(this.settings);
    this.audio.apply();
  }

  exitToLobby() {
    this.save();
    this.ui.close(true);
    this.hero = null;
    this.world = null;
    this.scene = 'lobby';
    this.audio.setScene('lobby');
    this.ui.leaveGame();
  }

  // Returns false if the bag is full.
  addItem(item) {
    const h = this.hero;
    const cur = h.gear[item.slot];
    if (this.settings.autoEquip && rating(item) > rating(cur) && (!cur || h.items.length < BAG_SIZE)) {
      h.gear[item.slot] = item;
      if (cur) h.items.unshift(cur);
      this.refreshStats();
      this.ui.say(`Equipped ${item.name}`, { kind: 'loot', tier: item.tier });
    } else if (this.settings.autoSalvage && item.tier === 0 && rating(item) <= rating(cur)) {
      h.shards += salvageValue(item);
      this.ui.say(`Salvaged ${item.name}`, { kind: 'loot' });
    } else {
      if (h.items.length >= BAG_SIZE) {
        if (!this.fullWarned || this.clock - this.fullWarned > 3) {
          this.fullWarned = this.clock;
          this.ui.say('Bag full · Sell extras from your bag (I)', { kind: 'warn' });
        }
        return false;
      }
      item.fresh = true;
      h.items.unshift(item);
      this.ui.say(`${item.name}  ·  Added to bag`, { kind: 'loot', tier: item.tier });
    }
    this.audio.play('loot');
    return true;
  }

  // ---- input -----------------------------------------------------------------------------
  onAction(a) {
    this.audio.unlock();
    if (this.scene === 'lobby' || !this.world) return;
    if (this.ui.handleKey(a)) return;
    if (this.paused || this.ui.modal) return;
    switch (a) {
      case 'f': this.skills.use(0); break;
      case 'q': this.skills.use(1); break;
      case 'r': this.skills.use(2); break;
      case ' ': this.skills.dodge(); break;
      case '1': this.skills.potion(); break;
      case 'x': this.skills.tactic(); break;
      case 'e': this.interact(); break;
      case 't':
        if (this.scene === 'dungeon') this.returnToTown();
        else this.ui.say('Already in town', { kind: 'warn' });
        break;
      case 'g':
        this.scanner = !this.scanner;
        this.ui.say(this.scanner ? 'Scanner on' : 'Scanner off');
        break;
      case 'tab': this.cycleTarget(); break;
    }
  }

  cycleTarget() {
    const w = this.world, p = w.player;
    const list = w.enemies.filter((e) => !e.dead && !e.dummy && dist(e, p) < 220 && w.grid.sight(p, e)).sort((a, b) => dist(a, p) - dist(b, p));
    if (!list.length) return (this.skills.locked = null);
    this.skills.locked = list[(list.indexOf(this.skills.locked) + 1) % list.length];
  }

  interact() {
    const t = this.world.nearTarget(28);
    if (t) this.useTarget(t);
  }

  useTarget(t) {
    const w = this.world;
    switch (t.kind) {
      case 'gate':
        if (this.scene === 'town') this.ui.open('gate');
        else if (t.open) this.enterDungeon(this.hero.depth + 1);
        else this.ui.say(`Defeat ${w.level.region.boss} to open the gate`, { kind: 'warn' });
        break;
      case 'chest': w.openChest(t); break;
      case 'shrine': w.useShrine(t); break;
      case 'pickup': w.collect(t.pickup); break;
      case 'npc': case 'stash': case 'stone': case 'pier': case 'yard':
        this.ui.open(t.id);
        break;
    }
  }

  // Click-to-move / click-to-attack on the world canvas.
  onPointer(e) {
    if (this.scene === 'lobby' || !this.world || this.ui.modal || this.paused) return;
    this.audio.unlock();
    const r = this.canvas.getBoundingClientRect();
    const wx = ((e.clientX - r.left) / r.width) * this.buf.canvas.width + this.camera.left;
    const wy = ((e.clientY - r.top) / r.height) * this.buf.canvas.height + this.camera.top;
    const w = this.world;
    const hit = w.enemies.find((en) => !en.dead && Math.abs(en.x - wx) < 8 && wy < en.y + 3 && wy > en.y - 24);
    if (hit) {
      this.skills.locked = hit;
      this.skills.use(0);
      return;
    }
    const tg = w.targets.find((t) => Math.abs(t.x - wx) < 14 && wy > t.y - 30 && wy < t.y + 6);
    if (tg && dist(tg, w.player) < 32) return this.useTarget(tg);
    const path = w.grid.path(w.player, { x: wx, y: wy });
    w.flowT = 0; // the path search reused the flow field
    w.player.path = path.length ? path : null;
    w.player.pathTarget = tg || null;
  }

  walkTo(t) {
    const w = this.world;
    const path = w.grid.path(w.player, t);
    w.flowT = 0;
    w.player.path = path.length ? path : null;
    w.player.pathTarget = t;
  }

  // ---- frame ---------------------------------------------------------------------------------
  update(dt) {
    this.input.pollGamepad();
    this.audio.tick(dt);
    this.clock += dt;
    if (!this.world || this.scene === 'lobby' || this.paused) return;
    const w = this.world, p = w.player;
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    // Hit-stop: freeze the world for a few frames on impact so blows land with weight.
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.camera.follow(p, dt, w.level.bounds);
      if (!this.settings.shake) this.camera.shake = 0;
      return;
    }
    if (this.deathT !== undefined && (this.deathT -= dt) <= 0) {
      this.deathT = undefined;
      this.enterTown();
      this.save();
      return;
    }
    this.updateAmbience();
    if (!p.dead && p.dodge <= 0 && !this.ui.modal) {
      let m = this.input.move();
      if (Math.hypot(m.x, m.y) > 0.1) p.path = null;
      else if (p.path?.length) {
        const wp = p.path[0], d = dist(wp, p);
        if (d < 3) {
          p.path.shift();
          if (!p.path.length) {
            p.path = null;
            const target = p.pathTarget;
            p.pathTarget = null;
            if (target && dist(target, p) < 34) {
              this.useTarget(target);
              if (this.world !== w) return;
            }
          }
        } else m = { x: (wp.x - p.x) / d, y: (wp.y - p.y) / d };
      }
      const busy = p.swing > 0.5 && this.hero.hue !== 1;
      const spd = this.stats.moveSpeed * (p.slow > 0 ? 0.6 : 1) * (p.chill > 0 ? 0.8 : 1) * (busy ? 0.45 : 1);
      if (Math.hypot(m.x, m.y) > 0.1) {
        const before = p.x + p.y;
        w.grid.slide(p, m.x * spd * dt, m.y * spd * dt, p.r);
        if (p.path && before === p.x + p.y) p.path = null; // stuck: give up the path
        if (p.swing <= 0 && p.cast <= 0 && Math.abs(m.x) > 0.1) p.face = m.x < 0 ? -1 : 1;
        p.walkT = (p.walkT + (dt * spd) / 22) % 1;
        p.walk = p.walkT;
      } else p.walk = -1;
    } else p.walk = -1;
    w.update(dt);
    if (this.settings.heartbeat && !p.dead && p.hp < this.stats.vitality * 0.25) {
      if ((this.beatT = (this.beatT || 0) - dt) <= 0) {
        this.beatT = 1.1;
        this.audio.play('heartbeat');
      }
    }
    if (!this.settings.shake) this.camera.shake = 0;
    this.camera.follow(p, dt, w.level.bounds);
    if ((this.autosaveT = (this.autosaveT ?? 20) - dt) <= 0) {
      this.autosaveT = 20;
      this.save();
    }
  }

  updateAmbience() {
    const mode = this.settings.weather;
    const cycle = (this.clock / 240) % 1; // 4-minute day
    let dark = 0, rain = false, phase = 'Noon';
    if (mode === 'night') (dark = 0.55), (phase = 'Night');
    else if (mode === 'rain') (dark = 0.28), (rain = true), (phase = 'Rain');
    else if (mode === 'cycle') {
      dark = Math.max(0, Math.sin(cycle * Math.PI * 2 - Math.PI / 2)) * 0.5;
      phase = dark > 0.3 ? 'Night' : dark > 0.05 ? 'Dusk' : 'Noon';
      rain = cycle > 0.62 && cycle < 0.72;
      if (rain) phase = 'Rain';
    }
    this.ambience = { darkness: dark, rain, phase };
  }

  render() {
    const g = this.view;
    if (!this.world || this.scene === 'lobby') return;
    renderWorld(this.buf, this, this.world, this.camera);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.buf.canvas, 0, 0, this.buf.canvas.width * this.scale, this.buf.canvas.height * this.scale);
    this.ui?.frame();
  }

  // World → CSS pixels relative to the viewport.
  toCSS(x, y) {
    const k = this.scale / (window.devicePixelRatio || 1);
    return { x: (x - this.camera.left) * k, y: (y - this.camera.top) * k };
  }
}
