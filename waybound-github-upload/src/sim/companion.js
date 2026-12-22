// Companion ally that follows the hero below the outpost.
import { COMPANIONS } from '../data/companions.js';
import { angleTo, dist } from '../core/math.js';
import { paint } from '../render/pixel.js';

export function spawnCompanion(game) {
  const w = game.world;
  const def = COMPANIONS.find((c) => c.id === game.hero?.companion);
  if (!w || game.scene !== 'dungeon' || !def) return null;
  const p = w.player;
  const a = {
    x: p.x, y: p.y, face: 1, cd: def.kind === 'heal' ? 4 : 0.8, leap: 0, target: null, gone: false,
    update(W, dt) {
      const pl = W.player;
      if (pl.dead) return;
      a.cd = Math.max(0, a.cd - dt);
      const away = dist(a, pl);
      if (away > 110) {
        a.x = pl.x;
        a.y = pl.y;
        a.leap = 0;
      }
      if (a.leap > 0) {
        const e = a.target;
        a.leap -= dt;
        if (!e || e.dead) a.leap = 0;
        else {
          step(W, a, e, 180, dt, 5);
          if (dist(a, e) < 10) {
            W.hurtEnemy(e, game.stats.power * 0.65, { slow: 2, crit: false });
            a.leap = 0;
          }
        }
        return;
      }
      const spot = { x: pl.x - pl.face * 12, y: pl.y + 6 };
      const dest = W.grid.fits(spot.x, spot.y) && W.grid.sight(a, spot) ? spot : W.grid.sight(a, pl) ? pl : W.grid.toward(a.x, a.y) || pl;
      if (dist(a, dest) > 4) step(W, a, dest, away > 32 ? 120 : game.stats.moveSpeed, dt, 3);
      if (a.cd > 0) return;
      if (def.kind === 'heal') {
        const max = game.stats.vitality;
        const amt = Math.min(max * 0.04, max - pl.hp);
        if (amt > 0.5 && away < 45) {
          pl.hp += amt;
          a.cd = 4;
          W.label(pl.x, pl.y - 24, '+' + Math.ceil(amt), '#8ff3ce');
        }
      } else if (def.kind === 'shoot' || def.kind === 'pounce') {
        const range = def.kind === 'shoot' ? 128 : 53;
        const e = W.enemies.filter((e) => !e.dead && !e.dummy && e.awake && dist(e, a) < range && W.grid.sight(a, e)).sort((x, y) => dist(x, a) - dist(y, a))[0];
        if (!e) return;
        a.face = e.x < a.x ? -1 : 1;
        if (def.kind === 'shoot') {
          a.cd = 1.25;
          W.shoot(a, angleTo(a, e), 240, 135, game.stats.power * 0.48, { friendly: true, src: { crit: false }, z: 11, color: def.color });
        } else {
          a.cd = 2.5;
          a.target = e;
          a.leap = 0.34;
        }
      }
    },
    draw(ctx, cam, t) {
      const x = Math.round(a.x - cam.left), y = Math.round(a.y - cam.top), c = def.color, f = a.face;
      paint.use(ctx).shadow(x, y, 5, 2);
      if (def.kind === 'heal') {
        const yy = y - 11 - Math.round(Math.sin(t * 7) * 2);
        paint.ell(x, yy, 5, 3, '#424950');
        paint.rect(x - 2, yy - 5, 4, 3, c);
        paint.px(x + f * 3, yy - 1, '#94ffe8');
      } else if (def.kind === 'pounce') {
        const yy = y - 4 - (a.leap > 0 ? 5 : 0);
        paint.rect(x - 5, yy - 2, 9, 4, c);
        paint.rect(x + f * 4 - 2, yy - 4, 5, 5, c);
        paint.px(x + f * 5, yy - 3, '#191a25');
      } else {
        paint.rect(x - 3, y - 10, 6, 6, '#4b4044');
        paint.rect(x - 3, y - 14, 6, 4, c);
        paint.px(x + f, y - 13, '#24353a', 2);
        paint.rect(x - 3, y - 4, 2, 4, '#6a5a56');
        paint.rect(x + 1, y - 4, 2, 4, '#6a5a56');
        if (def.kind === 'shoot') paint.hline(x + f * 2, x + f * 8, y - 8, '#a7a39a');
      }
    },
  };
  w.allies.push(a);
  return a;
}

function step(w, a, to, speed, dt, stop) {
  const dx = to.x - a.x, dy = to.y - a.y, d = Math.hypot(dx, dy);
  if (d <= stop) return;
  if (Math.abs(dx) > 1) a.face = dx < 0 ? -1 : 1;
  const k = Math.min(speed * dt, d - stop) / d;
  w.grid.slide(a, dx * k, dy * k, 3);
}
