// Garrison trooper behaviours: idle → chase → windup (telegraph) → strike → recover,
// with per-type attack styles and a three-phase commander with region signatures.
import { dist, angleTo, TAU } from '../core/math.js';
import { ENEMIES } from '../data/enemies.js';

const WINDUP = {
  jab: 0.32, baton: 0.42, knife: 0.22, slam: 0.62, staff: 0.5, dive: 0.4,
  bolt: 0.55, jammer: 0.7, mortar: 0.6, firebomb: 0.55, snipe: 0.9,
};

export function enemyThink(w, e, dt) {
  const p = w.player;
  const grid = w.grid;
  e.swing = Math.max(0, e.swing - dt * 3);
  e.cd -= dt;
  e.walk = -1;
  if (e.stun > 0 || e.ice > 0) {
    e.windup = 0;
    e.charging = 0;
    return;
  }
  const d = dist(e, p);
  if (!e.awake) {
    if (d < 165 && grid.sight(e, p)) {
      e.awake = true;
      for (const o of w.enemies) if (!o.awake && o.room === e.room && o.room >= 0) o.awake = true;
    } else return;
  }
  if (p.dead) return;
  const base = ENEMIES[e.type];
  const slowK = (e.slow > 0 ? 0.55 : 1) * (e.shock > 0 ? 0.8 : 1);

  if (base.flees) {
    e.escape -= dt;
    if (e.escape <= 0) {
      e.gone = true;
      e.dead = 2.9;
      w.fx.burst(e.x, e.y - 6, '#d9d4c8', 12, 40, 0.4);
      w.say('The deserter slipped away', { kind: 'warn' });
      return;
    }
    if (d < 140) {
      const a = angleTo(p, e) + Math.sin(w.time * 2 + e.id) * 0.6;
      move(w, e, Math.cos(a), Math.sin(a), e.speed * slowK, dt);
    }
    return;
  }
  if (e.boss) return bossThink(w, e, dt, d, slowK);
  e.face = p.x < e.x ? -1 : 1;

  if (e.windup > 0) {
    e.windup -= dt;
    if (!['mortar', 'firebomb'].includes(base.attack)) e.aim = angleTo(e, p);
    if (e.windup <= 0) strike(w, e);
    return;
  }
  const sight = grid.sight(e, p);
  const inRange = d <= e.reach + (e.ranged ? 0 : 4) && sight;
  if (inRange && e.cd <= 0) {
    e.windup = e.windMax = WINDUP[base.attack] ?? 0.4;
    e.aim = angleTo(e, p);
    if (base.attack === 'mortar' || base.attack === 'firebomb') e.target = { x: p.x, y: p.y };
    if (base.attack === 'dive') e.flying = 1;
    return;
  }
  if (e.root > 0) return;
  let tx = p.x, ty = p.y;
  if (e.ranged && sight) {
    const want = e.reach * 0.75;
    if (d < want * 0.6) {
      const a = angleTo(p, e);
      move(w, e, Math.cos(a), Math.sin(a), e.speed * 0.8 * slowK, dt);
      return;
    }
    if (d < e.reach) {
      const a = angleTo(e, p) + (Math.PI / 2) * e.flank;
      if (!move(w, e, Math.cos(a), Math.sin(a), e.speed * 0.4 * slowK, dt)) e.flank *= -1;
      return;
    }
  } else if (e.type === 'scout' && d > 30) {
    const a = angleTo(p, e) + 0.9 * e.flank;
    tx = p.x + Math.cos(a) * 18;
    ty = p.y + Math.sin(a) * 18;
  }
  if (d < 10 && !e.ranged) return;
  const goal = { x: tx, y: ty };
  const wp = grid.sight(e, goal) ? goal : grid.toward(e.x, e.y);
  if (!wp) return;
  const a = angleTo(e, wp);
  let sx = 0, sy = 0;
  for (const o of w.enemies) {
    if (o === e || o.dead) continue;
    const od = Math.abs(o.x - e.x) + Math.abs(o.y - e.y);
    if (od < 12 && od > 0) {
      sx += (e.x - o.x) / od;
      sy += (e.y - o.y) / od;
    }
  }
  const mx = Math.cos(a) + sx * 0.6, my = Math.sin(a) + sy * 0.6;
  const l = Math.hypot(mx, my) || 1;
  move(w, e, mx / l, my / l, e.speed * slowK, dt);
}

function move(w, e, dx, dy, speed, dt) {
  const ok = w.grid.slide(e, dx * speed * dt, dy * speed * dt, 3);
  if (ok) {
    e.walkT = (e.walkT + (dt * speed) / 26) % 1;
    e.walk = e.walkT;
    if (Math.abs(dx) > 0.2) e.face = dx < 0 ? -1 : 1;
  }
  return ok;
}

function strike(w, e) {
  const p = w.player;
  const atk = ENEMIES[e.type].attack;
  const d = dist(e, p);
  e.cd = e.period * (0.8 + Math.random() * 0.2);
  e.swing = 1;
  e.flying = 0;
  const muzzle = { x: e.x + Math.cos(e.aim) * 6, y: e.y - 9 };
  const lineOk = w.grid.sight(e, p);
  switch (atk) {
    case 'jab':
    case 'knife':
    case 'baton':
    case 'staff':
      if (d <= e.reach + 6 && lineOk) w.hurtPlayer(e.damage, { from: e, slow: atk === 'baton' ? 0.6 : 0 });
      if (atk === 'jab') {
        w.fx.spark(muzzle.x, muzzle.y, Math.cos(e.aim) * 120, Math.sin(e.aim) * 120, '#ff3a2a', 0.12, { glow: true, size: 2 });
        w.game.audio?.play('trooperShot');
      } else if (atk === 'staff') w.fx.burst(e.x + e.face * 8, e.y - 10, '#ffd84a', 6, 40, 0.25, { glow: true });
      break;
    case 'slam':
      // a beat of warning on the ground before the shockwave lands, so it can be rolled through
      w.hazards.push({ x: e.x + Math.cos(e.aim) * 14, y: e.y + Math.sin(e.aim) * 8, delay: 0.24, max: 0.24, radius: 28, damage: e.damage, enemy: true, color: '#ffb070', telegraph: true, src: { from: e, slow: 0.8 } });
      break;
    case 'dive': {
      const step = Math.min(d, 26);
      w.grid.slide(e, Math.cos(e.aim) * step, Math.sin(e.aim) * step, 3);
      if (dist(e, p) < 18) w.hurtPlayer(e.damage, { from: e });
      w.fx.burst(e.x, e.y, '#ffb050', 10, 40, 0.3, { glow: true });
      w.game.audio?.play('jet');
      break;
    }
    case 'bolt':
    case 'snipe':
      w.shoot(e, e.aim, atk === 'snipe' ? 230 : 170, e.reach + 40, e.damage, {
        color: atk === 'snipe' ? '#8fe0ff' : '#ff3a2a', owner: e, src: atk === 'snipe' ? { chill: 1.2, slow: 1.2 } : {}, len: atk === 'snipe' ? 8 : 5,
      });
      w.game.audio?.play('trooperShot');
      break;
    case 'jammer':
      w.shoot(e, e.aim, 90, e.reach + 30, e.damage, { color: '#7fc8ff', kind: 'orb', owner: e, src: { slow: 2 } });
      break;
    case 'mortar':
    case 'firebomb': {
      const t = e.target || p;
      const fire = atk === 'firebomb';
      if (!w.grid.free(t.x, t.y)) break;
      w.hazards.push({
        x: t.x, y: t.y, delay: fire ? 0.8 : 1.1, max: fire ? 0.8 : 1.1, radius: fire ? 20 : 24, damage: e.damage, enemy: true,
        color: fire ? '#ff7a2a' : '#ff4a3a', telegraph: true, lob: { x: muzzle.x, y: muzzle.y },
        linger: fire ? 3 : 0, dps: e.damage * 0.6, src: { from: e },
      });
      w.game.audio?.play('trooperShot');
      break;
    }
  }
}

// Commander: three phases by life (blaster sweep → reinforcements → flame + charge),
// plus every third attack a region signature (regions 2-6).
function bossThink(w, e, dt, d, slowK) {
  const p = w.player;
  const frac = e.hp / e.max;
  const phase = frac > 0.66 ? 0 : frac > 0.33 ? 1 : 2;
  if (!e.charging) e.face = p.x < e.x ? -1 : 1;
  if (phase !== e.phase) {
    e.phase = phase;
    w.say(phase === 1 ? `${e.name} calls for reinforcements!` : `${e.name} ignites the deck!`, { kind: 'warn' });
    w.game.audio?.play('warn');
    summon(w, e, phase === 1 ? 3 : 2);
  }
  if (e.windup > 0) {
    e.windup -= dt;
    if (e.move !== 'charge') e.aim = angleTo(e, p);
    if (e.windup <= 0) bossStrike(w, e, phase);
    return;
  }
  if (e.charging > 0) {
    e.charging -= dt;
    if (!w.grid.slide(e, Math.cos(e.aim) * 170 * dt, Math.sin(e.aim) * 170 * dt, 4)) e.charging = 0;
    if (dist(e, p) < 14 && !e.chargeHit) {
      e.chargeHit = true;
      w.hurtPlayer(e.damage * 1.3, { from: e });
    }
    if (phase === 2 && Math.random() < dt * 12)
      w.hazards.push({ x: e.x, y: e.y, delay: 0.01, radius: 12, damage: 0, enemy: true, color: '#ff7a2a', linger: 2.5, dps: e.damage * 0.5, sound: false, boss: true });
    return;
  }
  e.summonT -= dt;
  if (phase >= 1 && e.summonT <= 0) {
    e.summonT = 14;
    summon(w, e, 2);
  }
  if (e.cd <= 0 && w.grid.sight(e, p) && d < 220) {
    const r = Math.random();
    const signature = w.level.region.id !== 0 && (e.attackCount ?? 0) % 3 === 2;
    e.attackCount = (e.attackCount ?? 0) + 1;
    e.move = signature ? 'signature' : d > 60 && phase === 2 && r < 0.45 ? 'charge' : d > e.reach + 8 || r < 0.5 ? 'sweep' : phase === 2 && r < 0.75 ? 'flame' : 'melee';
    e.windup = e.windMax = e.move === 'signature' ? 0.8 : e.move === 'charge' ? 0.7 : e.move === 'sweep' ? 0.6 : 0.5;
    e.aim = angleTo(e, p);
    e.target = { x: p.x, y: p.y };
    return;
  }
  if (d > e.reach) {
    const wp = w.grid.sight(e, p) ? p : w.grid.toward(e.x, e.y);
    if (wp) {
      const a = angleTo(e, wp);
      move(w, e, Math.cos(a), Math.sin(a), e.speed * slowK, dt);
    }
  }
}

function bossStrike(w, e, phase) {
  e.swing = 1;
  e.cd = e.period * (phase === 2 ? 0.75 : 1);
  if (e.move === 'signature') return signatureStrike(w, e, phase);
  if (e.move === 'sweep') {
    const n = 5 + phase * 2;
    for (let i = 0; i < n; i++) w.shoot(e, e.aim + (i - (n - 1) / 2) * 0.16, 150, 220, e.damage * 0.6, { color: '#ff3a2a', owner: e, boss: true, z: 14 });
    w.game.audio?.play('blaster');
  } else if (e.move === 'melee') {
    w.hazards.push({ x: e.x + Math.cos(e.aim) * 16, y: e.y + Math.sin(e.aim) * 10, delay: 0.01, radius: 30, damage: e.damage, enemy: true, color: '#ffd84a', boss: true });
  } else if (e.move === 'flame') {
    for (let i = 1; i <= 4; i++) {
      const x = e.x + Math.cos(e.aim) * i * 18, y = e.y + Math.sin(e.aim) * i * 12;
      if (w.grid.free(x, y)) w.hazards.push({ x, y, delay: 0.1 * i, radius: 14, damage: e.damage * 0.5, enemy: true, color: '#ff7a2a', linger: 3, dps: e.damage * 0.5, boss: true, sound: i === 1, soundName: 'flame' });
    }
  } else if (e.move === 'charge') {
    e.charging = 0.6;
    e.chargeHit = false;
    w.game.audio?.play('jet');
  }
}

function signatureStrike(w, e, phase) {
  const reg = w.level.region;
  const t = e.target;
  const blast = (x, y, delay, radius, opts = {}) => {
    if (w.grid.free(x, y)) w.hazards.push({ x, y, delay, max: delay, radius, damage: e.damage, enemy: true, boss: true, color: reg.accent, telegraph: true, ...opts });
  };
  if (reg.id === 1) for (let i = -2; i <= 2; i++) blast(t.x + i * 23, t.y, 0.6 + Math.abs(i) * 0.14, 18, { src: { slow: 1.4 } });
  else if (reg.id === 2) for (let i = 0; i < 3; i++) blast(t.x, t.y + (i - 1) * 22, 0.65 + i * 0.18, 20, { linger: 3, dps: e.damage * 0.5 });
  else if (reg.id === 3) {
    const n = 8 + phase * 3;
    for (let i = 0; i < n; i++) w.shoot(e, e.aim + (i * TAU) / n, 150, 185, e.damage * 0.7, { color: reg.accent, kind: 'orb', boss: true, owner: e });
  } else if (reg.id === 4) {
    summon(w, e, 2 + phase);
    blast(t.x, t.y, 0.7, 26, { src: { slow: 2 } });
  } else if (reg.id === 5) {
    for (let i = 0; i < 5; i++) w.shoot(e, e.aim + (i - 2) * 0.11, 235, 200, e.damage * 0.65, { color: reg.accent, boss: true, owner: e, src: { chill: 2, slow: 1.4 } });
  }
  w.game.audio?.play('warn');
}

function summon(w, e, n) {
  const live = w.enemies.filter((o) => !o.dead && o.room === e.room && !o.boss).length;
  n = Math.min(n, Math.max(0, 8 - live)); // cap adds so long fights stay readable
  const kinds = w.level.region?.minions || ['trooper'];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.random();
    let x = e.x + Math.cos(a) * 30, y = e.y + Math.sin(a) * 20;
    if (!w.grid.fits(x, y)) (x = e.x), (y = e.y);
    const m = w.addEnemy(kinds[Math.floor(Math.random() * kinds.length)], x, y, { room: e.room, awake: true, elite: i === 0 && e.phase === 2 });
    m.cd = 1;
    w.fx.burst(x, y - 6, '#ecebe6', 10, 40, 0.4);
  }
}
