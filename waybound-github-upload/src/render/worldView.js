// Draws a World into the low-res buffer: backdrop → ground fx & telegraphs → depth-sorted
// actors/props → projectiles & particles → fog → lighting. Floating text and tags are DOM.
import { paint, mix, makeCanvas } from './pixel.js';
import { Lighting } from './light.js';
import { HERO_DRAW, drawTrooper, drawNPC } from '../art/figures.js';
import { drawGate, drawGateArch, drawChest, drawShrine, drawUrn, drawCampfire, drawVaporator, drawBeacon, drawStash, drawDummy, drawPickup } from '../art/props.js';
import { drawPillar, drawLamp, drawRubble, drawStatue, drawDungeonBrazier, drawCrystal, drawMushroom, drawRack, drawBones, drawSack } from '../art/dungeonArt.js';
import { ENEMIES } from '../data/enemies.js';

const light = new Lighting();
const rollBuf = makeCanvas(48, 48); // scratch buffer for the dodge poses

export function renderWorld(ctx, game, w, cam) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const t = w.time, L = cam.left, T = cam.top, lv = w.level;
  ctx.fillStyle = '#07060b';
  ctx.fillRect(0, 0, W, H);
  if (lv.backdrop) ctx.drawImage(lv.backdrop, lv.bx - L, lv.by - T);
  paint.use(ctx);
  if (lv.kind === 'town') drawRiverGlints(ctx, w, cam, t);
  else drawPools(ctx, w, cam, t), drawMotes(ctx, w, cam, t);
  for (const h of w.hazards) drawHazard(ctx, h, L, T, t);
  w.fx.drawGround(ctx, cam);

  const list = [];
  const on = (x, y) => x - L > -60 && x - L < W + 60 && y - T > -40 && y - T < H + 80;
  for (const o of w.targets) if (on(o.x, o.y) && seen(w, o)) list.push([o.y, 0, o]);
  for (const o of lv.props || []) if (on(o.x, o.y) && seen(w, o)) list.push([o.y, 1, o]);
  for (const o of w.enemies) if (on(o.x, o.y) && seen(w, o)) list.push([o.y, 2, o]);
  // Floor drops always sort behind the hero: gear the player stands on (or walks over) must never
  // draw its light beam and glow across the character sprite.
  for (const o of w.pickups) if (on(o.x, o.y)) list.push([Math.min(o.y, w.player.y - 0.01), 3, o]);
  for (const o of lv.npcs || []) if (on(o.x, o.y)) list.push([o.y, 4, o]);
  for (const o of w.allies) list.push([o.y, 5, o]);
  list.push([w.player.y, 6, w.player]);
  list.sort((a, b) => a[0] - b[0]);
  for (const [, kind, o] of list) {
    const sx = Math.round(o.x - L), sy = Math.round(o.y - T);
    if (kind === 0) drawTarget(ctx, w, o, sx, sy, t);
    else if (kind === 1) drawProp(ctx, lv, o, sx, sy, t);
    else if (kind === 2) drawEnemy(ctx, w, o, sx, sy, t);
    else if (kind === 3) drawPickup(ctx, sx, sy - Math.round(o.z), o.kind, t, o.color);
    else if (kind === 4) {
      paint.shadow(sx, sy, 7, 2.5);
      // the armorer stays turned to his bench; everyone else turns to face the player
      drawNPC(ctx, sx, sy, { t: t + o.x, face: o.look === 'armorer' ? 1 : w.player.x < o.x ? -1 : 1, walk: -1 }, o.look);
    } else if (kind === 5) o.draw(ctx, cam, t);
    else drawPlayer(ctx, game, o, sx, sy, t);
  }
  paint.use(ctx);
  for (const s of w.shots) {
    const sx = s.x - L, sy = s.y - T - s.z;
    if (s.kind === 'orb') {
      paint.ell(sx, sy, 2, 2, s.color);
      paint.glow(sx, sy, 8, s.color, 0.6);
    } else {
      const a = Math.atan2(s.vy, s.vx);
      paint.line(sx, sy, sx - Math.cos(a) * s.len, sy - Math.sin(a) * s.len, s.color);
      paint.line(sx, sy + 1, sx - Math.cos(a) * (s.len - 2), sy + 1 - Math.sin(a) * (s.len - 2), mix(s.color, '#ffffff', 0.6));
      paint.glow(sx, sy, 6, s.color, 0.55);
    }
  }
  w.fx.drawAir(ctx, cam);
  if (lv.kind === 'dungeon') drawFog(ctx, w, cam);

  // lighting
  const dungeon = lv.kind === 'dungeon';
  light.begin(W, H, dungeon ? '#05040c' : '#0a0c22', dungeon ? 0.55 : game.ambience.darkness);
  const p = w.player;
  light.add(p.x - L, p.y - 8 - T, dungeon ? 110 : 70, '#ffe2b0', 1, 0.08);
  for (const pr of lv.props || []) {
    if (pr.kind === 'lamp') light.add(pr.x - L, pr.y - T, 60, lv.region.accent, 0.8, 0.22);
    if (pr.kind === 'dbrazier') light.add(pr.x - L, pr.y - 14 - T, 64 + Math.sin(t * 9 + pr.x) * 3, lv.region.accent, 0.9, 0.25);
    if (pr.kind === 'crystal') light.add(pr.x - L, pr.y - 10 - T, 44, lv.region.accent, 0.7, 0.2);
    if (pr.kind === 'mushroom') light.add(pr.x - L, pr.y - 6 - T, 34, lv.region.accent, 0.6, 0.2);
    if (pr.kind === 'lamppost') light.add(pr.x - L, pr.y - 20 - T, 50, '#ffc070', 0.8, 0.2);
    if (pr.kind === 'brazier') light.add(pr.x - L, pr.y - 20 - T, 70 + Math.sin(t * 9 + pr.x) * 3, '#ff9a3a', 0.9, 0.25);
    if (pr.kind === 'campfire') light.add(pr.x - L, pr.y - 6 - T, 120 + Math.sin(t * 9) * 4, '#ff9a3a', 1, 0.3);
  }
  if (game.ambience.darkness > 0.05) for (const [wx, wy] of lv.windows || []) {
    const lx = wx - L, ly = wy - T;
    if (lx > -60 && lx < W + 60 && ly > -60 && ly < H + 60) light.add(lx, ly, 34, '#ffb060', 0.75, 0.3);
  }
  for (const tg of w.targets) {
    if (tg.kind === 'gate') light.add(tg.x - L, tg.y - 14 - T, tg.open !== false ? 90 : 40, '#6fd8ff', 1, 0.35);
    if (tg.kind === 'shrine' && !tg.used) light.add(tg.x - L, tg.y - 10 - T, 50, '#4fe0c0', 0.8, 0.25);
  }
  for (const s of w.shots) light.add(s.x - L, s.y - s.z - T, 22, s.color, 0.6, 0.15);
  for (const h of w.hazards) if (h.linger && h.delay <= 0) light.add(h.x - L, h.y - T, h.radius * 2.2, '#ff7a2a', 0.7, 0.2);
  for (const k of w.pickups) if (k.kind === 'item' && k.item.tier > 0) light.add(k.x - L, k.y - T, 24, k.color, 0.5, 0.1);
  light.apply(ctx);
  if (lv.kind === 'town' && game.ambience.rain) drawRain(ctx, t, W, H);
  // red edge flash the moment a blow lands on the player
  if (game.hurtFlash > 0) {
    const k = Math.min(1, game.hurtFlash / 0.34);
    const grd = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.78);
    grd.addColorStop(0, 'rgba(200,20,20,0)');
    grd.addColorStop(1, `rgba(225,36,30,${0.5 * k})`);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }
  if (!p.dead && p.hp < game.stats.vitality * 0.3) {
    const k = 1 - p.hp / (game.stats.vitality * 0.3);
    const grd = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8);
    grd.addColorStop(0, 'rgba(120,0,0,0)');
    grd.addColorStop(1, `rgba(140,10,10,${0.35 * k * (0.8 + 0.2 * Math.sin(t * 6))})`);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }
}

function seen(w, o) {
  if (w.level.kind !== 'dungeon') return true;
  const i = w.grid.at(o.x, o.y);
  return i >= 0 && w.grid.seen[i] === 1;
}

function drawHazard(ctx, h, L, T, t) {
  const sx = h.x - L, sy = h.y - T;
  if (h.delay > 0 && h.telegraph) {
    const k = 1 - h.delay / (h.max || 1);
    ctx.globalAlpha = 0.25 + 0.35 * k;
    paint.ring(sx, sy, h.radius, h.radius * 0.55, h.enemy ? '#ff4a3a' : h.color);
    paint.ring(sx, sy, h.radius * k, h.radius * 0.55 * k, h.enemy ? '#ff8a6a' : '#ffffff');
    ctx.globalAlpha = 1;
    if (h.lob) {
      const px = h.lob.x + (h.x - h.lob.x) * k - L, py = h.lob.y + (h.y - h.lob.y) * k - Math.sin(k * Math.PI) * 40 - T;
      paint.rect(px - 1, py - 1, 3, 3, '#3a3c44');
      paint.glow(px, py, 5, h.color, 0.5);
    }
  } else if (h.linger && h.delay <= 0) {
    const a = Math.min(1, h.linger);
    ctx.globalAlpha = 0.35 * a;
    paint.ell(sx, sy, h.radius, h.radius * 0.5, '#d8481e');
    for (let i = 0; i < 4; i++) {
      const ph = (t * 2 + i * 0.25 + h.x * 0.01) % 1;
      ctx.globalAlpha = a * (1 - ph) * 0.8;
      paint.rect(sx + Math.sin(i * 2.4 + t) * h.radius * 0.6, sy - ph * 10, 2, 2, i % 2 ? '#ffb84a' : '#ff6a1e');
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlayer(ctx, game, p, sx, sy, t) {
  const hue = game.hero.hue;
  if (p.dead) ctx.globalAlpha = Math.max(0.2, 1 - p.dead);
  paint.use(ctx).shadow(sx, sy, hue === 2 ? 6 : 7, 2.5);
  if (p.shield > 0) {
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 10);
    paint.ring(sx, sy - 13, 14, 16, '#8fd3ff');
    ctx.globalAlpha = 1;
  }
  const pose = { t, face: p.face, walk: p.walk, swing: p.swing, cast: p.cast, hit: p.hit, aim: p.aim };
  // step into a melee swing; lean back from a rifle shot
  const lunge = p.swing > 0 && hue === 0 ? Math.round(Math.sin((1 - p.swing) * Math.PI) * 3) * p.face : 0;
  const flash = p.hit > 0.11 ? ['#ff5a4a', 0.6] : null;
  if (p.dodge > 0) {
    const k = Math.min(1, 1 - p.dodge / (p.dodgeMax || 0.28));
    const fx = p.dodgeX, fy = p.dodgeY;
    const vertical = Math.abs(fy) > Math.abs(fx);
    const dir = fx < -0.05 ? -1 : 1;
    if (hue === 2) drawBlink(ctx, game, p, sx, sy, t, hue, k, dir, fx, fy, flash);
    else if (hue === 1) drawFlameDash(ctx, game, p, sx, sy, t, hue, k, dir, vertical, fx, fy, flash, p.dodgeMax > 0.3);
    else drawDodgeRoll(ctx, game, p, sx, sy, t, hue, k, dir, vertical, fy, flash);
  } else HERO_DRAW[hue](ctx, sx + lunge, sy, pose, game.hero.gear, flash);
  paint.use(ctx);
  if (p.hit > 0) paint.glow(sx, sy - 12, 14, '#ff3a2a', p.hit * 3);
  if (p.chill > 0) paint.glow(sx, sy - 12, 14, '#8fe0ff', 0.35);
  ctx.globalAlpha = 1;
}

// Ground speed lines trailing behind a dash (opposite the travel direction).
function drawStreaks(ctx, sx, sy, dir, vertical, dy, arc, colors) {
  const px = vertical ? 0 : -dir, py = vertical ? (dy < 0 ? 1 : -1) : 0;
  paint.use(ctx);
  ctx.globalAlpha = 0.55 * arc;
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * 5, len = 9 + (i % 2) * 6;
    const ox = vertical ? off : 0, oy = vertical ? 0 : -Math.abs(off) * 0.5;
    const x0 = sx + px * 10 + ox, y0 = sy - 2 + oy + py * 8;
    paint.line(x0, y0, x0 + px * len, y0 + py * len * 0.65, i === 1 ? colors[0] : colors[1]);
  }
  ctx.globalAlpha = 1;
}

// Kael: tumble roll. Sideways he rolls in the screen plane toward travel. Up or down he stays in
// the straight-on view instead: rolling up he turns his back to us and tumbles away from the
// screen; rolling down he faces us and tumbles toward it. Either way the body tucks and turns
// over around the screen-horizontal axis.
function drawDodgeRoll(ctx, game, p, sx, sy, t, hue, k, dir, vertical, dy, flash) {
  const arc = Math.sin(k * Math.PI);
  const hop = arc * (vertical ? 5 : 6);
  rollBuf.clearRect(0, 0, 48, 48);
  if (vertical) {
    const view = dy < 0 ? 'back' : 'front'; // up: back to the viewer; down: facing the viewer
    HERO_DRAW[hue](rollBuf, 24, 40, { t, face: 1, view, walk: -1, swing: 0, cast: 0, hit: 0, aim: 0 }, game.hero.gear, flash);
    drawStreaks(ctx, sx, sy, dir, vertical, dy, arc, ['#f0e2c8', '#b8aa96']);
    paint.use(ctx);
    ctx.globalAlpha = 0.4 * arc; // dust kicked up along the ground
    paint.ell(sx, sy - 1 - hop * 0.4, 8 + arc * 3, 2.4, '#d8c8b0');
    ctx.globalAlpha = 1;
    const c = Math.cos(k * Math.PI * 2); // +1 upright → edge-on → −1 head-down → upright
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy - hop - 15));
    ctx.scale(1 - 0.28 * arc, c); // tuck narrower, turn over on the horizontal axis
    ctx.drawImage(rollBuf.canvas, -24, -26);
    ctx.restore();
  } else {
    HERO_DRAW[hue](rollBuf, 24, 40, { t, face: dir, walk: -1, swing: 0, cast: 0, hit: 0, aim: 0 }, game.hero.gear, flash);
    drawStreaks(ctx, sx, sy, dir, vertical, dy, arc, ['#f0e2c8', '#b8aa96']);
    paint.use(ctx);
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy - hop - 14));
    ctx.rotate(dir * k * Math.PI * 2);
    ctx.scale(1, 0.88 + 0.12 * arc);
    ctx.drawImage(rollBuf.canvas, -24, -26);
    ctx.restore();
  }
  paint.use(ctx);
}

// Vessa: fuel-tank thruster dodge. Nothing is fired ahead and nothing takes damage — the brass
// tank on her back vents a jet that shoves her along the dodge direction. Sideways she leans into
// the burn with the flame roaring out behind her; up she shows her back to the viewer and the
// jet fires down toward the screen; down she faces the viewer and the jet fires up behind her.
function drawFlameDash(ctx, game, p, sx, sy, t, hue, k, dir, vertical, dx, dy, flash, jet) {
  const arc = Math.sin(k * Math.PI);
  const lenK = (jet ? 1.32 : 1) * (0.72 + 0.28 * arc);
  paint.use(ctx);
  if (vertical) {
    const up = dy < 0; // up: back to the viewer; down: facing the viewer
    rollBuf.clearRect(0, 0, 48, 48);
    HERO_DRAW[hue](rollBuf, 24, 40, { t, face: 1, view: up ? 'back' : 'front', walk: -1, swing: 0, cast: 0, hit: 0, aim: 0 }, game.hero.gear, flash);
    const bx = Math.round(sx), by = Math.round(sy - arc * 5);
    if (up) {
      // she rockets away from us; the jet blasts out of the tank toward the viewer, washing over
      // her coat tails and the ground below her
      ctx.drawImage(rollBuf.canvas, bx - 24, by - 40);
      paint.use(ctx);
      const ny = by - 5;
      drawFlameJet(ctx, bx, ny, Math.PI / 2, 32 * lenK, t, 6.4, 1);
      paint.use(ctx);
      paint.glow(bx, ny + 1, 7 + (jet ? 3 : 0), '#ffe08a', 0.8);
      paint.ell(bx, ny, 2.6, 1.8, '#fff6d8');
    } else {
      // she drops toward us; the jet roars up behind her, hidden by her coat at the base and
      // flaring out above her hat
      const ny = by - 13;
      drawFlameJet(ctx, bx, ny, -Math.PI / 2, 44 * lenK, t, 7.2, 2);
      paint.use(ctx);
      ctx.drawImage(rollBuf.canvas, bx - 24, by - 40);
      paint.use(ctx);
      paint.glow(bx, by - 30, 9 + (jet ? 4 : 0), '#ffb050', 0.5);
    }
    // a warm glow washing the ground under her
    ctx.globalAlpha = 0.5 * arc;
    paint.ell(bx, sy, 9, 2.6, up ? '#ffd870' : '#ff9a3a');
    ctx.globalAlpha = 1;
    return;
  }
  rollBuf.clearRect(0, 0, 48, 48);
  HERO_DRAW[hue](rollBuf, 24, 40, { t, face: dir, walk: -1, swing: 0, cast: 0, hit: 0, aim: 0 }, game.hero.gear, flash);
  drawStreaks(ctx, sx, sy, dir, vertical, dy, arc, ['#ffd8a0', '#c8783a']);
  paint.use(ctx);
  const bx = Math.round(sx), by = Math.round(sy - arc * 2);
  // exhaust leaves the tank dead astern while she leans into the burn
  const th = dir * 0.2 * arc;
  const nx = bx + (-dir * 7) * Math.cos(th) - 5 * Math.sin(th);
  const ny = by - 14 + (-dir * 7) * Math.sin(th) + 5 * Math.cos(th);
  const a = (dir > 0 ? Math.PI : 0) + th;
  drawFlameJet(ctx, nx, ny, a, 32 * lenK, t, 5.8, 3);
  paint.use(ctx);
  ctx.save();
  ctx.translate(bx, by - 14);
  ctx.rotate(th);
  ctx.drawImage(rollBuf.canvas, -24, -26);
  ctx.restore();
  paint.use(ctx);
  paint.glow(nx, ny, 8 + (jet ? 4 : 0), '#ffe08a', 0.85);
  paint.ell(nx, ny, 2.6, 2.2, '#fff6d8');
}

// A flickering tongue of fire from a nozzle at (x, y) along angle a: flares out quickly from the
// nozzle, then thins out and breaks into torn holes toward the tip. `spread` is the widest
// half-width it gains; `seed` varies the flicker between jets.
function drawFlameJet(ctx, x, y, a, len, t, spread = 6, seed = 0) {
  paint.use(ctx);
  const cx = Math.cos(a), cy = Math.sin(a);
  const nx = -cy, ny = cx;
  for (let d = 1; d < len; d += 2) {
    const f = d / len;
    const wob = Math.sin(t * 36 + d * 0.8 + seed) * (0.4 + f * 1.2);
    const px = x + cx * d + nx * wob, py = y + cy * d + ny * wob;
    const grow = Math.sin(Math.min(1, f * 1.5) * Math.PI * 0.5); // 0 → 1 over the first two thirds
    const taper = f > 0.55 ? 1 - ((f - 0.55) / 0.45) * 0.62 : 1; // then narrows to a ragged tip
    const flick = Math.sin(t * 52 + d * 1.7 + seed * 2.3);
    const r = 1.2 + spread * grow * taper * (0.86 + 0.14 * flick) + wob * 0.3;
    if (f > 0.5 && Math.sin(t * 44 + d * 1.3 + seed * 1.9) > 0.8) continue; // tears in the tail
    ctx.globalAlpha = (0.96 - f * 0.34) * (f > 0.7 ? 0.85 + 0.15 * flick : 1);
    paint.ell(px, py, r, r, f < 0.26 ? '#ffd870' : f < 0.58 ? '#ff9a3a' : '#e8541e');
    if (f < 0.6) paint.ell(px, py, r * 0.52, r * 0.52, f < 0.22 ? '#fff6d8' : '#ffe08a');
  }
  ctx.globalAlpha = 1;
  paint.glow(x + cx * len * 0.36, y + cy * len * 0.36, len * 0.42 + spread * 1.5, '#ff9a3a', 0.42);
}

// Wren: blink. She is already at the far end — the jump happens the moment the dodge starts, so
// there is no travel to watch. The origin flash is spawned as fx on cast; here she re-forms at
// the destination: a seam of starlight opens, the dust back along the path she skipped snaps
// away, and her body draws up out of the light over the first half of the timer.
function drawBlink(ctx, game, p, sx, sy, t, hue, k, dir, dx, dy, flash) {
  let s = Math.min(1, k / 0.5);
  s = s * s * (3 - 2 * s);
  const hidden = 1 - s;
  const wy = sy - 15 - Math.sin(k * Math.PI) * 3;
  const ox = sx - (p.x - (p.dodgeOX ?? p.x)), oy = sy - (p.y - (p.dodgeOY ?? p.y));
  paint.use(ctx);
  if (hidden > 0.02) {
    // stardust along the line she skipped over, thinning as the seam closes
    const gap = Math.hypot(ox - sx, oy - sy);
    if (gap > 6) {
      ctx.globalAlpha = hidden * 0.7;
      const n = Math.min(16, Math.round(gap / 3.4));
      for (let i = 1; i < n; i++) {
        const f = i / n;
        paint.px(sx + (ox - sx) * f + (Math.random() - 0.5) * 1.6, wy + (oy - 12 - wy) * f + (Math.random() - 0.5) * 1.6, i % 3 ? '#8fe0ff' : '#d8f8ff');
      }
      ctx.globalAlpha = 1;
    }
    // the seam of light she is stepping out of
    ctx.globalAlpha = hidden * 0.9;
    paint.ring(sx, sy, 10 + (1 - hidden) * 5, 4, '#8fd3ff');
    paint.ring(sx, sy, 6, 2.4, '#e0f6ff');
    paint.rect(sx - 1, wy - 3, 3, 9, '#e8ffff');
    paint.rect(sx, wy - 6, 1, 15, '#ffffff');
    ctx.globalAlpha = 1;
    paint.glow(sx, wy, 12, '#8fe8ff', 0.85 * hidden);
    for (let i = 0; i < 4; i++) {
      const a = t * 9 + i * 2.1;
      paint.px(sx + Math.cos(a) * (6 + i * 2), wy + Math.sin(a * 1.3) * 6, '#e8ffff');
    }
  }
  if (s > 0.04) {
    rollBuf.clearRect(0, 0, 48, 48);
    HERO_DRAW[hue](rollBuf, 24, 40, { t, face: dir, walk: -1, swing: 0, cast: 0, hit: 0, aim: 0 }, game.hero.gear, flash);
    ctx.save();
    ctx.globalAlpha = Math.min(1, 0.3 + s * 0.9);
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(1, 0.5 + 0.5 * s); // draws up from the floor as the light gathers
    ctx.drawImage(rollBuf.canvas, -24, -40);
    ctx.restore();
    ctx.globalAlpha = 1;
    paint.use(ctx);
    paint.glow(sx, sy - 14, 10, '#8fe8ff', 0.2 + 0.5 * hidden);
  }
  ctx.globalAlpha = 1;
}

function drawEnemy(ctx, w, e, sx, sy, t) {
  if (e.dummy) return drawDummy(ctx, sx, sy, e.lean || 0);
  const base = ENEMIES[e.type];
  const look = e.look, s = look.size || 1;
  paint.use(ctx);
  if (!e.dead) {
    paint.shadow(sx, sy, 7 * s, 2.5 * s);
    if (e.elite) {
      ctx.globalAlpha = 0.6;
      paint.ring(sx, sy, 10 * s, 3.5 * s, mix('#ffd76a', '#ff8a3a', 0.5 + 0.5 * Math.sin(t * 4)));
      ctx.globalAlpha = 1;
    }
    if (w.game.skills.locked === e) paint.ring(sx, sy, 11 * s, 4 * s, '#ffdf94');
  }
  const charge = e.windup > 0 ? 1 - e.windup / (e.windMax || 1) : 0;
  const pose = { t: t + e.id, face: e.face, walk: e.walk, swing: e.swing, windup: e.windup, hit: e.hit, aim: e.aim, dead: e.dead, flying: e.flying ? charge : 0 };
  drawTrooper(ctx, sx, sy, e.ice > 0 ? { ...pose, walk: -1 } : pose, look, { flash: e.hit > 0 && !e.dead, charge, chargeColor: base.attack === 'snipe' ? '#8fe0ff' : '#ff4a3a', pulse: charge > 0.5 });
  if (e.dead) return;
  paint.use(ctx);
  if (e.ice > 0) {
    ctx.globalAlpha = 0.5;
    paint.rect(sx - 7 * s, sy - 30 * s, 14 * s, 30 * s, '#9fe6ff');
    paint.rect(sx - 6 * s, sy - 29 * s, 2, 25 * s, '#e8fbff');
    ctx.globalAlpha = 1;
  }
  if (e.burn > 0 && Math.random() < 0.3) w.fx.spark(e.x + (Math.random() - 0.5) * 6, e.y, 0, 0, '#ff8a3a', 0.4, { glow: true, z: 4 + Math.random() * 12, vz: 20 });
  if (e.shock > 0 && Math.random() < 0.2) w.fx.spark(e.x + (Math.random() - 0.5) * 8, e.y, 0, 0, '#bfe6ff', 0.15, { z: 8 + Math.random() * 10 });
  if (e.stun > 0) for (let i = 0; i < 3; i++) paint.px(sx + Math.cos(t * 8 + i * 2) * 5, sy - 32 * s + Math.sin(t * 8 + i * 2) * 2, '#ffe27a');
  if (e.root > 0) paint.ring(sx, sy, 6, 2, '#ff8a3a');
  if (e.mark > 0) paint.ring(sx, sy - 35 * s, 3, 3, '#59e07a');
  if (e.shieldHp > 0) {
    ctx.globalAlpha = 0.3;
    paint.ring(sx, sy - 14 * s, 12 * s, 16 * s, '#91dfff');
    ctx.globalAlpha = 1;
  }
  if (!e.boss && e.hp < e.max) {
    const k = e.hp / e.max;
    paint.rect(sx - 8, sy - 33 * s, 16, 3, '#140c10');
    paint.rect(sx - 7, sy - 32 * s, Math.max(1, Math.round(14 * k)), 1, e.elite ? '#ffb84a' : '#d8462a');
  }
  if (e.windup > 0) {
    ctx.globalAlpha = 0.3 + charge * 0.5;
    const base = ENEMIES[e.type];
    if (e.boss && (e.move === 'charge' || e.move === 'flame')) {
      const len = e.move === 'charge' ? 110 : 76;
      paint.line(sx, sy, sx + Math.cos(e.aim) * len, sy + Math.sin(e.aim) * len * 0.66, '#ff4a3a', 2);
    } else if (e.boss) paint.arc(sx, sy - 6, 34, 20, e.aim - 0.8, e.aim + 0.8, '#ff4a3a', 2);
    else if (e.ranged && base.attack !== 'mortar' && base.attack !== 'firebomb') {
      // a sight line down the barrel so the lane of the shot can be read before it fires
      const len = Math.min(e.reach, 72) * (0.45 + 0.55 * charge);
      paint.line(sx, sy - 9, sx + Math.cos(e.aim) * len, sy - 9 + Math.sin(e.aim) * len * 0.68, mix('#ff6a4a', '#ffe2b8', charge * 0.9), 1);
    } else if (!e.ranged) {
      // melee arc brightens and thickens as the blow is about to land
      const rr = (e.reach + 3) * (e.look?.size || 1);
      paint.arc(sx, sy - 4, rr, rr * 0.55, e.aim - 0.8, e.aim + 0.8, mix('#ff6a4a', '#fff2c8', charge), charge > 0.72 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  }
}

function drawTarget(ctx, w, o, sx, sy, t) {
  const lv = w.level;
  if (o.kind === 'gate') {
    const town = lv.kind === 'town';
    drawGateArch(ctx, sx, sy, town ? '#6fd8ff' : lv.region.accent, town ? '#6a5a50' : lv.region.stone[3]);
    drawGate(ctx, sx, sy, t, town || o.open);
  } else if (o.kind === 'chest') drawChest(ctx, sx, sy, o.used, t, o.rich);
  else if (o.kind === 'shrine') drawShrine(ctx, sx, sy, o.used, t);
  else if (o.kind === 'urn') !o.used && drawUrn(ctx, sx, sy, o.element, t);
  else if (o.kind === 'stash') drawStash(ctx, sx, sy);
  else if (o.kind === 'stone') drawBeacon(ctx, sx, sy, t);
}

function drawProp(ctx, lv, o, sx, sy, t) {
  paint.use(ctx);
  if (o.kind === 'pillar') drawPillar(ctx, sx, sy, lv.region);
  else if (o.kind === 'lamp') drawLamp(ctx, sx, sy, t, lv.region);
  else if (o.kind === 'rubble') drawRubble(ctx, sx, sy, lv.region);
  else if (o.kind === 'statue') drawStatue(ctx, sx, sy, lv.region);
  else if (o.kind === 'dbrazier') drawDungeonBrazier(ctx, sx, sy, t, lv.region);
  else if (o.kind === 'crystal') drawCrystal(ctx, sx, sy, t, lv.region);
  else if (o.kind === 'mushroom') drawMushroom(ctx, sx, sy, t, lv.region);
  else if (o.kind === 'rack') drawRack(ctx, sx, sy, lv.region);
  else if (o.kind === 'bones') drawBones(ctx, sx, sy, lv.region);
  else if (o.kind === 'sack') drawSack(ctx, sx, sy);
  else if (o.kind === 'campfire') drawCampfire(ctx, sx, sy, t);
  else if (o.kind === 'vaporator') drawVaporator(ctx, sx, sy, t);
  else if (o.kind === 'lamppost') {
    paint.rect(sx, sy - 18, 1, 18, '#3a2e28');
    paint.rect(sx - 2, sy - 21, 5, 3, '#ffc070');
    paint.glow(sx, sy - 20, 8, '#ffc070', 0.5);
  } else if (o.kind === 'speeder') {
    paint.shadow(sx, sy + 4, 18, 3, 0.35);
    paint.rect(sx - 16, sy - 6, 32, 6, '#8a6a4a');
    paint.rect(sx - 16, sy - 6, 32, 1, '#b08a5a');
    paint.rect(sx + 6, sy - 10, 8, 4, '#4a6a8a');
  } else if (o.kind === 'crate') {
    paint.shadow(sx, sy, 6, 2);
    paint.rect(sx - 5, sy - 9, 10, 9, '#7a5a3a');
    paint.rect(sx - 5, sy - 9, 10, 1, '#9a7a52');
    paint.line(sx - 5, sy - 9, sx + 4, sy - 1, '#5a3e26');
  } else if (o.kind === 'brazier') {
    paint.shadow(sx, sy, 7, 2);
    paint.rect(sx - 2, sy - 12, 4, 12, '#4a3a2e');
    paint.rect(sx - 2, sy - 12, 1, 12, '#7a6048');
    paint.rect(sx - 4, sy - 1, 8, 1, '#2a2018');
    paint.rect(sx - 6, sy - 16, 12, 4, '#6a5038');
    paint.rect(sx - 6, sy - 16, 12, 1, '#c8a060');
    paint.rect(sx - 4, sy - 17, 8, 1, '#3a1c12');
    for (let i = 0; i < 4; i++) {
      const ph = (t * 1.8 + i * 0.27 + sx * 0.01) % 1;
      const fx = sx + Math.sin(t * 5 + i * 2) * (3 - ph * 2), fy = sy - 18 - ph * 10;
      paint.ell(fx, fy, (1 - ph) * 2.5 + 0.5, (1 - ph) * 3.5 + 0.5, ph < 0.3 ? '#fff0a0' : ph < 0.6 ? '#ffa040' : '#e0501e');
    }
    paint.glow(sx, sy - 20, 14, '#ff9a3a', 0.6 + 0.1 * Math.sin(t * 9 + sx));
  } else if (o.kind === 'barrel') {
    paint.shadow(sx, sy, 5, 2);
    paint.rect(sx - 4, sy - 11, 8, 11, '#6a4428');
    paint.rect(sx - 5, sy - 8, 10, 6, '#6a4428');
    paint.rect(sx - 3, sy - 11, 2, 11, '#8a5e38');
    paint.rect(sx + 2, sy - 10, 2, 9, '#4a2e1a');
    for (const yy of [sy - 9, sy - 3]) paint.rect(sx - 5, yy, 10, 1, '#3a3438');
    paint.rect(sx - 3, sy - 12, 6, 1, '#4a2e1a');
    paint.rect(sx - 2, sy - 12, 3, 1, '#8a5e38');
  } else if (o.kind === 'well') {
    paint.shadow(sx, sy + 2, 12, 3, 0.4);
    paint.rect(sx - 10, sy - 8, 20, 9, '#5e5a5e');
    for (let x = -10; x < 10; x += 5) paint.rect(sx + x, sy - 8, 1, 9, '#3e3a40');
    paint.rect(sx - 10, sy - 4, 20, 1, '#3e3a40');
    paint.rect(sx - 10, sy - 9, 20, 2, '#8a868a');
    paint.rect(sx - 8, sy - 9, 16, 1, '#1a2a36');
    paint.rect(sx - 9, sy - 26, 2, 17, '#5a3e26');
    paint.rect(sx + 7, sy - 26, 2, 17, '#5a3e26');
    paint.rect(sx - 12, sy - 29, 24, 3, '#8a3a22');
    paint.rect(sx - 12, sy - 29, 24, 1, '#b85a32');
    paint.rect(sx - 10, sy - 31, 20, 2, '#6a2a1a');
    paint.rect(sx - 7, sy - 22, 14, 1, '#3a2a1c');
    paint.vline(sx, sy - 22, sy - 14, '#9a8a6a');
    paint.rect(sx - 2, sy - 14, 4, 3, '#6a4428');
  } else if (o.kind === 'signpost') {
    paint.shadow(sx, sy, 4, 1.5);
    paint.rect(sx - 1, sy - 20, 2, 20, '#5a3e26');
    paint.rect(sx - 1, sy - 20, 1, 20, '#7a5634');
    paint.rect(sx + 1, sy - 19, 11, 4, '#8a6440');
    paint.rect(sx + 1, sy - 19, 11, 1, '#b08a5a');
    paint.px(sx + 12, sy - 18, '#8a6440');
    paint.rect(sx - 11, sy - 13, 10, 4, '#7a5634');
    paint.rect(sx - 11, sy - 13, 10, 1, '#a07a4a');
    paint.px(sx - 12, sy - 12, '#7a5634');
    paint.rect(sx + 3, sy - 17, 6, 1, '#3a2a1c');
    paint.rect(sx - 9, sy - 11, 6, 1, '#3a2a1c');
  } else if (o.kind === 'pot') {
    paint.shadow(sx, sy, 4, 1.5);
    paint.rect(sx - 3, sy - 6, 6, 6, '#a0522d');
    paint.rect(sx - 4, sy - 7, 8, 2, '#c06a3a');
    paint.rect(sx - 3, sy - 6, 1, 6, '#c87a4a');
    for (let i = 0; i < 5; i++) paint.px(sx - 3 + i * 1.5, sy - 9 - (i % 2) * 2, i % 2 ? '#e86a6a' : '#f6d860');
    paint.rect(sx - 3, sy - 8, 6, 1, '#3e7a40');
  } else if (o.kind === 'banner') {
    paint.rect(sx, sy - 26, 1, 26, '#3a2e28');
    paint.rect(sx + 1, sy - 25, 7, 10, '#a8482a');
    paint.rect(sx + 3, sy - 22, 3, 3, '#e9bd70');
  }
}

function drawRiverGlints(ctx, w, cam, t) {
  for (let i = 0; i < 60; i++) {
    const x = -271 + ((i * 97 + t * 8) % 546);
    const [a, b] = w.level.riverBand(x);
    const y = a + 4 + ((i * 37) % Math.max(1, b - a - 8));
    if (Math.sin(t * 2 + i) > 0.3) paint.rect(x - cam.left, y - cam.top, 3, 1, '#6a9ab0');
  }
}

function drawPools(ctx, w, cam, t) {
  const lv = w.level, g = w.grid;
  for (const i of lv.pools || []) {
    const c = g.point(i);
    const sx = c.x - cam.left - g.sx / 2, sy = c.y - cam.top - g.sy / 2;
    if (sx < -20 || sy < -20 || sx > ctx.canvas.width || sy > ctx.canvas.height || !g.seen[i]) continue;
    if (w.frozen.has(i)) {
      paint.rect(sx, sy, g.sx, g.sy, '#a8e4f4');
      paint.rect(sx + 2, sy + 2, 5, 1, '#ffffff');
    } else if (Math.sin(t * 3 + i) > 0.6) paint.rect(sx + ((i * 5) % 12), sy + ((i * 3) % 10), 3, 1, mix(lv.region.liquid, '#ffffff', 0.4));
  }
}

// Slow dust motes and embers drifting through the lit air of a dungeon.
function drawMotes(ctx, w, cam, t) {
  const lv = w.level, g = w.grid, W = ctx.canvas.width, H = ctx.canvas.height;
  const col = mix(lv.region.accent, '#ffffff', 0.45);
  for (let i = 0; i < 46; i++) {
    const span = W + 40, sp = 3 + (i % 5);
    const x = cam.left + ((((i * 137.5 + t * sp * (i % 2 ? 1 : -0.6)) % span) + span) % span) - 20;
    const y = cam.top + (((i * 71.3 + Math.sin(t * 0.6 + i) * 10 + t * (i % 3 ? 2 : -3)) % (H + 20) + (H + 20)) % (H + 20)) - 10;
    const cell = g.at(x, y);
    if (cell < 0 || !g.seen[cell]) continue;
    const a = 0.22 + 0.22 * Math.sin(t * 1.7 + i * 2.3);
    if (a < 0.06) continue;
    ctx.globalAlpha = a;
    paint.px(x, y, i % 4 === 0 ? lv.region.accent : col);
    if (i % 9 === 0) paint.glow(x, y, 5, lv.region.accent, a * 0.9);
  }
  ctx.globalAlpha = 1;
}

function drawFog(ctx, w, cam) {
  const g = w.grid;
  ctx.fillStyle = '#07060b';
  const x0 = Math.max(0, Math.floor((cam.left - g.ox) / g.sx)), y0 = Math.max(0, Math.floor((cam.top - g.oy) / g.sy));
  const x1 = Math.min(g.w - 1, x0 + Math.ceil(ctx.canvas.width / g.sx) + 1), y1 = Math.min(g.h - 1, y0 + Math.ceil(ctx.canvas.height / g.sy) + 1);
  for (let cy = y0; cy <= y1; cy++)
    for (let cx = x0; cx <= x1; cx++) if (!g.seen[cy * g.w + cx]) ctx.fillRect(g.ox + cx * g.sx - cam.left, g.oy + cy * g.sy - cam.top, g.sx, g.sy);
}

function drawRain(ctx, t, W, H) {
  ctx.fillStyle = '#8aa0c8';
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 120; i++) ctx.fillRect(Math.round((i * 53 + t * 40) % W), Math.round((i * 97 + t * 260) % H), 1, 4);
  ctx.globalAlpha = 1;
}
