// Player actions: F basic attack, Q/R skills, Space dodge, 1 tonic, X commander tactic.
import { dist, angleTo, angleDiff, TAU } from '../core/math.js';
import { HEROES, SKILL_LEVELS } from '../data/heroes.js';
import { TACTICS } from '../data/regions.js';
import { paint } from '../render/pixel.js';

const SOUNDS = [['saber', 'cyclone', 'surge'], ['blaster', 'flame', 'birds'], ['push', 'hold', 'slam']];

export class Skills {
  constructor(game) {
    this.game = game;
    this.queue = null;
    this.locked = null;
    this.timers = [];
  }

  get w() {
    return this.game.world;
  }

  reset() {
    this.timers.length = 0;
    this.queue = null;
    this.locked = null;
  }

  // Locked target if valid, else the nearest visible enemy within range*1.6.
  target(range) {
    const w = this.w, p = w.player;
    const ok = (e) => !e.dead && dist(e, p) < range * 1.6 && w.grid.sight(p, e);
    if (this.locked && ok(this.locked)) return this.locked;
    let best = null, bd = Infinity;
    for (const e of w.enemies) {
      if (!ok(e)) continue;
      const d = dist(e, p);
      if (d < bd) (best = e), (bd = d);
    }
    return best;
  }

  // i: 0=F 1=Q 2=R
  use(i) {
    const g = this.game, w = this.w, h = g.hero, st = g.stats;
    if (!w) return;
    const p = w.player;
    if (p.dead || p.dodge > 0) return;
    const def = HEROES[h.hue];
    if (i > 0 && h.level < SKILL_LEVELS[i]) return g.ui?.say(`${def.skills[i][0]} unlocks at level ${SKILL_LEVELS[i]}`, { kind: 'warn' });
    if (i > 0 && h.ranks[i] < 1) return g.ui?.say(`Learn ${def.skills[i][0]} in Skills (K)`, { kind: 'warn' });
    if (p.cds[i] > 0) {
      // buffer a press made just before the cooldown ends so the next swing comes out on time
      if (p.cds[i] < 0.32) this.queue = i;
      return;
    }
    if (p.mana < st.cost[i]) return g.ui?.say('Need more ' + def.resource.toLowerCase(), { kind: 'warn' });
    if (w.level.kind === 'town' && !w.level.yard?.(p)) return; // no combat in the square
    if (ACTIONS[def.id][i](this, w, p, st, h) === false) return;
    p.mana -= st.cost[i];
    p.cds[i] = st.cooldowns[i];
    g.audio?.play(SOUNDS[h.hue][i]);
    g.ui?.flash(i);
  }

  dodge() {
    const g = this.game, w = this.w;
    if (!w) return;
    const p = w.player, h = g.hero;
    if (p.dead || p.cds[3] > 0 || p.dodge > 0) return;
    const m = g.input.move();
    const a = Math.hypot(m.x, m.y) > 0.1 ? Math.atan2(m.y, m.x) : p.face > 0 ? 0 : Math.PI;
    const jet = h.hue === 1 && h.keystone === 'jetDive';
    p.dodge = p.dodgeMax = jet ? 0.42 : 0.28;
    p.invuln = p.dodge + 0.04;
    p.dodgeX = Math.cos(a);
    p.dodgeY = Math.sin(a);
    p.cds[3] = g.stats.cooldowns[3];
    p.path = null;
    p.dodgeTrail = 0;
    p.swing = 0; // a dodge always cancels the recovery of the swing in progress
    p.cast = 0;
    const fromX = p.x, fromY = p.y;
    if (h.hue === 2) {
      // Wren blinks: the whole distance is covered in this instant (stepped so walls still stop
      // her). The dodge timer only keeps her planted — and untouchable — while she re-forms.
      const total = 190 * 0.28, steps = Math.ceil(total / 3), step = total / steps;
      for (let i = 0; i < steps; i++) if (!w.grid.slide(p, p.dodgeX * step, p.dodgeY * step, p.r)) break;
      p.dodgeOX = fromX;
      p.dodgeOY = fromY;
    }
    // kick-off effect: Wren's warp flashes at both ends at once, Kael kicks up dust, Vessa's
    // tank coughs out exhaust behind her
    if (h.hue === 2) {
      w.fx.ring(fromX, fromY, 14, '#8fd3ff', 0.3);
      w.fx.burst(fromX, fromY - 12, '#c8f4ff', 12, 44, 0.42, { glow: true, z: 6, gravity: 10 });
      w.fx.ring(p.x, p.y, 17, '#8fd3ff', 0.34);
      w.fx.burst(p.x, p.y - 12, '#d8f8ff', 14, 40, 0.36, { glow: true, z: 6, gravity: 6 });
    } else if (h.hue === 1) {
      w.fx.burst(p.x - p.dodgeX * 7, p.y - 8 - p.dodgeY * 4, '#ffb050', jet ? 16 : 10, 40, 0.35, { glow: true, z: 8, gravity: 20, up: 8 });
    } else {
      w.fx.burst(p.x, p.y - 1, '#cdbba0', 9, 34, 0.34, { z: 1, gravity: 36, up: 14, fade: '#6a6258' });
    }
    g.audio?.play(jet ? 'jet' : 'dodge');
    g.ui?.flash(3);
    const st = g.stats;
    // Vessa's dodge never deals damage; her keystones only change how she dodges
    if (h.keystone === 'momentum') this.after(p.dodge, () => cycloneHit(w, p, st, 0.5, 34));
    if (h.keystone === 'stillness') this.after(p.dodge, () => holdBurst(w, p, st, 0.5, 30));
    if (h.keystone === 'smokescreen') this.after(p.dodge, () => smokeBurst(w, p, 1, 34));
  }

  potion() {
    const g = this.game, w = this.w;
    if (!w) return;
    const p = w.player, h = g.hero, st = g.stats;
    if (p.dead || p.cds[4] > 0) return;
    if (h.potions <= 0) return g.ui?.say('Visit the Field Medic for tonics', { kind: 'warn' });
    if (p.hp >= st.vitality) return g.ui?.say('Already at full life', { kind: 'warn' });
    h.potions--;
    p.cds[4] = st.cooldowns[4];
    this.heal(st.vitality * 0.45, 1.2);
    g.audio?.play('potion');
    w.fx.burst(p.x, p.y - 8, '#4fe0c0', 18, 40, 0.6, { glow: true });
    g.ui?.flash(4);
  }

  heal(amount, over = 0) {
    const g = this.game, w = this.w, p = w.player;
    if (!over) p.hp = Math.min(g.stats.vitality, p.hp + amount);
    else this.timers.push({ t: over, every: 0.1, acc: 0, fn: () => !p.dead && (p.hp = Math.min(g.stats.vitality, p.hp + (amount * 0.1) / over)) });
    w.label(p.x, p.y - 22, '+' + Math.round(amount), '#7fffb0');
  }

  tactic() {
    const g = this.game, w = this.w;
    if (!w) return;
    const p = w.player, h = g.hero;
    if (p.dead) return;
    if (!h.tactic) return g.ui?.say('Defeat a commander to learn a tactic', { kind: 'warn' });
    if (w.level.kind !== 'dungeon' && !w.level.yard?.(p)) return g.ui?.say('Tactics only work below the outpost', { kind: 'warn' });
    if (h.tacticCharge < 1) return g.ui?.say('Defeat troopers to recharge', { kind: 'warn' });
    const t = this.target(170);
    h.tacticCharge = 0;
    TACTIC_FX[h.tactic](this, w, p, g.stats, t || { x: p.x + p.face * 60, y: p.y });
    g.ui?.say(TACTICS[h.tactic].name);
  }

  after(t, once) {
    this.timers.push({ t, once });
  }

  update(dt) {
    const g = this.game, w = this.w, p = w.player;
    const due = [];
    for (const tm of this.timers) {
      tm.t -= dt;
      if (tm.every) {
        tm.acc += dt;
        while (tm.acc >= tm.every) {
          tm.acc -= tm.every;
          tm.fn();
        }
      }
      if (tm.t <= 0 && tm.once) due.push(tm.once);
    }
    this.timers = this.timers.filter((t) => t.t > 0);
    for (const fn of due) if (!p.dead) fn();
    if (p.dodge > 0) {
      p.dodge -= dt;
      const hue = g.hero.hue;
      const jet = p.dodgeMax > 0.3;
      const sp = jet ? 210 : 190;
      // Wren has already jumped the full distance in dodge(); she just re-forms where she landed
      if (hue !== 2) w.grid.slide(p, p.dodgeX * sp * dt, p.dodgeY * sp * dt, p.r);
      // per-hero trail: roll dust, tank exhaust, or starlight shed while blinking in
      p.dodgeTrail += dt;
      if (p.dodgeTrail > 0.035) {
        p.dodgeTrail = 0;
        if (hue === 2) {
          w.fx.spark(p.x + (Math.random() - 0.5) * 12, p.y - 4 - Math.random() * 16, (Math.random() - 0.5) * 8, -8 - Math.random() * 10, Math.random() < 0.5 ? '#bff4ff' : '#6fc8ff', 0.3, { z: 4 + Math.random() * 10, glow: true });
        } else if (hue === 1) {
          // embers shaken off behind the exhaust — the jet only pushes, it never shoots ahead
          const a = Math.atan2(p.dodgeY, p.dodgeX), ca = Math.cos(a), sa = Math.sin(a), bs = 14 + Math.random() * 12;
          w.fx.spark(p.x - ca * (6 + Math.random() * 4) + (Math.random() - 0.5) * 6, p.y - 8 - sa * 4 + (Math.random() - 0.5) * 4, -ca * bs + (Math.random() - 0.5) * 12, -sa * bs * 0.7 + 10 + (Math.random() - 0.5) * 10, Math.random() < 0.5 ? '#ffd24a' : '#ff7a2a', 0.22 + Math.random() * 0.12, { z: 4 + Math.random() * 4, glow: true, size: 2 });
        } else {
          w.fx.spark(p.x - p.dodgeX * 4 + (Math.random() - 0.5) * 5, p.y - 1, -p.dodgeX * 24 + (Math.random() - 0.5) * 12, -p.dodgeY * 8 - 6, '#b8aa96', 0.3, { z: 1 + Math.random() * 2, vz: 7, gravity: 22, size: 1 });
        }
      }
      if (p.dodge <= 0) {
        // settle effect where the dodge ends
        if (hue === 2) {
          w.fx.ring(p.x, p.y, 11, '#bff0ff', 0.22); // soft twinkle as she settles (the arrival flash already played on cast)
        } else if (hue === 1) {
          w.fx.burst(p.x - p.dodgeX * 5, p.y - 8 - p.dodgeY * 3, '#ff9a4a', jet ? 10 : 6, 26, 0.28, { z: 4, gravity: 30, up: 8, glow: true });
        } else {
          w.fx.ring(p.x, p.y, 12, '#d8c8b0', 0.26);
          w.fx.burst(p.x, p.y - 1, '#c8b8a0', 7, 30, 0.3, { z: 1, gravity: 40, up: 10, size: 1 });
        }
        p.dodge = 0;
      }
    }
    if (this.queue !== null && p.cds[this.queue] <= 0 && p.dodge <= 0) {
      const q = this.queue;
      this.queue = null;
      this.use(q);
    }
    if (g.input?.isDown('f') && !g.ui?.modal && p.cds[0] <= 0) this.use(0);
  }
}

// ---------- shared helpers ---------------------------------------------------------------
function aimAt(p, t) {
  const a = t ? angleTo(p, t) : p.face > 0 ? 0 : Math.PI;
  p.aim = a;
  p.face = Math.cos(a) >= 0 ? 1 : -1;
  return a;
}

function cycloneHit(w, p, st, mult, radius) {
  w.fx.ring(p.x, p.y, radius, '#ffa53e', 0.35, 2);
  for (const e of w.enemies) if (!e.dead && dist(e, p) < radius && w.grid.sight(p, e)) w.hurtEnemy(e, st.power * mult, { knock: 18, angle: angleTo(p, e) });
}

function holdBurst(w, p, st, dur, radius) {
  w.fx.ring(p.x, p.y, radius, '#8fd3ff', 0.4, 2);
  for (const e of w.enemies) if (!e.dead && dist(e, p) < radius && w.grid.sight(p, e)) w.hurtEnemy(e, st.power * 0.3, { ice: dur });
}

// Vessa's smokescreen: a choking cloud that stuns nearby foes for a moment, no damage.
function smokeBurst(w, p, dur, radius) {
  w.fx.ring(p.x, p.y, radius, '#c8c0b8', 0.45, 2);
  w.fx.burst(p.x, p.y - 6, '#d8d0c8', 14, 24, 0.5, { z: 3, gravity: -8, up: 12, size: 3, fade: '#6a6258' });
  for (const e of w.enemies) if (!e.dead && dist(e, p) < radius && w.grid.sight(p, e)) e.stun = Math.max(e.stun || 0, e.boss ? dur * 0.3 : dur);
}

function pillar(w, x, y, color, life = 0.6, width = 8) {
  w.fx.mark(life, (ctx, cam, t) => {
    const sx = x - cam.left, sy = y - cam.top;
    const a = Math.max(0, t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85);
    ctx.globalAlpha = a;
    paint.rect(sx - width / 2, sy - 120, width, 120, color);
    paint.rect(sx - width / 4, sy - 120, width / 2, 120, '#ffffff');
    paint.glow(sx, sy - 10, 36, color, 0.7 * a);
    ctx.globalAlpha = 1;
  });
}

// ---------- Kael -------------------------------------------------------------------------
const LUKE = [
  (S, w, p, st, h) => {
    const a = aimAt(p, S.target(HEROES[0].range + 20));
    p.swing = 1;
    p.swingDur = st.weaponDelay * 0.8;
    const reach = h.upgrades.fullCircle ? 40 : 34;
    const arc = h.upgrades.fullCircle ? Math.PI : 1.25;
    for (const e of w.enemies) {
      if (e.dead || dist(e, p) > reach + 4 || !w.grid.sight(p, e)) continue;
      if (Math.abs(angleDiff(a, angleTo(p, e))) > arc) continue;
      w.hurtEnemy(e, st.power * st.rankMult[0], { knock: 4, ...(st.pairs.ember ? { burn: 2, burnDps: st.power * 0.25 } : {}) });
      if (h.keystone === 'deflection' && Math.random() * 100 < st.critical) S.heal(st.vitality * 0.02);
      if (h.keystone === 'serenity' && e.shock > 0) {
        p.mana = Math.min(st.focus, p.mana + 4);
        p.cds[2] = Math.max(0, p.cds[2] - 0.5);
      }
    }
    for (const t of w.targets) if (t.kind === 'urn' && !t.used && dist(t, p) < reach) w.breakUrn(t);
  },
  (S, w, p, st, h) => {
    p.swing = 1;
    p.swingDur = 0.45;
    const radius = 46;
    if (h.upgrades.forcePull) {
      for (const e of w.enemies) {
        if (e.dead || e.boss || dist(e, p) > 90 || !w.grid.sight(p, e)) continue;
        const a = angleTo(e, p), d = Math.max(0, dist(e, p) - 14) * 0.8;
        w.grid.slide(e, Math.cos(a) * d, Math.sin(a) * d, 3);
        e.stun = Math.max(e.stun, 0.8);
      }
    }
    for (let k = 0; k < 3; k++) S.after(0.06 + k * 0.12, () => {
      w.fx.ring(p.x, p.y, radius, '#ffa53e', 0.3, 2);
      for (const e of w.enemies) if (!e.dead && dist(e, p) < radius && w.grid.sight(p, e)) w.hurtEnemy(e, st.power * 0.55 * st.rankMult[1], { knock: k === 2 ? 22 : 4, angle: angleTo(p, e) });
    });
    w.fx.mark(0.45, (ctx, cam, t) => {
      const sx = p.x - cam.left, sy = p.y - cam.top - 8;
      ctx.globalAlpha = 0.7 * (1 - t);
      for (let i = 0; i < 3; i++) {
        const a0 = t * 14 + (i * TAU) / 3;
        paint.arc(sx, sy, 22, 12, a0, a0 + 1.4, '#ffa53e');
        paint.arc(sx, sy, 20, 11, a0, a0 + 1.2, '#fff2d8');
      }
      ctx.globalAlpha = 1;
    });
  },
  (S, w, p, st, h) => {
    const t = S.target(160);
    const at = t ? { x: t.x, y: t.y } : { x: p.x + p.face * 40, y: p.y };
    aimAt(p, at);
    p.cast = 1;
    const strike = (mult) => {
      pillar(w, at.x, at.y, '#bfe6ff', 0.7, 10);
      w.fx.burst(at.x, at.y, '#cfeeff', 24, 80, 0.6, { glow: true });
      w.fx.ring(at.x, at.y, 40, '#bfe6ff', 0.4, 2);
      S.game.camera && (S.game.camera.shake = 0.1);
      for (const e of w.enemies) if (!e.dead && dist(e, at) < 40) w.hurtEnemy(e, st.power * 2.2 * mult * st.rankMult[2], { shock: 3, stun: 0.4 });
    };
    S.after(0.18, () => strike(1));
    if (h.upgrades.doubleSurge) S.after(0.6, () => strike(0.5));
    S.heal(st.vitality * 0.25);
  },
];

// ---------- Vessa --------------------------------------------------------------------------
const DIN = [
  (S, w, p, st, h) => {
    const t = S.target(HEROES[1].range);
    const a = aimAt(p, t);
    p.swing = 1;
    p.swingDur = 0.25;
    p.shots++;
    const fan = h.keystone === 'fanHammer' && p.shots % 4 === 0;
    const n = fan ? 5 : 1;
    for (let i = 0; i < n; i++) {
      w.shoot(p, a + (n > 1 ? (i - 2) * 0.14 : 0), 300, HEROES[1].range + 30, st.power * st.rankMult[0] * (fan ? 0.7 : 1), {
        friendly: true, color: '#ffa04a', pierce: h.upgrades.piercing ? 2 : 0, len: 6,
        src: st.pairs.ember ? { burn: 2, burnDps: st.power * 0.25 } : {},
      });
    }
    w.fx.burst(p.x + Math.cos(a) * 7, p.y - 9, '#ffd08a', 4, 30, 0.15, { z: 0, glow: true });
  },
  (S, w, p, st, h) => {
    const a = aimAt(p, S.target(80));
    p.cast = 1;
    for (let k = 0; k < 6; k++) S.after(k * 0.07, () => {
      for (let i = 0; i < 6; i++) {
        const aa = a + (Math.random() - 0.5) * 0.9, sp = 110 + Math.random() * 60;
        w.fx.spark(p.x + Math.cos(a) * 6, p.y - 1, Math.cos(aa) * sp, Math.sin(aa) * sp * 0.7, i % 2 ? '#ffb84a' : '#ff6a1e', 0.4, { glow: true, size: 2, fade: '#5a2a1a', z: 8 });
      }
    });
    for (const e of w.enemies) {
      if (e.dead || dist(e, p) > 62 || !w.grid.sight(p, e)) continue;
      if (Math.abs(angleDiff(a, angleTo(p, e))) > 0.7) continue;
      w.hurtEnemy(e, st.power * 0.8 * st.rankMult[1], { root: 3, burn: 3, burnDps: st.power * 0.5, melt: true });
    }
    if (h.upgrades.napalm) for (let i = 1; i <= 3; i++) {
      const x = p.x + Math.cos(a) * i * 18, y = p.y + Math.sin(a) * i * 12;
      if (w.grid.free(x, y)) w.hazards.push({ x, y, delay: 0.1 + i * 0.05, radius: 14, damage: 0, linger: 3, dps: st.power * 0.6, color: '#ff7a2a', sound: false });
    }
  },
  (S, w, p, st, h) => {
    const t = S.target(200);
    const at = t ? { x: t.x, y: t.y } : { x: p.x + p.face * 60, y: p.y };
    aimAt(p, at);
    p.cast = 1;
    const n = h.upgrades.swarm ? 15 : 10;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = Math.random() * 36;
      const x = at.x + Math.cos(a) * r, y = at.y + Math.sin(a) * r * 0.7;
      if (!w.grid.free(x, y)) continue;
      const delay = 0.25 + i * 0.05;
      const ox = p.x, oy = p.y;
      w.fx.mark(delay, (ctx, cam, tt) => {
        const sx = ox + (x - ox) * tt - cam.left;
        const sy = oy - 14 + (y - oy) * tt - Math.sin(tt * Math.PI) * 30 - cam.top;
        paint.rect(sx, sy, 2, 1, '#e8e8f0');
        paint.glow(sx, sy, 4, '#ff9a4a', 0.6);
      });
      w.hazards.push({ x, y, delay, max: delay, radius: 16, damage: st.power * 0.6 * st.rankMult[2], color: '#ffb050', sound: i % 3 === 0, soundName: 'hit' });
    }
  },
];

// ---------- Wren ------------------------------------------------------------------------
const GROGU = [
  (S, w, p, st, h) => {
    const t = S.target(HEROES[2].range);
    aimAt(p, t);
    p.swing = 1;
    p.swingDur = 0.35;
    if (!t) {
      w.fx.ring(p.x + Math.cos(p.aim) * 16, p.y, 10, '#8fd3ff', 0.25);
      return;
    }
    const hits = [t];
    if (h.upgrades.chainPush) {
      let last = t;
      for (let k = 0; k < 2; k++) {
        const nx = w.enemies.filter((e) => !e.dead && !hits.includes(e) && dist(e, last) < 60 && w.grid.sight(last, e)).sort((a, b) => dist(a, last) - dist(b, last))[0];
        if (!nx) break;
        hits.push(nx);
        last = nx;
      }
    }
    let from = { x: p.x, y: p.y - 8 };
    hits.forEach((e, k) => {
      const f2 = from, to = { x: e.x, y: e.y - 8 };
      S.after(k * 0.08, () => {
        w.fx.mark(0.22, (ctx, cam, tt) => {
          ctx.globalAlpha = 1 - tt;
          paint.line(f2.x - cam.left, f2.y - cam.top, to.x - cam.left, to.y - cam.top, '#cfeeff');
          paint.glow(to.x - cam.left, to.y - cam.top, 10, '#8fd3ff', 0.6 * (1 - tt));
          ctx.globalAlpha = 1;
        });
        w.hurtEnemy(e, st.power * (k ? 0.6 : 1) * st.rankMult[0], { knock: 14, angle: angleTo(p, e), stun: h.keystone === 'tempest' ? 0.5 : 0 });
        w.fx.burst(to.x, to.y, '#8fd3ff', 8, 40, 0.3, { glow: true });
      });
      from = to;
    });
  },
  (S, w, p, st) => {
    p.cast = 1;
    const R = 58;
    holdBurst(w, p, st, 2, R);
    w.fx.mark(0.7, (ctx, cam, t) => {
      ctx.globalAlpha = 0.5 * (1 - t);
      paint.ell(p.x - cam.left, p.y - cam.top, R * (0.4 + t * 0.6), R * 0.55 * (0.4 + t * 0.6), '#8fd3ff');
      ctx.globalAlpha = 1;
    }, true);
    if (w.level.pools) {
      for (const i of w.level.pools) if (dist(w.grid.point(i), p) < R) w.frozen.add(i);
      w.iceT = 8;
    }
  },
  (S, w, p, st, h) => {
    const t = S.target(180);
    const at = t ? { x: t.x, y: t.y } : { x: p.x + p.face * 50, y: p.y };
    aimAt(p, at);
    p.cast = 1.6;
    const spots = [at];
    if (h.upgrades.rockfall) spots.push({ x: at.x + 26, y: at.y + 8 }, { x: at.x - 24, y: at.y - 10 });
    spots.forEach((s, k) => {
      if (!w.grid.free(s.x, s.y)) return;
      const delay = 0.42 + k * 0.12;
      w.fx.mark(delay, (ctx, cam, tt) => {
        const sx = s.x - cam.left, sy = s.y - cam.top;
        const hgt = tt < 0.7 ? 20 + tt * 40 : 48 - ((tt - 0.7) / 0.3) * 48;
        paint.shadow(sx, sy, 8 * (0.5 + tt * 0.5), 3, 0.4);
        paint.rect(sx - 7, sy - hgt - 10, 14, 10, '#8a6a4a');
        paint.rect(sx - 7, sy - hgt - 10, 14, 2, '#b08a5a');
        paint.glow(sx, sy - hgt - 5, 12, '#8fd3ff', 0.4);
      });
      w.hazards.push({
        x: s.x, y: s.y, delay, max: delay, radius: 34, damage: st.power * 2.4 * st.rankMult[2] * (k ? 0.6 : 1),
        color: '#ff8a3a', telegraph: true, src: { burn: 3, burnDps: st.power * 0.45, melt: true, knock: 10 },
        linger: h.keystone === 'wildfire' ? 4 : 0, dps: st.power * 0.6,
        onExplode: () => {
          for (const i of [...w.frozen]) if (dist(w.grid.point(i), s) < 40) w.frozen.delete(i);
        },
      });
    });
  },
];

const ACTIONS = { luke: LUKE, din: DIN, grogu: GROGU };

// ---------- commander tactics ------------------------------------------------------------
const TACTIC_FX = {
  detonator(S, w, p, st, at) {
    w.hazards.push({ x: at.x, y: at.y, delay: 0.7, max: 0.7, radius: 44, damage: st.power * 3, color: '#ff9a4a', telegraph: true, lob: { x: p.x, y: p.y - 10 } });
  },
  shield(S, w, p) {
    p.shield = 3;
    w.fx.ring(p.x, p.y, 20, '#8fd3ff', 0.5, 2);
  },
  incinerate(S, w, p, st, at) {
    const a = angleTo(p, at);
    for (let i = 1; i <= 6; i++) {
      const x = p.x + Math.cos(a) * i * 20, y = p.y + Math.sin(a) * i * 14;
      if (w.grid.free(x, y)) w.hazards.push({ x, y, delay: i * 0.08, radius: 18, damage: st.power * 1.2, color: '#ff7a2a', src: { burn: 3 }, sound: i === 1, soundName: 'flame' });
    }
  },
  mark(S, w, p) {
    for (const e of w.enemies) if (!e.dead && dist(e, p) < 220 && w.grid.sight(p, e)) {
      e.mark = 6;
      w.fx.ring(e.x, e.y, 10, '#59e07a', 0.6);
    }
  },
  drone(S, w, p, st) {
    const d = { x: p.x, y: p.y, t: 10, cd: 0, gone: false };
    d.update = (W, dt) => {
      if ((d.t -= dt) <= 0) d.gone = true;
      d.x += (W.player.x + 10 - d.x) * dt * 3;
      d.y += (W.player.y - 4 - d.y) * dt * 3;
      if ((d.cd -= dt) > 0) return;
      const e = W.enemies.filter((e) => !e.dead && dist(e, d) < 140 && W.grid.sight(d, e)).sort((a, b) => dist(a, d) - dist(b, d))[0];
      if (e) {
        d.cd = 0.6;
        W.shoot(d, angleTo(d, e), 260, 160, st.power * 0.5, { friendly: true, color: '#ff4a3a', z: 20 });
      }
    };
    d.draw = (ctx, cam) => {
      const sx = d.x - cam.left, sy = d.y - cam.top - 18;
      paint.ell(sx, sy, 3, 2, '#9aa0aa');
      paint.px(sx, sy, '#ff4a3a');
      paint.glow(sx, sy, 5, '#ff4a3a', 0.4);
    };
    w.allies.push(d);
  },
  cryo(S, w, p, st, at) {
    w.hazards.push({ x: at.x, y: at.y, delay: 0.5, max: 0.5, radius: 50, damage: st.power * 0.8, color: '#8fe0ff', telegraph: true, src: { ice: 3 }, lob: { x: p.x, y: p.y - 10 } });
  },
};
