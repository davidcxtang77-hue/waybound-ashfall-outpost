// Runtime world: player, enemies, projectiles, hazards, pickups, allies; combat, death, rewards.
// DOM-free so combat can be unit-tested with a stub game.
import { Effects } from '../render/fx.js';
import { paint } from '../render/pixel.js';
import { ENEMIES, scaleEnemy, DIFFICULTIES, ELITE_MODS } from '../data/enemies.js';
import { HEROES } from '../data/heroes.js';
import { BAG_SIZE } from '../data/items.js';
import { TACTICS } from '../data/regions.js';
import { dist, angleTo, clamp, angleDiff } from '../core/math.js';
import { killDrops, chestDrops, spawnPickup } from './loot.js';
import { enemyThink } from './ai.js';
import { xpToNext, logEvent } from './hero.js';

let eid = 1;

export class World {
  constructor(game, level) {
    this.game = game;
    this.level = level;
    this.grid = level.grid;
    this.fx = new Effects();
    this.enemies = [];
    this.shots = [];
    this.hazards = [];
    this.pickups = [];
    this.labels = [];
    this.allies = [];
    this.time = 0;
    this.flowT = 0;
    this.iceT = 0;
    this.frozen = new Set();
    this.targets = level.targets.map((t) => ({ ...t, used: false }));
    for (const s of level.enemies || []) this.addEnemy(s.type, s.x, s.y, { elite: s.elite, room: s.room });
    const st = game.stats;
    this.player = {
      kind: 'player', x: level.spawn.x, y: level.spawn.y, face: 1, aim: 0, r: HEROES[game.hero.hue].radius,
      hp: st.vitality, mana: st.focus, cds: [0, 0, 0, 0, 0],
      swing: 0, swingDur: 0.3, cast: 0, hit: 0, dodge: 0, dodgeX: 0, dodgeY: 0, dodgeOX: 0, dodgeOY: 0, walk: -1, walkT: 0,
      slow: 0, chill: 0, dead: 0, invuln: 0, shield: 0, shots: 0, path: null, pathTarget: null,
    };
    this.bossDown = false;
    if (level.kind === 'dungeon') this.grid.reveal(level.spawn.x, level.spawn.y, 12, 10);
  }

  addEnemy(type, x, y, opts = {}) {
    const base = ENEMIES[type];
    const depth = this.level.depth || 1;
    const diff = DIFFICULTIES[this.game.hero.difficulty] || DIFFICULTIES[0];
    const { life, damage } = scaleEnemy(type, depth, opts.elite, diff);
    const r = Math.random;
    const mods = Object.keys(ELITE_MODS);
    const e = {
      id: eid++, kind: 'enemy', type, x, y, hp: life, max: life, damage,
      elite: !!opts.elite, boss: !!base.boss, room: opts.room ?? -1,
      speed: base.speed * (0.9 + r() * 0.2) * (opts.elite ? 1.16 : 1),
      reach: base.reach ?? 20, period: base.period ?? 1.5, ranged: !!base.ranged,
      face: 1, aim: 0, cd: 0.5 + r() * 0.8, swing: 0, windup: 0, windMax: 1, hit: 0, dead: 0, walk: -1, walkT: r(),
      stun: 0, root: 0, ice: 0, burn: 0, burnDps: 0, burnTick: 0, shock: 0, slow: 0, mark: 0,
      kx: 0, ky: 0, flying: 0, flank: r() < 0.5 ? -1 : 1, awake: !!opts.awake,
      look: base.look, mod: opts.elite ? mods[Math.floor(r() * mods.length)] : null,
      shieldHp: 0, phase: 0, summonT: 8, escape: type === 'deserter' ? 28 : 0, charging: 0,
    };
    if (e.boss) {
      const reg = this.level.region;
      e.name = reg?.boss || 'Commander';
      e.look = { ...base.look, ...(reg?.bossLook || {}) };
    } else e.name = base.name;
    if (e.mod === 'swift') (e.speed *= 1.25), (e.period *= 0.8);
    if (e.mod === 'shielded') e.shieldHp = Math.round(life * 0.35);
    if (opts.dummy) Object.assign(e, { type: 'dummy', dummy: true, name: 'Training droid', hp: 1e9, max: 1e9, speed: 0, awake: false, lean: 0 });
    this.enemies.push(e);
    return e;
  }

  say(text, opts) {
    this.game.ui?.say(text, opts);
  }

  label(x, y, text, color = '#ffffff', big = false, kind = '') {
    this.labels.push({ x: x + (Math.random() - 0.5) * 6, y, text: String(text), color, big, kind, life: big ? 1.1 : 0.85, max: big ? 1.1 : 0.85 });
    if (this.labels.length > 80) this.labels.shift();
  }

  // ---- damage --------------------------------------------------------------------------
  hurtEnemy(e, amount, src = {}) {
    if (e.dead) return 0;
    const g = this.game, st = g.stats, h = g.hero;
    let dmg = amount;
    let crit = src.crit ?? Math.random() * 100 < st.critical;
    if (h.keystone === 'deflection' && e.stun > 0) crit = true;
    if (crit) dmg *= 1.75;
    if (e.ice > 0 && h.upgrades.crush) dmg *= 1.3;
    if (e.mark > 0) dmg *= 1.5;
    if (st.pairs.vanguard && this.player.hp > st.vitality * 0.8) dmg *= 1.15;
    if (e.look?.shield && e.windup <= 0 && e.stun <= 0 && e.ice <= 0 && !src.dot) {
      if (Math.abs(angleDiff(e.face > 0 ? 0 : Math.PI, angleTo(e, this.player))) < 1.2) {
        dmg *= 0.5;
        this.fx.burst(e.x + e.face * 5, e.y - 9, '#9ad8ff', 3, 30, 0.2);
      }
    }
    dmg = Math.max(1, Math.round(dmg));
    if (e.shieldHp > 0) {
      const absorbed = Math.min(e.shieldHp, dmg);
      e.shieldHp -= absorbed;
      dmg -= absorbed;
      this.fx.ring(e.x, e.y - 8, 12, '#91dfff', 0.25);
      this.fx.burst(e.x, e.y - 10, '#bfeaff', 6, 70, 0.2, { glow: true, up: 30 });
      if (!dmg) { g.hitStop = Math.max(g.hitStop || 0, 0.03); return absorbed; }
    }
    e.hit = 0.12;
    if (!e.dummy) {
      e.hp -= dmg;
      // a struck trooper shouts for the rest of its squad
      if (!e.awake) for (const o of this.enemies) if (o !== e && !o.awake && !o.dead && o.room === e.room && o.room >= 0 && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 150) o.awake = true;
      e.awake = true;
    }
    if (src.knock && !e.boss && !e.dummy) {
      const a = src.angle ?? angleTo(this.player, e);
      e.kx += Math.cos(a) * src.knock * 6;
      e.ky += Math.sin(a) * src.knock * 6;
    }
    if (!e.dummy) {
      if (src.stun) e.stun = Math.max(e.stun, e.boss ? src.stun * 0.3 : src.stun);
      if (src.root) e.root = Math.max(e.root, src.root);
      if (src.ice) {
        e.ice = Math.max(e.ice, e.boss ? src.ice * 0.4 : src.ice);
        e.burn = 0;
      }
      if (src.burn) {
        if (src.melt) e.ice = 0;
        e.burn = Math.max(e.burn, src.burn);
        e.burnDps = Math.max(e.burnDps, src.burnDps ?? st.power * 0.3);
      }
      if (src.shock) e.shock = Math.max(e.shock, src.shock);
      if (src.slow) e.slow = Math.max(e.slow, src.slow);
    } else {
      e.lean = clamp((e.lean || 0) + (this.player.x < e.x ? 1 : -1) * 0.6, -1.5, 1.5);
      g.yard?.record(dmg, this.time);
    }
    const s = e.look?.size || 1;
    this.label(e.x, e.y - 26 * s, dmg, crit ? '#ffd84a' : src.dot ? '#ff9a4a' : '#ffffff', crit, crit ? 'crit' : '');
    if (!src.dot) {
      g.audio?.play(crit ? 'crit' : 'hit');
      this.impact(e, crit, s);
      // brief freeze + shake: longer on crits and kills
      const stop = e.hp <= 0 ? 0.09 : crit ? 0.07 : 0.035;
      g.hitStop = Math.max(g.hitStop || 0, stop);
      if (g.camera && g.settings?.shake !== false) g.camera.shake = Math.max(g.camera.shake, crit || e.hp <= 0 ? 0.075 : 0.035);
    }
    if (e.hp <= 0) this.killEnemy(e);
    return dmg;
  }

  // Star flash, sparks and a shock ring where a blow lands.
  impact(e, crit, s = 1) {
    const p = this.player, fx = this.fx;
    const a = angleTo(p, e);
    const cx = e.x - Math.cos(a) * 3 * s, cy = e.y - 11 * s;
    fx.burst(cx, cy, crit ? '#ffe27a' : '#fff2d8', crit ? 12 : 7, crit ? 95 : 65, 0.24, { glow: true, size: crit ? 2 : 1, up: 24, z: 10 * s });
    fx.ring(e.x, e.y - 2, crit ? 17 : 12, crit ? '#ffe27a' : '#fff2d8', 0.2, crit ? 2 : 1);
    fx.mark(0.13, (ctx, cam, t) => {
      const sx = cx - cam.left, sy = cy - cam.top;
      ctx.globalAlpha = 1 - t;
      const r = (crit ? 12 : 8) * s * (0.55 + t * 0.7);
      const d = r * 0.5;
      paint.line(sx - r, sy, sx + r, sy, '#ffffff', crit ? 2 : 1);
      paint.line(sx, sy - r, sx, sy + r, '#fff2c8', 1);
      paint.line(sx - d, sy - d, sx + d, sy + d, crit ? '#ffe27a' : '#ffffff', 1);
      paint.line(sx - d, sy + d, sx + d, sy - d, crit ? '#ffe27a' : '#ffffff', 1);
      paint.glow(sx, sy, r + 4, crit ? '#ffe27a' : '#fff2d8', 0.5 * (1 - t));
      ctx.globalAlpha = 1;
    });
  }

  killEnemy(e) {
    e.dead = 0.001;
    e.hp = 0;
    const g = this.game, h = g.hero;
    const base = ENEMIES[e.type];
    const depth = this.level.depth || 1;
    const diff = DIFFICULTIES[h.difficulty] || DIFFICULTIES[0];
    const xp = Math.round(base.life * 0.5 * (1 + 0.15 * (depth - 1)) * (e.elite ? 2.5 : 1) * (e.boss ? 3 : 1) * diff.xp);
    g.audio?.play('trooperDie');
    this.fx.burst(e.x, e.y - 8, '#ecebe6', 8, 40, 0.5);
    this.fx.burst(e.x, e.y - 8, '#ff9a4a', 5, 30, 0.35, { glow: true });
    h.kills[e.type] = (h.kills[e.type] || 0) + 1;
    h.seen[e.type] = true;
    killDrops(this, e);
    const b = h.bounty;
    if (b && !b.done && ((b.kind === 'slay' && b.type === e.type) || (b.kind === 'commander' && e.boss) || (b.kind === 'deserter' && e.type === 'deserter'))) {
      b.progress++;
      if (b.progress >= b.count) {
        b.done = true;
        this.say(`Bounty complete · ${b.title} · Claim in Journal`, { kind: 'quest' });
      }
    }
    if (e.mod === 'volatile') this.hazards.push({ x: e.x, y: e.y, delay: 0.9, max: 0.9, radius: 26, damage: e.damage * 1.2, enemy: true, telegraph: true, color: '#ff964b' });
    const st = g.stats;
    this.player.hp = Math.min(st.vitality, this.player.hp + st.drain);
    if (st.pairs.conduit) this.player.mana = Math.min(st.focus, this.player.mana + 5);
    if (h.tactic) h.tacticCharge = Math.min(1, h.tacticCharge + 1 / (TACTICS[h.tactic]?.charge || 8));
    if (e.type === 'deserter') {
      h.deserters++;
      this.say('Deserter caught · Credits recovered', { kind: 'loot' });
    }
    if (e.boss) this.onBossDown(e);
    this.gainXp(xp);
  }

  onBossDown(e) {
    const g = this.game, h = g.hero, reg = this.level.region;
    this.bossDown = true;
    h.bosses++;
    h.shards += 3;
    const gate = this.targets.find((t) => t.kind === 'gate');
    if (gate) gate.open = true;
    for (const hz of this.hazards) if (hz.boss) hz.cancelled = true;
    for (const s of this.shots) if (s.boss) s.life = 0;
    g.audio?.play('unseal');
    this.fx.burst(e.x, e.y - 14, '#ffde85', 52, 90, 0.9, { glow: true });
    g.camera && (g.camera.shake = 0.17);
    if (!h.relays[reg.id]) {
      h.relays[reg.id] = true;
      logEvent(h, `Destroyed ${reg.relay} · ${reg.title}`);
    }
    if (!h.tactics.includes(reg.tactic)) {
      h.tactics.push(reg.tactic);
      if (!h.tactic) h.tactic = reg.tactic;
      this.say(`Learned tactic · ${TACTICS[reg.tactic].name} (X)`, { kind: 'learn' });
    }
    h.depthMax = Math.max(h.depthMax, this.level.depth + 1);
    if (h.difficulty === h.diffMax && this.level.depth >= 6 && h.diffMax < 2) h.diffMax++;
    this.say('The relay is down  ·  The gate is open', { kind: 'seal' });
    logEvent(h, `Defeated ${e.name} at depth ${this.level.depth}`);
    g.save?.();
  }

  gainXp(xp) {
    const g = this.game, h = g.hero;
    h.xp += xp;
    while (h.xp >= xpToNext(h.level)) {
      h.xp -= xpToNext(h.level);
      h.level++;
      g.refreshStats();
      this.player.hp = g.stats.vitality;
      this.player.mana = g.stats.focus;
      this.fx.burst(this.player.x, this.player.y - 8, '#ffdc7c', 40, 70, 0.8, { glow: true });
      this.fx.ring(this.player.x, this.player.y, 52, '#ffdf94', 0.6, 2);
      this.say(`Level ${h.level}  ·  +1 Stat (C)  ·  +1 Skill (K)`, { kind: 'level' });
      g.audio?.play('level');
      logEvent(h, `Reached level ${h.level}`);
    }
  }

  hurtPlayer(amount, src = {}) {
    const p = this.player;
    if (p.dead || p.invuln > 0 || p.dodge > 0 || amount <= 0) return 0;
    if (p.shield > 0) {
      this.fx.ring(p.x, p.y - 8, 14, '#8fd3ff', 0.2);
      return 0;
    }
    const g = this.game, st = g.stats;
    const reduce = Math.min(0.6, st.armor / (st.armor + 40));
    const dmg = Math.max(1, Math.round(amount * (1 - reduce)));
    p.hp -= dmg;
    p.hit = 0.15;
    this.label(p.x, p.y - 20, dmg, '#ff6a5a', false, 'hurt');
    g.audio?.play('hurt');
    if (g.camera && g.settings?.shake !== false) g.camera.shake = Math.max(g.camera.shake, 0.12);
    g.hitStop = Math.max(g.hitStop || 0, 0.06);
    g.hurtFlash = 0.34;
    this.fx.burst(p.x, p.y - 12, '#ff6a5a', 6, 60, 0.22, { glow: true, up: 20 });
    if (src.slow) p.slow = Math.max(p.slow, src.slow);
    if (src.chill) p.chill = Math.max(p.chill, src.chill);
    if (src.from && st.pairs.rime) src.from.slow = Math.max(src.from.slow, 1.5);
    if (src.from?.mod === 'vampiric') src.from.hp = Math.min(src.from.max, src.from.hp + dmg);
    if (p.hp <= 0) {
      p.hp = 0;
      p.dead = 0.001;
      g.onDeath?.();
    } else if (g.settings?.autoPotion && p.hp < st.vitality * g.settings.autoPotionAt && p.cds[4] <= 0) g.skills?.potion();
    return dmg;
  }

  // ---- projectiles & hazards -------------------------------------------------------------
  // Positions are ground coordinates; z is the visual height only.
  shoot(from, angle, speed, range, damage, opts = {}) {
    this.shots.push({
      x: from.x, y: from.y, z: opts.z ?? 9, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: range / speed, damage, friendly: !!opts.friendly, color: opts.color || '#ff3a2a',
      kind: opts.kind || 'bolt', pierce: opts.pierce || 0, hits: new Set(), boss: !!opts.boss,
      src: opts.src || {}, owner: opts.owner, len: opts.len ?? 5,
    });
  }

  updateShots(dt) {
    const p = this.player;
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (!this.grid.free(s.x, s.y)) {
        s.life = 0;
        this.fx.burst(s.x, s.y, s.color, 5, 30, 0.2, { z: s.z });
        continue;
      }
      if (s.friendly) {
        for (const e of this.enemies) {
          if (e.dead || s.hits.has(e.id)) continue;
          if (dist(e, s) < 7 * (e.look?.size || 1) + 2) {
            s.hits.add(e.id);
            this.hurtEnemy(e, s.damage, { ...s.src, angle: Math.atan2(s.vy, s.vx) });
            this.fx.burst(s.x, s.y, s.color, 4, 30, 0.2, { z: s.z });
            if (s.pierce-- <= 0) {
              s.life = 0;
              break;
            }
          }
        }
        for (const t of this.targets) if (t.kind === 'urn' && !t.used && dist(t, s) < 7) {
          this.breakUrn(t);
          s.life = 0;
        }
      } else if (!p.dead) {
        // Kael deflects bolts while swinging.
        if (this.game.hero.hue === 0 && p.swing > 0 && dist(s, p) < 22) {
          s.friendly = true;
          s.hits.clear();
          this.game.audio?.play('saberClash');
          this.fx.burst(s.x, s.y, '#ffa53e', 6, 40, 0.2, { glow: true });
          if (this.game.hero.keystone === 'deflection' && s.owner && !s.owner.dead) {
            const a = angleTo(s, s.owner);
            s.vx = Math.cos(a) * 240;
            s.vy = Math.sin(a) * 240;
            s.damage = this.game.stats.power * 1.2;
            s.life = 1.2;
          } else s.life = 0;
          continue;
        }
        if (dist(p, s) < p.r + 3) {
          s.life = 0;
          this.hurtPlayer(s.damage, { ...s.src, from: s.owner });
          this.fx.burst(s.x, s.y, s.color, 5, 30, 0.25, { z: s.z });
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) {
      if (h.cancelled) {
        h.done = true;
        continue;
      }
      if (h.delay > 0) {
        h.delay -= dt;
        if (h.delay <= 0) {
          this.explode(h);
          if (!h.linger) h.done = true;
        }
        continue;
      }
      if (h.linger) {
        h.linger -= dt;
        h.tick = (h.tick || 0) - dt;
        if (h.tick <= 0) {
          h.tick = 0.5;
          if (h.enemy) {
            if (dist(h, p) < h.radius) this.hurtPlayer(h.dps * 0.5);
          } else for (const e of this.enemies) if (!e.dead && dist(h, e) < h.radius) this.hurtEnemy(e, h.dps * 0.5, { dot: true, crit: false, burn: 1.5, burnDps: h.dps * 0.3 });
        }
        if (h.linger <= 0) h.done = true;
      }
    }
    this.hazards = this.hazards.filter((h) => !h.done);
  }

  explode(h) {
    const p = this.player;
    if (h.damage > 0 || h.sound !== false) {
      this.fx.burst(h.x, h.y, h.color, 18, 70, 0.55, { glow: true });
      this.fx.ring(h.x, h.y, h.radius, h.color, 0.4, 2);
    }
    if (h.sound !== false) this.game.audio?.play(h.soundName || 'boom');
    if (this.game.camera) this.game.camera.shake = Math.max(this.game.camera.shake, h.enemy ? 0.05 : 0.08);
    if (h.damage > 0) {
      if (h.enemy) {
        if (dist(h, p) < h.radius && this.grid.sight(h, p)) this.hurtPlayer(h.damage, h.src || {});
      } else {
        for (const e of this.enemies) {
          if (e.dead || dist(h, e) > h.radius + 4 || !this.grid.sight(h, e)) continue;
          this.hurtEnemy(e, h.damage, { ...(h.src || {}), angle: angleTo(h, e) });
        }
        for (const t of this.targets) if (t.kind === 'urn' && !t.used && dist(h, t) < h.radius) this.breakUrn(t);
      }
    }
    h.onExplode?.(h);
  }

  // ---- targets --------------------------------------------------------------------------
  openChest(t) {
    if (t.used) return;
    t.used = true;
    const h = this.game.hero;
    h.opened++;
    const b = h.bounty;
    if (b && !b.done && b.kind === 'open' && ++b.progress >= b.count) {
      b.done = true;
      this.say(`Bounty complete · ${b.title} · Claim in Journal`, { kind: 'quest' });
    }
    this.game.audio?.play('chest');
    this.fx.burst(t.x, t.y - 8, '#ffd76a', 20, 60, 0.6, { glow: true });
    chestDrops(this, t);
  }

  useShrine(t) {
    if (t.used) return;
    t.used = true;
    const st = this.game.stats;
    this.player.hp = st.vitality;
    this.player.mana = st.focus;
    this.game.audio?.play('potion');
    this.fx.burst(this.player.x, this.player.y - 8, '#4fe0c0', 24, 50, 0.7, { glow: true });
    this.say('Healing spring · Life and resource restored', { kind: 'shrine' });
  }

  breakUrn(t) {
    if (t.used) return;
    t.used = true;
    const col = ['#ff8a4a', '#8fe0ff', '#c8a0ff'][t.element];
    const st = this.game.stats;
    const src = t.element === 0 ? { burn: 3, burnDps: st.power * 0.4, melt: true } : t.element === 1 ? { ice: 2 } : { shock: 3, stun: 0.8 };
    this.hazards.push({ x: t.x, y: t.y, delay: 0.01, radius: 32, damage: st.power * 1.4, color: col, src });
    if (Math.random() < 0.5) spawnPickup(this, t.x, t.y, 'gold', { amount: 4 + (this.level.depth || 1) * 2 });
  }

  // ---- update ---------------------------------------------------------------------------
  update(dt) {
    this.time += dt;
    const g = this.game, p = this.player, st = g.stats;
    if (!p.dead) {
      p.mana = Math.min(st.focus, p.mana + st.regen * dt);
      if (this.level.kind === 'town') {
        p.hp = Math.min(st.vitality, p.hp + st.vitality * 0.08 * dt);
        p.mana = st.focus;
      }
    } else p.dead += dt;
    for (let i = 0; i < 5; i++) p.cds[i] = Math.max(0, p.cds[i] - dt);
    p.swing = Math.max(0, p.swing - dt / p.swingDur);
    for (const k of ['cast', 'hit', 'slow', 'chill', 'invuln', 'shield']) p[k] = Math.max(0, p[k] - dt * (k === 'cast' ? 2.5 : 1));
    g.skills?.update(dt);
    const grid = this.grid;
    if (this.level.kind === 'dungeon' && !p.dead) {
      this.flowT -= dt;
      if (this.flowT <= 0) {
        this.flowT = 0.25;
        grid.flood(grid.at(p.x, p.y));
      }
    }
    for (const e of this.enemies) {
      if (e.dead) {
        e.dead += dt;
        continue;
      }
      e.hit = Math.max(0, e.hit - dt);
      for (const k of ['stun', 'root', 'ice', 'shock', 'slow', 'mark']) e[k] = Math.max(0, e[k] - dt);
      if (e.burn > 0) {
        e.burn -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.5;
          this.hurtEnemy(e, e.burnDps * 0.5, { dot: true, crit: false });
          if (e.dead) continue;
        }
      }
      if (e.kx || e.ky) {
        grid.slide(e, e.kx * dt, e.ky * dt, 3);
        e.kx *= Math.exp(-dt * 10);
        e.ky *= Math.exp(-dt * 10);
        if (Math.abs(e.kx) + Math.abs(e.ky) < 1) e.kx = e.ky = 0;
      }
      if (e.dummy) {
        e.lean *= Math.exp(-dt * 4);
        continue;
      }
      enemyThink(this, e, dt);
    }
    this.enemies = this.enemies.filter((e) => !e.dead || e.dead < 3);
    this.updateShots(dt);
    this.updateHazards(dt);
    for (const a of this.allies) a.update(this, dt);
    this.allies = this.allies.filter((a) => !a.gone);
    if (this.iceT > 0 && (this.iceT -= dt) <= 0) this.frozen.clear();
    // Free bag slots, minus gear already being pulled in this frame. Each woken held drop reserves
    // one slot, so a single free slot only wakes a single drop instead of all of them bouncing
    // off the full bag again.
    let room = BAG_SIZE - g.hero.items.length;
    if (g.settings?.autoPickup) for (const k of this.pickups) if (k.kind === 'item' && !k.blocked && !k.taken && dist(k, p) < 34) room--;
    for (const k of this.pickups) {
      k.age += dt;
      if (k.z > 0 || k.vz > 0) {
        k.vz -= 260 * dt;
        k.z += k.vz * dt;
        grid.slide(k, k.vx * dt, k.vy * dt, 1);
        if (k.z <= 0) k.z = k.vz = k.vx = k.vy = 0;
      }
      if (p.dead || k.age < 0.45) continue;
      // Gear set back down because the bag was full stays put (no magnet, no per-frame retry)
      // until a slot frees up for it; walking over it pushes it aside instead of standing in it.
      if (k.blocked) {
        if (room <= 0) {
          this.nudgeHeld(k, dt);
          continue;
        }
        room--;
        k.blocked = false;
      }
      const d = dist(k, p);
      const auto = k.kind !== 'item' || g.settings?.autoPickup;
      if (auto && d < 34) {
        const a = angleTo(k, p);
        k.x += Math.cos(a) * 150 * dt;
        k.y += Math.sin(a) * 150 * dt;
      }
      if (auto && d < 8) this.collect(k);
    }
    this.pickups = this.pickups.filter((k) => !k.taken);
    for (const l of this.labels) {
      l.life -= dt;
      l.y -= dt * (l.big ? 26 : 22);
    }
    this.labels = this.labels.filter((l) => l.life > 0);
    this.fx.update(dt);
    if (this.level.kind === 'dungeon') grid.reveal(p.x, p.y, 10, 8);
  }

  collect(k) {
    const g = this.game, h = g.hero, p = this.player;
    if (k.kind === 'item') {
      if (!g.addItem(k.item)) return this.holdGear(k); // bag full: set it back down beside the player
    } else if (k.kind === 'gold') {
      h.gold += k.amount;
      g.audio?.play('coin');
      this.label(p.x, p.y - 22, '+' + k.amount, '#ffd76a', false, 'gold');
    } else if (k.kind === 'potion') {
      if (h.potions < h.potionMax) {
        h.potions++;
        this.label(p.x, p.y - 22, '+1 Tonic', '#4fe0c0');
      } else h.gold += 5;
      g.audio?.play('pickup');
    } else if (k.kind === 'shard') {
      h.shards++;
      g.audio?.play('pickup');
      this.label(p.x, p.y - 22, '+1 Shard', '#c8d0dc');
    } else if (k.kind === 'reagent') {
      h.reagents[k.reagent] = (h.reagents[k.reagent] || 0) + 1;
      g.audio?.play('pickup');
    }
    k.taken = true;
  }

  // Gear the bag can't take is put back on the floor at arm's length instead of being pulled into
  // the player's feet every frame, so the drop stays visible and the prompt stays honest.
  holdGear(k) {
    const p = this.player;
    k.blocked = true;
    k.vx = k.vy = k.vz = 0;
    k.z = 0;
    const dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy);
    if (d >= 11) return;
    let a = d > 1.5 ? Math.atan2(dy, dx) : ((k.id || 1) * 2.39996) % (Math.PI * 2);
    for (const o of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, 2.8, -2.8, Math.PI]) {
      const x = p.x + Math.cos(a + o) * 13, y = p.y + Math.sin(a + o) * 12;
      if (this.grid.free(x, y)) {
        k.x = x;
        k.y = y;
        return;
      }
    }
  }

  // Held gear is eased out to a ring ~12 px around the hero whenever he steps onto it, so the drop
  // is pushed aside and stays visible beside him instead of sitting under the character with its
  // light beam drawn across him.
  nudgeHeld(k, dt) {
    const p = this.player, dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy), R = 12;
    if (d >= R) return;
    const a = d > 0.5 ? Math.atan2(dy, dx) : ((k.id || 1) * 2.39996) % (Math.PI * 2);
    const step = Math.min(R - d, 150 * dt);
    const sx = Math.cos(a) * step, sy = Math.sin(a) * step;
    if (this.grid.free(k.x + sx, k.y + sy)) (k.x += sx), (k.y += sy);
    else if (this.grid.free(k.x + sx, k.y)) k.x += sx;
    else if (this.grid.free(k.x, k.y + sy)) k.y += sy;
  }

  // Nearest interactable within reach (also floor items).
  nearTarget(reach = 26) {
    let best = null, bd = Infinity;
    for (const t of this.targets) {
      if (t.kind === 'urn' || ((t.kind === 'chest' || t.kind === 'shrine') && t.used)) continue;
      const r = t.kind === 'gate' ? reach + 10 : t.kind === 'yard' ? reach + 40 : reach;
      const d = dist(t, this.player);
      if (d < r && d < bd) {
        best = t;
        bd = d;
      }
    }
    let pick = null, pd = Infinity;
    for (const k of this.pickups) {
      if (k.kind !== 'item' || k.age < 0.4 || k.taken) continue;
      const d = dist(k, this.player);
      if (d < 16 && d < pd) (pick = k), (pd = d);
    }
    // Hysteresis: drops that sit side by side at the player's feet trade places by fractions of a
    // pixel every frame. Keep the gear already focused while it is still in reach and about as
    // close as the nearest, so the prompt (and E) hold steady instead of flickering between names.
    const prev = this.focusPickup;
    if (prev && prev !== pick && !prev.taken && pick !== null) {
      const dp = dist(prev, this.player);
      if (dp < 16 && dp <= pd + 1.5) (pick = prev), (pd = dp);
    }
    this.focusPickup = pick;
    if (pick && pd < bd) {
      best = { kind: 'pickup', pickup: pick, name: pick.item.name, x: pick.x, y: pick.y };
    }
    return best;
  }
}
